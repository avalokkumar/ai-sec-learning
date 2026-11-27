# Security Domain

> **Domain:** security
> **Target level:** Advanced
> **Source specs:** feature-003 (Week 3) · feature-021 (Week 21) — planning/ai-native-security-platform-engineer/features/
> **Covers:** AuthN vs AuthZ, OAuth2/OIDC, JWT & tokens, mTLS/X.509, RBAC/ABAC/Zero Trust, OWASP API Security, threat modeling, platform security posture.

The token, trust, and policy layer under every API and MCP tool — then hardening the *whole* platform against an attacker's view. Week 3 lays the AuthN/AuthZ foundation; Week 21 revisits it as system-wide security engineering.

---

## Notes in this domain

| Note | Covers | Source | Level |
| ---- | ------ | ------ | ----- |
| [[oauth2-and-oidc]] | OAuth2 roles/grants, PKCE, OIDC id_token/userinfo/discovery, bearer tokens, DPoP sender-constraining | feature-003 | Advanced |
| [[jwt-and-tokens]] | JWT structure/claims/validation, JWKS, alg allowlist, API keys, sessions, token lifecycle & revocation | feature-003 | Advanced |
| [[mtls]] | Mutual TLS, X.509 certs, cert lifecycle, cert-bound tokens, where mTLS sits in the platform mesh | feature-003 | Advanced |
| [[rbac-abac-zerotrust]] | RBAC vs ABAC, OPA/Rego, Zero Trust (NIST SP 800-207), secrets management (Vault/KMS) | feature-003, feature-021 | Advanced |
| [[owasp-and-api-security]] | OWASP API Security Top 10 (2023), API attack surface, per-risk controls, LLM Top 10 tie-in | feature-021 | Advanced |
| [[threat-modeling-and-platform-security]] | Threat modeling, STRIDE, DFDs, defense-in-depth, platform security posture | feature-021 | Advanced |

---

## Intra-domain topic map

```mermaid
flowchart TD
    O[oauth2-and-oidc<br/>delegated auth + flows] --> J[jwt-and-tokens<br/>token format + validation]
    O --> M[mtls<br/>sender-constrained / service auth]
    J --> M
    O --> R[rbac-abac-zerotrust<br/>policy + trust model]
    J --> R
    M --> R
    R --> OW[owasp-and-api-security<br/>API attack surface]
    O --> OW
    J --> OW
    OW --> T[threat-modeling-and-platform-security<br/>whole-platform hardening]
    R --> T
    M --> T
```

Read left-to-right: establish identity (OAuth2/OIDC) → carry it (JWT/tokens) → constrain it (mTLS) → decide with it (RBAC/ABAC/Zero Trust) → know the API risks (OWASP) → harden the whole system (threat modeling + platform security).

## Cross-domain links

- Builds on foundations: [[networking-tcp-tls-dns]], [[http-and-rest]].
- Feeds into: [[mcp-security]] (M5 MCP tool auth), the `apis` and `platform` domains (gateway auth, service mesh).

## References (domain-wide, official)

- RFC 6749 OAuth 2.0 · RFC 6750 Bearer · RFC 7519 JWT · RFC 7636 PKCE · RFC 8705 mTLS/cert-bound tokens · RFC 9449 DPoP · RFC 5280 X.509.
- OpenID Connect Core 1.0 · OWASP API Security Top 10 · OWASP Top 10 for LLM Applications · NIST SP 800-207 Zero Trust Architecture.
