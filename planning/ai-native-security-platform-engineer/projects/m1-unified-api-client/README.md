# M1 Mini-Project — Unified Incident API + Client

> **Milestone:** M1 Foundations · **Type:** Mini project (template with intentional TODOs).
> **You complete the TODOs.** This repo is intentionally incomplete — the learning is in filling it.

## Goal

Build a small **Incidents API** and a **resilient client** that together exercise every M1 concept:
HTTP semantics, REST design, OpenAPI, auth (OAuth2 + JWT), rate limiting, pagination, retries, and a reverse proxy.

This is the seed of the capstone's **API Standardization Layer** (`docs/init.md` L1008): later milestones extend it to normalize *multiple* vendor APIs.

## What you'll build (progressively, W1→W4)

```mermaid
flowchart LR
    Client[Resilient Client<br/>retries/backoff/breaker] --> Proxy[Reverse Proxy<br/>TLS term, health]
    Proxy --> API[Incidents API<br/>REST + OpenAPI + authz + rate limit]
    API --> Store[(In-memory store)]
    IdP[Local Keycloak] -.JWT/JWKS.-> API
    IdP -.client-credentials.-> Client
```

## Scope (from M1 features)

| Week | Add |
| ---- | --- |
| W1 | Incidents resource: GET/POST/PUT/DELETE, correct status codes, ETag, Idempotency-Key |
| W2 | OpenAPI 3.1 spec, cursor pagination, token-bucket rate limiting |
| W3 | OAuth2 client-credentials + full JWT validation + one RBAC/ABAC policy |
| W4 | Reverse proxy + health checks; client timeouts/retries/circuit breaker |

## Choose ONE stack (per `docs/init.md` L342–L360)

- **Python:** FastAPI + Pydantic + httpx  (recommended for speed)
- **Java:** Spring Boot + Jackson
- **TypeScript:** Express + Zod

## Layout

```text
m1-unified-api-client/
├── README.md          # this file
├── requirements.md    # functional + non-functional requirements
├── architecture.md    # design + diagrams + decisions
├── TODO.md            # your checklist (the actual work)
├── exercises.md       # maps to exercises/m1-foundations.md
├── notes.md           # your running notes / reflections
├── src/               # your implementation (stubs with TODOs)
├── tests/             # acceptance checks (skeletons that fail until done)
├── examples/          # sample requests/responses, curl transcripts
└── docs/              # your OpenAPI spec + design doc for the assessment
```

## Done when

All checks in `../../assessments/m1-foundations.md` Part B pass, and `TODO.md` is fully checked.

## Ground rules

- Do **not** paste a finished solution from elsewhere — the value is in building it.
- Keep code small and readable; prefer stdlib/framework features over new deps (lazy > clever).
- Every non-trivial behavior needs a test in `tests/` that fails if the behavior breaks.
