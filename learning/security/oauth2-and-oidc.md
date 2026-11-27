# OAuth2 and OIDC

> **Domain:** security
> **Target level:** Advanced
> **Source specs:** feature-003 (Week 3) — planning/ai-native-security-platform-engineer/features/feature-003-authn-authz.md
> **Prerequisites:** [[networking-tcp-tls-dns]], [[http-and-rest]]
> **Feeds into:** [[jwt-and-tokens]], [[mtls]], [[rbac-abac-zerotrust]], [[owasp-and-api-security]], [[mcp-security]]

---

## 1. Introduction

**OAuth 2.0** (RFC 6749) is a delegated **authorization** framework: it lets a client obtain **scoped, revocable, time-limited access** to a resource on a user's behalf *without ever holding the user's password*. **OpenID Connect (OIDC)** is a thin **authentication** layer on top of OAuth2 that adds a verifiable identity assertion (the `id_token`) and standard user endpoints. OAuth2 answers "what may this client do"; OIDC answers "who is the user". Together they are the front door to every API and MCP tool in the platform.

## 2. Learning objectives

- Name the four OAuth2 roles and the token types, and explain each grant's use case.
- Walk the **authorization-code + PKCE** flow end to end and state the attack PKCE stops (C1).
- State exactly what OIDC adds over OAuth2 (`id_token`, `/userinfo`, discovery) (C3).
- Choose the correct grant for interactive apps vs machine-to-machine (agents/MCP servers) (C4).
- Explain **bearer** token semantics and when to **sender-constrain** with DPoP or mTLS.

## 3. Why this topic exists

Sharing passwords across 100+ integrations and AI agents is untenable: a leaked password grants total, permanent, un-scoped access. OAuth2 replaces "give me your password" with "grant my client a narrow token I can use and you can revoke." In this role you secure both **APIs** and **MCP tools that expose SIEM capabilities to agents** — a mis-scoped or over-broad token there is catastrophic (an agent that could quarantine hosts or delete data). Delegated, scoped authority is the whole point.

## 4. Industry adoption

Every major IdP speaks OAuth2/OIDC: **Okta, Auth0, Keycloak, Microsoft Entra ID (Azure AD), Google Identity, Ping**. GitHub, Google, Slack, and Stripe all expose OAuth2 for third-party access. The role's source names **Keycloak** and **Auth0** as the IAM/OIDC providers used in the platform.

## 5. Architecture overview

Four roles, two endpoints on the Authorization Server (`/authorize` for user interaction, `/token` for exchange), and a Resource Server that validates the resulting token.

```mermaid
flowchart LR
    RO[Resource Owner<br/>the user] -->|authenticates + consents| AS
    C[Client<br/>app / agent / MCP server] -->|/authorize then /token| AS[Authorization Server<br/>IdP: Keycloak/Auth0]
    AS -->|access_token / id_token| C
    C -->|Authorization: Bearer token| RS[Resource Server<br/>the API]
    AS -.->|publishes JWKS + discovery| RS
    RS -->|validates token, checks scope| RS
```

The **Authorization Server** is the only party that authenticates the user and mints tokens; the **Resource Server** trusts tokens by validating their signature against the AS's published keys (see [[jwt-and-tokens]]).

## 6. Core concepts

### 6.1 Roles

