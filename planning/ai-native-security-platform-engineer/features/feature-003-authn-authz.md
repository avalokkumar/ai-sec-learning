# Feature 003 — Authentication & Authorization: OAuth2, OIDC, JWT, mTLS, RBAC/ABAC, Zero Trust (Week 3)

> **Milestone:** M1 Foundations · **Week:** 3 · **Source:** `docs/learning_plan.md` L187–L215; depth from `docs/init.md` L634–L687, L804–L845.
> **Week level (source):** **Advanced** (`learning_plan.md` L194–L196). Target: *design secure APIs* (L213).

---

## Title & Objectives

**Title:** Proving who you are and what you may do — the token, trust, and policy layer under every API and MCP tool.

**Objectives:**

- Distinguish **authentication** (who) from **authorization** (what allowed).
- Implement OAuth2 flows + OIDC, validate JWTs correctly, and know when to use mTLS/API keys/sessions.
- Model access with RBAC vs ABAC and apply Zero Trust + secrets-management principles.

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Explain OAuth2 authorization-code + PKCE flow end to end |
| C2 | Validate a JWT correctly (sig, `iss`, `aud`, `exp`, `nbf`, alg allowlist) |
| C3 | State OIDC's addition over OAuth2 (`id_token`, userinfo) |
| C4 | Choose between API key / bearer / mTLS / session for a given scenario |
| C5 | Model the same access rule in RBAC and ABAC |
| C6 | Describe Zero Trust + how secrets are managed (Vault/KMS) |

## Dependencies

- **Prereq:** feature-001 (HTTP headers, TLS), feature-002 (securing specs/endpoints).
- **Feeds:** M2 gateway auth, M5 MCP auth (`init.md` L530, L582), feature-021 security engineering (W21 advanced re-visit).

```mermaid
flowchart LR
    F001[HTTP/TLS] --> F003[AuthN/AuthZ]
    F002[API Eng] --> F003
    F003 --> GW[M2 Gateway auth]
    F003 --> MCP[M5 MCP auth]
    F003 --> SEC[M6 W21 Security Eng]
```

## Concepts covered (from `learning_plan.md` L200–L211)

OAuth2 · OIDC · JWT · API Keys · Bearer tokens · Sessions · mTLS · RBAC · ABAC · Zero Trust principles · Secrets management. (Plus `init.md` L644–L686: TLS, IAM, OPA, Vault, KMS, Keycloak, Auth0.)

---

## 1. Introduction

**Authentication (AuthN)** establishes identity; **Authorization (AuthZ)** decides permitted actions. Modern APIs delegate AuthN to an **Identity Provider (IdP)** via **OAuth2/OIDC**, carry claims in **JWTs** or opaque tokens, and enforce AuthZ with **RBAC/ABAC** policies — increasingly under a **Zero Trust** model where no network location is implicitly trusted.

## 2. Why this topic exists

Passwords-everywhere and shared secrets don't scale to 100+ integrations and AI agents acting on your behalf. OAuth2 lets a client act **with delegated, scoped, revocable authority** without holding the user's password. In this role you'll secure both **APIs** and **MCP tools that expose SIEM capabilities to agents** (`init.md` L1025–L1027) — mis-scoped tokens there are catastrophic.

## 3. Historical background

- **HTTP Basic/Digest** (RFC 2617) — credentials per request.
- **OAuth 1.0** (2010, signature-based) → **OAuth 2.0 (RFC 6749, 2012)** — token-based, TLS-reliant.
- **JWT (RFC 7519, 2015)**, **Bearer (RFC 6750)**.
- **OpenID Connect (2014)** — identity layer on OAuth2.
- **PKCE (RFC 7636)** — protects public clients.
- **mTLS (RFC 8705)**, **DPoP (RFC 9449)** — sender-constrained tokens (all in `init.md` L804–L823).

## 4. Industry adoption

Okta, Auth0, Keycloak, Azure AD/Entra, Google Identity all speak OAuth2/OIDC. Cloud IAM (AWS/GCP/Azure) implements RBAC/ABAC. OPA (Open Policy Agent) is the de-facto policy engine; Vault/KMS the secrets stores (`init.md` L676–L686).

## 5. Core concepts

### 5.1 OAuth2 roles & grants

- **Roles:** Resource Owner, Client, Authorization Server, Resource Server.
- **Grants:** Authorization Code (+**PKCE** — the default for apps), Client Credentials (service-to-service — key for MCP servers/agents), Device Code (input-constrained), Refresh Token. **Implicit** and **ROPC** are deprecated.
- **Tokens:** access token (short-lived, scoped), refresh token (renew), scopes (coarse permissions).

### 5.2 OIDC

Adds an **`id_token`** (a JWT about the *user*), `/userinfo` endpoint, standard claims (`sub`, `email`), and discovery (`/.well-known/openid-configuration`). OAuth2 = authorization; OIDC = authentication built on it.

