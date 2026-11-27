# JWT and Tokens

> **Domain:** security
> **Target level:** Advanced
> **Source specs:** feature-003 (Week 3) — planning/ai-native-security-platform-engineer/features/feature-003-authn-authz.md
> **Prerequisites:** [[oauth2-and-oidc]], [[networking-tcp-tls-dns]]
> **Feeds into:** [[mtls]], [[rbac-abac-zerotrust]], [[owasp-and-api-security]], [[mcp-security]]

---

## 1. Introduction

A **JSON Web Token (JWT, RFC 7519)** is a compact, URL-safe, signed container of **claims** — statements about a subject that a Resource Server can verify *locally* without calling the issuer. It is the usual carrier for OAuth2 access tokens and OIDC `id_token`s. This note covers JWT structure and the validation checks that actually matter, plus the other credential shapes — **API keys**, **sessions/cookies**, and **bearer** semantics (RFC 6750) — and when each fits.

## 2. Learning objectives

- Decompose a JWT into `header.payload.signature` and read its registered claims.
- Perform **complete** JWT validation: signature (JWKS), `iss`, `aud`, `exp`/`nbf`, and an **algorithm allowlist** (C2).
- Explain why `alg: none` and unbounded `alg` acceptance are critical vulnerabilities.
- Choose between **API key / bearer / session** for a given scenario (C4) and know each one's lifecycle and revocation model.
- Contrast **stateless** (self-contained JWT) vs **stateful** (opaque token + introspection) validation and their revocation tradeoffs.

## 3. Why this topic exists

Once an IdP has authenticated a principal ([[oauth2-and-oidc]]), *something* must carry that identity to every API and MCP tool on every request — verifiably, at scale, without a database lookup per call. JWTs solve this with a signature the Resource Server checks against the issuer's public keys. But a self-contained token is also a footgun: skip one check (`aud`, `exp`, alg) and you accept forged or misdirected tokens. Getting validation exactly right is the whole job.

## 4. Industry adoption

JWTs are issued by every major IdP (**Keycloak, Auth0, Entra ID, Okta, Google**) and consumed everywhere: Kubernetes service-account tokens are JWTs, GitHub Actions OIDC tokens are JWTs, most API gateways validate JWTs natively. Standard libraries: **PyJWT / Authlib** (Python), **jose / jsonwebtoken** (Node), **Nimbus JOSE / java-jwt** (Java). API keys back most vendor SDKs (Stripe, OpenAI); cookie sessions back most browser apps.

## 5. Architecture overview

The IdP signs tokens with a private key and publishes the matching public keys at a **JWKS** endpoint. The Resource Server fetches and caches JWKS, then validates each incoming token offline.

```mermaid
sequenceDiagram
    participant C as Client / Agent
    participant AS as Authorization Server (IdP)
    participant RS as Resource Server (API)
    participant JWKS as JWKS endpoint
    AS->>AS: sign JWT with private key (kid=K1)
    AS-->>C: access_token (JWT)
    RS->>JWKS: GET /.well-known/jwks.json (cache by kid)
    JWKS-->>RS: public keys {K1, K2}
    C->>RS: GET /v1/incidents (Authorization: Bearer <JWT>)
    RS->>RS: match header.kid -> K1, verify signature
    RS->>RS: check iss, aud, exp/nbf, alg allowlist
    RS-->>C: 200 (valid) or 401 (invalid/expired)
```

The RS never contacts the IdP per request — only to refresh JWKS on key rotation.

## 6. Core concepts

### 6.1 Structure — three base64url parts

`header.payload.signature`, joined by dots.

- **Header** — `{"alg":"RS256","typ":"JWT","kid":"K1"}`. `kid` selects the verification key.
- **Payload** — the claims (JSON). **Base64url-encoded, not encrypted** — anyone can read it. Never put secrets here.
- **Signature** — over `base64url(header) + "." + base64url(payload)`. This is a **JWS** (RFC 7515); the token is *signed*, not encrypted.

### 6.2 Registered claims (RFC 7519 §4.1)