- **Resource Owner** — the user who owns the data.
- **Client** — the app/agent requesting access (public = can't keep a secret, e.g. SPA/CLI; confidential = server-side, holds a secret).
- **Authorization Server (AS)** — authenticates the owner, issues tokens (the IdP).
- **Resource Server (RS)** — the API that serves protected resources and validates tokens.

### 6.2 Grants

| Grant | Use case | Notes |
| ----- | -------- | ----- |
| **Authorization Code + PKCE** | Interactive apps (web, SPA, mobile, CLI) | The default. PKCE (RFC 7636) is mandatory for public clients, recommended for all. |
| **Client Credentials** | Machine-to-machine (services, **MCP servers, agents**) | No user; client authenticates as itself. Key grant for the platform's service auth. |
| **Device Authorization** | Input-constrained devices (TV, CLI on a headless box) | User authorizes on a second device via a code. |
| **Refresh Token** | Renew an expired access token without re-prompting | Long-lived; rotate and bind carefully. |
| ~~Implicit~~ | — | **Deprecated** (token in URL fragment; use authcode+PKCE). |
| ~~ROPC (password)~~ | — | **Deprecated** (client sees the password; defeats the point). |

### 6.3 Tokens & scopes

- **Access token** — short-lived, scoped bearer credential presented to the RS. Often a JWT ([[jwt-and-tokens]]), sometimes opaque (needs introspection).
- **Refresh token** — used at `/token` to get a new access token.
- **Scopes** — coarse permission strings (`siem:read`, `incidents:write`) the client requests and the user/AS grants. The basis of least privilege.

### 6.4 PKCE (Proof Key for Code Exchange, RFC 7636)

The client generates a random `code_verifier`, sends its hash (`code_challenge`) on `/authorize`, and sends the raw `code_verifier` on `/token`. The AS checks they match. This binds the authorization code to the client that started the flow, defeating **authorization-code interception** (a stolen code is useless without the verifier).

### 6.5 OIDC — the identity layer

OAuth2 alone tells the RS nothing trustworthy about *who* the user is. OIDC adds:

- **`id_token`** — a JWT *about the user* (claims: `sub`, `iss`, `aud`, `exp`, `iat`, `nonce`, optionally `email`, `name`). Consumed by the client, not sent to APIs.
- **`/userinfo`** — endpoint returning claims for a valid access token.
- **`scope=openid`** — the trigger that turns an OAuth2 flow into an OIDC flow.
- **Discovery** — `/.well-known/openid-configuration` publishes all endpoints + the JWKS URI, enabling zero-config clients.

### 6.6 Bearer tokens (RFC 6750)

A **bearer** token means "whoever holds it may use it" — no proof of possession. Presented as `Authorization: Bearer <token>`. Simple but theft-prone → mandates TLS everywhere, short TTLs, and, for high-value APIs, **sender-constraining**.

### 6.7 Sender-constrained tokens: DPoP (RFC 9449)

**DPoP** (Demonstrating Proof-of-Possession) binds a token to a client-held key. The client sends a `DPoP` header — a signed JWT proving it holds the private key — alongside the access token. A stolen DPoP-bound token is useless without the key. The mTLS alternative (cert-bound tokens, RFC 8705) is in [[mtls]]. DPoP suits public clients that can't do mTLS.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Resource Owner | The user who owns the protected data. |
| Client | App/service requesting delegated access. Public (no secret) or confidential. |
| Authorization Server (AS) | The IdP: authenticates users, issues tokens. |
| Resource Server (RS) | API that validates tokens and serves resources. |
| Grant | The flow by which a client obtains a token. |
| Scope | Coarse permission string requested/granted. |
| PKCE | Verifier/challenge pair binding a code to its client. |
| id_token | OIDC JWT asserting user identity (to the client). |
| access_token | Credential sent to the RS to call the API. |
| Bearer | Token usable by any holder; no possession proof. |
| DPoP | Proof-of-possession binding a token to a key. |
| Discovery | `/.well-known/openid-configuration` metadata. |

## 8. Dependencies

```mermaid
flowchart LR
    TLS[[[networking-tcp-tls-dns]]<br/>TLS transport] --> O[OAuth2/OIDC]
    HTTP[[[http-and-rest]]<br/>redirects, headers, status] --> O
    O --> JWT[[[jwt-and-tokens]]<br/>token validation]
    O --> MTLS[[[mtls]]<br/>cert-bound tokens]
    O --> AZ[[[rbac-abac-zerotrust]]<br/>scopes -> policy]
    O --> MCP[[[mcp-security]]<br/>client-credentials for tools]
```

Builds on TLS (bearer tokens are worthless without it) and HTTP (the whole flow is redirects + headers). Everything downstream — token validation, policy, MCP tool auth — depends on getting the flow right.

## 9. Design principles

- **Centralize authentication** at the IdP; never re-implement login per service.
- **Least privilege** — request the minimal scopes; one token per audience.
- **Short-lived access tokens** + refresh; always have a revocation path.
- **PKCE for all interactive clients**; **client-credentials for machines** — never ROPC/implicit.
- **Separate user identity from service identity** (`id_token` vs client-credentials token).
- **Validate `redirect_uri` exactly** against a registered allowlist.

## 10. Real-world examples

- **GitHub:** OAuth apps + fine-grained PATs with scopes → your GitHub MCP server requests only the scopes it needs.
- **Kubernetes:** OIDC as an authentication mode for the API server (`--oidc-issuer-url`); service-account tokens for pods.
- **Slack/Google/Stripe:** third-party access via authorization-code + scopes with per-integration consent screens.

## 11. Best practices

- Use **discovery** (`/.well-known/openid-configuration`) instead of hardcoding endpoints/keys.
- Enforce PKCE + exact `redirect_uri` matching + `state` (CSRF) and `nonce` (replay, OIDC) parameters.
- Give agents/MCP servers **client-credentials** with narrowly-scoped tokens, one client per tool-tier.
- Prefer **sender-constrained** tokens (DPoP/mTLS) for high-value or destructive APIs.
- Keep access-token TTL short (minutes); rotate refresh tokens; never log any token.

## 12. Security considerations

| Threat | Mitigation |
| ------ | ---------- |
| Authorization-code interception | **PKCE** (RFC 7636). |
| Bearer token theft | TLS everywhere, short TTL, **DPoP/mTLS** binding. |
| CSRF on the redirect | `state` parameter checked on callback. |
| id_token replay | `nonce` bound to the session. |
| Open redirect / token exfiltration | Exact `redirect_uri` allowlist; no wildcards. |
| Over-broad scopes for agents | Minimal per-tool scopes; separate clients. |
| Token in logs → SIEM ingestion | Redact `Authorization`/`DPoP` headers. |

Maps to OWASP API #2 Broken Authentication — see [[owasp-and-api-security]].

## 13. Performance considerations

- **JWT access tokens** validate locally (cached JWKS, no IdP round-trip) — fast; the default at scale.
- **Opaque tokens** require an introspection call to the AS per request — cache results with a short TTL.
- Cache discovery metadata + JWKS with rotation handling; a cold JWKS fetch on every request is a bottleneck.
- Client-credentials tokens can be cached and reused until near-expiry rather than minted per call.

## 14. Common mistakes

- Using the **implicit** or **ROPC** grant in new systems (both deprecated).
- Sending the `id_token` to the API instead of the `access_token` (the id_token is for the client).
- Treating scopes as fine-grained authorization — they're coarse; real object-level checks live in [[rbac-abac-zerotrust]].
- Skipping `state`/`nonce`, or accepting a wildcard `redirect_uri`.
- Long-lived access tokens with no revocation path.

## 15. Practical implementations

**Authorization-code + PKCE, by hand (curl sketch):**

```bash
# 1. Generate PKCE pair
VERIFIER=$(openssl rand -base64 60 | tr -d '=+/' | cut -c1-64)
CHALLENGE=$(printf '%s' "$VERIFIER" | openssl dgst -sha256 -binary | openssl base64 | tr '+/' '-_' | tr -d '=')

# 2. Send user to /authorize (browser); AS redirects back with ?code=...&state=...
#    https://idp.example.com/authorize?response_type=code&client_id=app
#      &scope=openid%20siem:read&redirect_uri=https://app/cb
#      &state=$STATE&code_challenge=$CHALLENGE&code_challenge_method=S256

# 3. Exchange code for tokens
curl -s https://idp.example.com/token \
  -d grant_type=authorization_code -d client_id=app \
  -d code="$CODE" -d redirect_uri=https://app/cb \
  -d code_verifier="$VERIFIER"
# -> { "access_token": "...", "id_token": "...", "refresh_token": "...", "expires_in": 300 }
```

**Client-credentials for a service/agent:**

```bash
curl -s https://idp.example.com/token \
  -d grant_type=client_credentials \
  -d client_id=siem-mcp -d client_secret="$SECRET" \
  -d scope="siem:read"
# -> scoped access_token for machine-to-machine calls (no user)
```

**Calling the API with the bearer token:**

```bash
curl -s https://api.example.com/v1/incidents \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

## 16. Hands-on exercises

From `planning/.../exercises/m1-foundations.md` (E9–E12):

- Wire the **client-credentials** grant against a local Keycloak (docker) and call the feature-001 API (E12).

Micro-drills:

1. Generate a PKCE verifier/challenge pair and verify the S256 transform by hand.
2. Fetch a provider's `/.well-known/openid-configuration` and list its `token_endpoint`, `jwks_uri`, and supported grants.
3. Decode an `id_token` (see [[jwt-and-tokens]]) and identify the `nonce` claim.

## 17. Revision notes

- OAuth2 = authorization (scoped delegated access); OIDC = authentication (adds `id_token`, `/userinfo`, discovery, `scope=openid`).
- Roles: Resource Owner, Client, Authorization Server, Resource Server.
- Grants: **authcode+PKCE** (apps), **client-credentials** (services/agents/MCP), device, refresh. Implicit + ROPC deprecated.
- PKCE stops authorization-code interception via a verifier/challenge binding.
- Bearer = holder-of-token → TLS + short TTL + optional **DPoP** (RFC 9449) / mTLS (RFC 8705) binding.
- Send the **access_token** to the API; the **id_token** stays with the client.

## 18. Interview questions

1. AuthN vs AuthZ — which does OAuth2 provide, which does OIDC add, and how?
2. Walk the authorization-code + PKCE flow end to end. What attack does PKCE stop?
3. Client-credentials vs authorization-code — when do you use each? Which fits an MCP server?
4. Exactly what does OIDC add on top of OAuth2?
5. Why are the implicit and ROPC grants deprecated?
6. What does "bearer" mean, and how do you defend a bearer token against theft?
7. Compare DPoP and mTLS for sender-constraining a token.
8. How would you scope tokens for an agent that can query the SIEM but must never quarantine a host?

## 19. References (official)

- **RFC 6749** OAuth 2.0 Authorization Framework — <https://www.rfc-editor.org/rfc/rfc6749>
- **RFC 6750** Bearer Token Usage — <https://www.rfc-editor.org/rfc/rfc6750>
- **RFC 7636** PKCE — <https://www.rfc-editor.org/rfc/rfc7636>
- **RFC 9449** DPoP — <https://www.rfc-editor.org/rfc/rfc9449>
- **RFC 8705** OAuth 2.0 Mutual-TLS / Certificate-Bound Access Tokens — <https://www.rfc-editor.org/rfc/rfc8705>
- **OpenID Connect Core 1.0** — <https://openid.net/specs/openid-connect-core-1_0.html>

## 20. Completion criteria

- [ ] Explain the four roles, the token types, and every non-deprecated grant's use case.
- [ ] Walk authcode+PKCE end to end and state the attack PKCE prevents (C1).
- [ ] State precisely what OIDC adds over OAuth2 (C3).
- [ ] Choose the correct grant for a given scenario, including agents/MCP (C4).
- [ ] Explain bearer semantics and when/how to sender-constrain (DPoP vs mTLS).