### 5.3 JWT

`header.payload.signature`, base64url. Signed (JWS) with HMAC or RSA/EC. **Validation must check:** signature against IdP JWKS, `iss`, `aud`, `exp`/`nbf`, and an **algorithm allowlist** (reject `alg: none` and unexpected algs). Don't put secrets in payload (it's readable).

### 5.4 Other credentials

- **API keys:** simple, long-lived, coarse — good for server-side identification, bad as sole auth for sensitive ops.
- **Bearer tokens:** whoever holds it can use it → require TLS + short TTL; consider **sender-constrained** (mTLS/DPoP).
- **Sessions/cookies:** stateful, browser-centric; CSRF concerns.

### 5.5 mTLS / TLS

TLS authenticates the server; **mutual TLS** also authenticates the client via certificate — strong for service-to-service and Zero Trust meshes (M2 service mesh).

### 5.6 RBAC vs ABAC

- **RBAC:** permissions grouped into roles; user→role→permissions. Simple, coarse.
- **ABAC:** decisions from **attributes** (user dept, resource sensitivity, time, location) via policy. Flexible, fine-grained; harder to reason about. OPA/Rego expresses both.

### 5.7 Zero Trust & secrets

- **Zero Trust:** never trust by network position; authenticate + authorize + encrypt every request; least privilege; assume breach.
- **Secrets management:** no secrets in code/repos; use Vault/KMS, short-lived dynamic credentials, rotation, audit.

## 6. Architecture — OAuth2 authorization-code + PKCE

```mermaid
sequenceDiagram
    participant U as User
    participant App as Client App
    participant AS as Auth Server (IdP)
    participant API as Resource Server
    App->>AS: /authorize?response_type=code&code_challenge=... (redirect U)
    U->>AS: authenticate + consent
    AS-->>App: redirect back with authorization code
    App->>AS: /token (code + code_verifier + client creds)
    AS-->>App: access_token (+ id_token, refresh_token)
    App->>API: GET /v1/incidents (Authorization: Bearer <access_token>)
    API->>API: validate JWT (sig/iss/aud/exp), check scope/role
    API-->>App: 200 or 401/403
```

## 7. Components

IdP/Authorization Server (Keycloak/Auth0) · JWKS endpoint · Resource Server middleware · Policy engine (OPA) · Secrets store (Vault/KMS) · optional service mesh (mTLS).

## 8. Workflows

- **User login:** authcode+PKCE → tokens → call API.
- **Service-to-service (agent/MCP):** client-credentials grant → scoped access token.
- **Token refresh:** refresh_token → new access_token.
- **AuthZ decision:** API calls OPA with subject+action+resource+context → allow/deny.

## 9. Design principles

- **Least privilege**: minimal scopes/roles per token.
- **Short-lived tokens** + refresh; **revocation** path.
- **Centralize AuthN** (IdP), **decentralize AuthZ enforcement** (each service checks).
- **Separate identity of user vs service** (id_token vs client-credentials).

## 10. Best practices