| Claim | Meaning | Validation |
| ----- | ------- | ---------- |
| `iss` | Issuer | Must equal the trusted IdP URL. |
| `sub` | Subject (user/service id) | Identity of the principal. |
| `aud` | Audience | **Must contain this API's identifier.** Rejects tokens minted for another service. |
| `exp` | Expiry (epoch secs) | Reject if now ≥ `exp`. |
| `nbf` | Not-before | Reject if now < `nbf`. |
| `iat` | Issued-at | Age checks; replay windows. |
| `jti` | Token ID | Uniqueness; denylist for revocation. |

OIDC adds `nonce`, `azp`, `at_hash`; scopes ride in `scope` or `scp`.

### 6.3 The validation checklist (all of it)

1. Parse header; **reject any `alg` not in your allowlist** (e.g. only `RS256`/`ES256`). Never accept `none`.
2. Select key by `kid` from cached JWKS; **verify the signature**.
3. Check `iss` == expected issuer.
4. Check `aud` contains this API.
5. Check `exp` (not expired) and `nbf`/`iat` (not future).
6. Only then trust `sub`, `scope`, roles for authorization ([[rbac-abac-zerotrust]]).

Missing any one of 1–5 is an auth bypass.

### 6.4 Signing algorithms (JWA, RFC 7518)

- **HMAC (HS256)** — symmetric; verifier holds the *same* secret as the signer. Only for single-party use; a shared HMAC secret across services is a liability.
- **RSA (RS256) / ECDSA (ES256)** — asymmetric; IdP signs with private key, everyone verifies with the public key (JWKS). **The default for multi-service platforms.**
- The **`alg: none` attack**: an attacker strips the signature and sets `alg:none`; naive libraries accept it. The **algorithm-confusion attack**: an attacker submits an `HS256` token signed with the *public* RSA key as the HMAC secret. Mitigation for both: a strict allowlist that pins the expected algorithm(s).

### 6.5 JWKS and key rotation

The **JWKS** (RFC 7517) is a set of public keys, each with a `kid`. IdPs rotate keys; clients must refresh JWKS (respect cache headers, refetch on unknown `kid`) so signatures keep verifying across a rotation.

### 6.6 Stateless vs stateful tokens — the revocation problem

- **Self-contained JWT (stateless):** validated offline, fast, but **cannot be revoked before `exp`** — a logged-out or compromised token stays valid until it expires. Mitigate with **short TTLs** (minutes) + refresh, or a `jti` denylist.
- **Opaque token (stateful):** an unguessable handle; the RS calls the IdP's **introspection** endpoint (RFC 7662) to check validity, so revocation is immediate — at the cost of a network round-trip (cache with short TTL). Revoke via RFC 7009.

### 6.7 Other credentials

| Credential | Nature | Lifecycle | Best for | Weakness |
| ---------- | ------ | --------- | -------- | -------- |
| **API key** | Long-lived static secret | Manually issued/rotated | Server-side identification, low-risk reads | No expiry by default, coarse, leaks in URLs/logs |
| **Bearer token** (RFC 6750) | Holder-of-token; usually a JWT | Short TTL | Standard API auth | Theft = full use → needs TLS + short TTL + optional binding |
| **Session / cookie** | Server-side state keyed by a cookie | Server-controlled; revocable instantly | Browser apps | CSRF; sticky state; not for M2M |

### 6.8 Bearer semantics (RFC 6750)

`Authorization: Bearer <token>`. "Whoever holds it may use it" — no proof of possession. Hence: **TLS always**, short TTL, and for high-value APIs **sender-constrain** with DPoP (RFC 9449) or mTLS cert-binding (RFC 8705, see [[mtls]]). On failure the RS returns `401` with a `WWW-Authenticate: Bearer error="invalid_token"` header.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| JWT | Signed, compact claims container (RFC 7519). |
| JWS | The signed form of a JOSE object (RFC 7515). |
| Claim | A key/value statement in the payload. |
| `kid` | Key ID in the header selecting the verification key. |
| JWKS | JSON Web Key Set — the IdP's public keys (RFC 7517). |
| Allowlist (alg) | The fixed set of accepted signing algorithms. |
| Introspection | RS→IdP call to validate an opaque token (RFC 7662). |
| Opaque token | Non-self-contained handle; validated by introspection. |
| Bearer | Token usable by any holder; no possession proof. |
| API key | Long-lived static secret identifying a caller. |
| Session | Server-side auth state referenced by a cookie. |

## 8. Dependencies

