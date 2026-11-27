# Architecture — M1 Unified Incident API + Client

## Component view

```mermaid
flowchart TD
    subgraph ClientSide
      C[Resilient Client<br/>httpx/requests]
      CB[Circuit Breaker + Retry/Backoff]
      C --> CB
    end
    CB --> PX[Reverse Proxy<br/>NGINX/Envoy: TLS, health, LB]
    PX --> A1[API instance 1]
    PX --> A2[API instance 2]
    A1 & A2 --> MW[Middleware chain<br/>authn(JWT) → authz(RBAC/ABAC) → rate limit]
    MW --> H[Handlers CRUD]
    H --> S[(In-memory store)]
    IDP[Keycloak IdP] -. JWKS .-> MW
    IDP -. client-credentials token .-> C
```

## Request middleware order (why it matters)

```mermaid
sequenceDiagram
    participant R as Request
    participant RL as Rate limiter
    participant AN as AuthN (JWT)
    participant AZ as AuthZ (policy)
    participant H as Handler
    R->>RL: check bucket (cheap, pre-auth to shed load)
    RL->>AN: validate JWT (sig/iss/aud/exp/alg)
    AN->>AZ: check role/attributes for action+resource
    AZ->>H: business logic
    H-->>R: response (+ETag, +X-RateLimit-*)
```

> **Design decision:** rate-limit *before* auth to shed abusive load cheaply, but keep per-identity limits *after* auth. Document your choice and its tradeoff.

## Key decisions (fill in as you build)

| Decision | Options | Your choice | Why |
| -------- | ------- | ----------- | --- |
| Stack | FastAPI / Spring / Express | TODO | |
| AuthZ model | RBAC / ABAC(OPA) | TODO | |
| Pagination | offset / cursor | cursor (required) | stable at scale |
| Rate limit algo | token/leaky/window | token bucket (required) | absorbs bursts |
| Idempotency store | in-memory map / TTL cache | TODO | |

## Failure-mode table (distributed thinking — feature-004)

| Failure | Detection | Handling |
| ------- | --------- | -------- |
| Backend down | proxy health check | reroute to healthy instance |
| Slow backend | client timeout | fail fast; breaker opens after N failures |
| Duplicate POST on retry | idempotency key seen | return first result |
| Token revoked | (M1 limitation) | short TTL; note upgrade path to introspection |

## Ponytail notes (intentional simplifications)

- `ponytail:` in-memory store — no persistence; ceiling: data lost on restart; upgrade path: swap for SQLite/Postgres in a later milestone.
- `ponytail:` JWT validated locally only — ceiling: revocation lag up to token TTL; upgrade: token introspection or denylist (documented in feature-003).