- Always validate JWT fully; cache JWKS with rotation.
- Enforce alg allowlist; never accept `none`.
- Use PKCE for all interactive clients; client-credentials for machines.
- Store secrets in Vault/KMS; rotate; never log tokens (they'd land in SIEM!).
- Prefer sender-constrained tokens (mTLS/DPoP) for high-value APIs.

## 11. Security considerations

- **Bearer theft:** TLS everywhere, short TTL, DPoP/mTLS binding.
- **Token leakage into logs/SIEM** — redact `Authorization`.
- **Confused deputy / over-broad scopes** for agents — scope MCP tools narrowly.
- **JWT pitfalls:** `alg:none`, weak HMAC keys, missing `aud` check, accepting expired tokens.
- OWASP API #2 (Broken Authentication), #5 (BFLA), #1 (BOLA) — feature-021.

## 12. Performance considerations

- Validate JWT locally (no IdP round-trip) via cached JWKS — fast.
- Opaque tokens need introspection (network cost) — cache with TTL.
- OPA decisions in-process/sidecar for low latency.

## 13. Real-world examples

- **GitHub:** PATs/fine-grained tokens + OAuth apps + scopes → your GitHub MCP must request minimal scopes.
- **Kubernetes:** RBAC (`Role`/`RoleBinding`) + service-account tokens (feature-005).
- **AWS:** IAM policies = ABAC-ish with conditions.

## 14. Practical implementations

**JWT validation (Python) — the checks that matter:**

```python
import jwt  # PyJWT
from jwt import PyJWKClient

JWKS = PyJWKClient("https://idp.example.com/.well-known/jwks.json")

def verify(token: str) -> dict:
    signing_key = JWKS.get_signing_key_from_jwt(token).key
    return jwt.decode(
        token, signing_key,
        algorithms=["RS256"],                 # allowlist — never "none"
        audience="incidents-api",             # aud check
        issuer="https://idp.example.com/",    # iss check
        options={"require": ["exp", "iat", "aud", "iss"]},
    )  # raises on bad sig / expired / wrong aud/iss
```

**ABAC policy (OPA / Rego):**

```rego
package authz
default allow = false

# analysts may read incidents; only owners may close them
allow {
  input.action == "read"
  input.resource.type == "incident"
  input.subject.role == "analyst"
}
allow {
  input.action == "close"
  input.resource.owner == input.subject.id
}
```

**RBAC middleware sketch (TS/Express):**

```ts
const permits: Record<string, string[]> = {
  analyst: ["incident:read"],
  responder: ["incident:read", "incident:close"],
};
export const require = (perm: string) => (req, res, next) =>
  permits[req.user.role]?.includes(perm) ? next() : res.status(403).end();
```

## 15. Interview questions

1. AuthN vs AuthZ — where does each live in a request?
2. Why PKCE? What attack does it stop?
3. Enumerate the JWT validation checks; what happens if you skip `aud`?
4. Client-credentials vs authorization-code — when each?
5. RBAC vs ABAC tradeoffs; model "analysts can read, owners can close".
6. How do you secure a bearer token against theft? (TLS, TTL, DPoP/mTLS.)
7. Zero Trust in one sentence, and one concrete enforcement mechanism.
8. How would you scope an MCP tool that can run SIEM searches vs one that can quarantine a host?

## 16. Quiz questions (answers in `quizzes/m1-foundations-answers.md`)

- **MCQ (Basic):** Which grant suits service-to-service? (a)implicit (b)authcode (c)client-credentials (d)device
- **MCQ (Intermediate):** A JWT with `alg: none` should be… (a)accepted if unsigned (b)rejected (c)re-signed (d)ignored
- **Debugging (Intermediate):** Tokens validate locally but a revoked user still has access for 30 min. Explain + mitigate.
- **Scenario (Advanced):** Design authz for an AI agent that can query the SIEM but must never delete data.

## 17. Coding exercises (see `exercises/m1-foundations.md` E9–E12)

1. Add full JWT validation middleware to the feature-001 API.
2. Add scope/role checks (RBAC) to write endpoints.
3. Write an OPA policy + integrate a decision call for one endpoint (ABAC).
4. Wire client-credentials grant against a local Keycloak (docker) and call the API.

## 18. Milestone exercises (M1 project)

- Secure the M1 unified API client with OAuth2 client-credentials + JWT validation.
- Add a policy that distinguishes read vs mutate operations.

## 19. References (official)

- **RFC 6749** OAuth 2.0 — <https://www.rfc-editor.org/rfc/rfc6749>
- **RFC 6750** Bearer tokens — <https://www.rfc-editor.org/rfc/rfc6750>
- **RFC 7519** JWT — <https://www.rfc-editor.org/rfc/rfc7519>
- **RFC 7636** PKCE — <https://www.rfc-editor.org/rfc/rfc7636>
- **RFC 8705** mTLS / cert-bound tokens — <https://www.rfc-editor.org/rfc/rfc8705>
- **RFC 9449** DPoP — <https://www.rfc-editor.org/rfc/rfc9449>
- **OpenID Connect Core** — <https://openid.net/specs/openid-connect-core-1_0.html>
- **RFC 5280** X.509 — <https://www.rfc-editor.org/rfc/rfc5280>
- **OPA / Rego** — <https://www.openpolicyagent.org/docs/latest/>
- **NIST SP 800-207 Zero Trust** — <https://csrc.nist.gov/pubs/sp/800/207/final>

## 20. Revision notes (also `revisions/m1.md`)

- AuthN=who (OIDC), AuthZ=what (RBAC/ABAC).
- OAuth2 grants: authcode+PKCE (apps), client-credentials (services).
- JWT checks: sig(JWKS) + iss + aud + exp/nbf + alg allowlist.
- Bearer = holder-of-token → TLS + short TTL + (DPoP/mTLS) binding.
- RBAC(roles) vs ABAC(attributes/policy, OPA/Rego).
- Zero Trust: verify every request, least privilege, assume breach; secrets in Vault/KMS.

---

## Recommended target level

**Advanced** for OAuth2/JWT/API security (`init.md` L281–L282, L670; `learning_plan.md` L749–L750); **Intermediate** for OPA/ABAC tooling depth this week (revisited W21).

## Completion criteria (Week 3)

- [ ] C1–C6 met.
- [ ] Exercises E9–E12 pass.
- [ ] Week-3 quiz ≥ 80%.
- [ ] M1 API secured with OAuth2 + JWT validation + one policy.