```mermaid
flowchart LR
    O[[[oauth2-and-oidc]]<br/>issues tokens] --> J[jwt-and-tokens]
    TLS[[[networking-tcp-tls-dns]]<br/>protects bearer tokens] --> J
    J --> MTLS[[[mtls]]<br/>cert-bound tokens]
    J --> AZ[[[rbac-abac-zerotrust]]<br/>claims -> policy input]
    J --> OW[[[owasp-and-api-security]]<br/>broken auth risks]
    J --> MCP[[[mcp-security]]<br/>tokens for tool calls]
```

OAuth2/OIDC produce the tokens; TLS keeps bearer tokens from being sniffed. Downstream, claims become policy inputs and the validation quality determines whether "Broken Authentication" (OWASP API #2) applies.

## 9. Design principles

- **Validate fully or not at all** — the checklist is atomic.
- **Pin the algorithm(s)** with an allowlist; never infer `alg` from the token.
- **Short-lived access tokens** + refresh; treat long-lived tokens as secrets to be minimized.
- **Asymmetric signing** (RS256/ES256) for multi-service; verifiers hold only public keys.
- **Nothing sensitive in the payload** — it is readable by anyone.
- **Cache JWKS**, handle rotation by refetching on unknown `kid`.

## 10. Real-world examples

- **Kubernetes:** projected service-account tokens are short-lived, audience-bound JWTs validated via the cluster JWKS.
- **GitHub Actions OIDC:** a workflow gets a JWT with `sub`/`repo` claims that cloud providers validate to grant keyless, short-lived access.
- **Stripe / OpenAI:** long-lived **API keys** (`sk-...`) — server-side only, rotate on leak.

## 11. Best practices

- Enforce an **alg allowlist**; require `exp`, `iat`, `aud`, `iss` present.
- Keep access-token TTL in minutes; use refresh tokens for continuity.
- For instant revocation needs, use **opaque tokens + introspection** or a `jti` denylist.
- Send API keys in headers (`Authorization`/`X-API-Key`), **never in URLs** (they land in logs → SIEM).
- Rotate signing keys on a schedule; keep the previous `kid` verifiable during overlap.
- **Never log tokens or keys**; redact `Authorization` before shipping logs.

## 12. Security considerations

| Threat | Mitigation |
| ------ | ---------- |
| `alg: none` acceptance | Strict algorithm allowlist; reject unsigned. |
| Algorithm confusion (RS↔HS) | Pin `RS256`/`ES256`; never let attacker choose alg. |
| Missing `aud` check | Reject tokens not minted for this API. |
| Expired-token acceptance | Enforce `exp`/`nbf` with small clock skew only. |
| Bearer / API-key theft | TLS, short TTL, DPoP/mTLS binding, rotation. |
| Secrets in JWT payload | Payload is public — never store secrets there. |
| No revocation before `exp` | Short TTL + `jti` denylist, or opaque + introspection. |
| Token/key in logs → SIEM | Redact `Authorization`/keys at ingestion. |

Maps to OWASP API #2 Broken Authentication and #8 Security Misconfiguration — see [[owasp-and-api-security]].

## 13. Performance considerations

- **Local JWT validation** is a signature check (µs) — no IdP round-trip; the default at scale.
- **Introspection** adds a network hop per request → cache results with a short TTL keyed by token.
- Cache and reuse JWKS; a cold JWKS fetch per request is a bottleneck. Refetch only on rotation / unknown `kid`.
- Verification cost: HMAC < ECDSA < RSA-verify (RSA verify is still cheap; RSA *signing* is the expensive side, done by the IdP).

## 14. Common mistakes

- Decoding the payload and trusting it **without verifying the signature**.
- Not checking `aud` — accepting a token meant for a different service.
- Accepting the algorithm from the token header instead of a fixed allowlist.
- Using a shared **HMAC secret** across many services (any service can forge tokens).
- Treating JWTs as revocable — they aren't until `exp` unless you add a denylist/introspection.
- Sending the OIDC `id_token` to the API (send the **access_token**; see [[oauth2-and-oidc]]).
- Putting API keys in query strings.

## 15. Practical implementations

**Full JWT validation (Python, PyJWT) — the checks that matter:**

```python
import jwt  # PyJWT
from jwt import PyJWKClient

JWKS = PyJWKClient("https://idp.example.com/.well-known/jwks.json")  # cached

def verify(token: str) -> dict:
    signing_key = JWKS.get_signing_key_from_jwt(token).key   # picks key by kid
    return jwt.decode(
        token, signing_key,
        algorithms=["RS256"],                 # allowlist — never "none"
        audience="incidents-api",             # aud check
        issuer="https://idp.example.com/",    # iss check
        options={"require": ["exp", "iat", "aud", "iss"]},
        leeway=30,                            # small clock skew only
    )  # raises on bad sig / expired / wrong aud/iss
```

**Reading a JWT by hand (payload is not secret):**

```bash
TOKEN="eyJ..."; echo "$TOKEN" | cut -d. -f2 | base64 -d 2>/dev/null | jq .
# -> { "iss": "...", "sub": "...", "aud": "incidents-api", "exp": 1750000000, "scope": "siem:read" }
```

**Opaque-token introspection (RFC 7662):**

```bash
curl -s https://idp.example.com/introspect \
  -u "$RS_ID:$RS_SECRET" -d token="$OPAQUE"
# -> { "active": true, "sub": "...", "scope": "siem:read", "exp": 1750000000 }
```

## 16. Hands-on exercises

From `planning/.../exercises/m1-foundations.md` (E9–E12):

- Add full JWT validation middleware to the feature-001 API (E9).

Micro-drills:

1. Decode a JWT's three parts by hand; confirm the payload is readable and identify `aud`/`exp`.
2. Craft an `alg:none` token and confirm your library **rejects** it.
3. Rotate a signing key in a local Keycloak and verify the RS refetches JWKS and keeps validating.
4. Convert an endpoint from JWT to opaque-token introspection and measure the added latency.

## 17. Revision notes

- JWT = `header.payload.signature`, base64url; **signed (JWS), not encrypted** — payload is public.
- Validation: **alg allowlist + signature(JWKS) + iss + aud + exp/nbf**. Skip one → bypass.
- `alg:none` and RS↔HS confusion are the classic JWT attacks; pin the algorithm.
- Asymmetric (RS256/ES256) for multi-service; HS256 only single-party.
- Self-contained = fast but not revocable before `exp` → short TTL / `jti` denylist; opaque = introspection = instant revoke + a round-trip.
- API key = long-lived static (headers, not URLs); session = revocable server state (browsers); bearer = holder-of-token → TLS + short TTL + optional DPoP/mTLS.

## 18. Interview questions

1. Walk through validating a JWT. What breaks if you skip `aud`? If you skip signature verification?
2. Explain the `alg:none` and algorithm-confusion attacks and how an allowlist stops both.
3. JWT (self-contained) vs opaque token — compare revocation and performance.
4. Why is a shared HMAC secret across services dangerous? What do you use instead?
5. How does JWKS key rotation work without breaking live traffic?
6. When would you pick an API key over a bearer JWT, and how do you protect it?
7. Where do you put an API key in a request, and why never the URL?
8. An access token was stolen. What limits the blast radius, and how do you revoke it?

## 19. References (official)

- **RFC 7519** JSON Web Token (JWT) — <https://www.rfc-editor.org/rfc/rfc7519>
- **RFC 7515** JSON Web Signature (JWS) — <https://www.rfc-editor.org/rfc/rfc7515>
- **RFC 7517** JSON Web Key (JWK/JWKS) — <https://www.rfc-editor.org/rfc/rfc7517>
- **RFC 7518** JSON Web Algorithms (JWA) — <https://www.rfc-editor.org/rfc/rfc7518>
- **RFC 6750** OAuth 2.0 Bearer Token Usage — <https://www.rfc-editor.org/rfc/rfc6750>
- **RFC 7662** OAuth 2.0 Token Introspection — <https://www.rfc-editor.org/rfc/rfc7662>
- **RFC 7009** OAuth 2.0 Token Revocation — <https://www.rfc-editor.org/rfc/rfc7009>

## 20. Completion criteria

- [ ] Decompose a JWT and read its registered claims.
- [ ] Perform complete validation (alg allowlist + sig + iss + aud + exp/nbf) (C2).
- [ ] Explain `alg:none` and algorithm-confusion attacks and their mitigations.
- [ ] Contrast stateless JWT vs opaque-token introspection on revocation and cost.
- [ ] Choose correctly between API key / bearer / session for a scenario (C4).
