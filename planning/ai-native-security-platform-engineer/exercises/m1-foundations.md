# M1 Foundations — Exercises (Weeks 1–4)

> Each exercise has an **acceptance check** (how you know it's done). Do them in the M1 project repo (`projects/m1-unified-api-client/`).
> Difficulty tags: `[F]`oundation `[B]`asic `[I]`ntermediate `[A]`dvanced.

## Week 1 — HTTP/REST/JSON/YAML/Networking

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E1 | Add `PUT` (idempotent replace) + `DELETE` to the incidents API with correct status codes | B | PUT twice = same state; DELETE returns 204; missing = 404 |
| E2 | Add `ETag` + `If-None-Match` handling | I | Unchanged resource returns 304 with no body |
| E3 | Add `Idempotency-Key` to POST so repeats don't double-create | I | Same key twice → one resource, second returns the first |
| E4 | Build a client that negotiates `application/json` and retries only 5xx/429 | I | 4xx not retried; 5xx retried; logs show decision |
| E1b | Hand-convert a JSON payload to YAML and back; explain one YAML gotcha you hit | F | Round-trips identically; gotcha documented |

## Week 2 — API Engineering

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E5 | Author an OpenAPI 3.1 doc for incidents + alerts; validate it | B | Passes `openapi` linter/validator with 0 errors |
| E6 | Generate a client SDK from the spec and call the E1 server | I | Generated client performs CRUD successfully |
| E7 | Implement cursor pagination on `GET /v1/incidents` | I | Stable pages under concurrent inserts; `next_cursor` works |
| E8 | Token-bucket rate limiter middleware → 429 + `Retry-After` | A | Burst allowed to bucket size; excess gets 429 + header |

## Week 3 — AuthN/AuthZ

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E9 | JWT validation middleware (sig/iss/aud/exp + alg allowlist) | I | `alg:none` rejected; expired rejected; wrong `aud` rejected |
| E10 | RBAC checks on write endpoints | B | analyst cannot close; responder can |
| E11 | OPA/Rego policy + decision call for one endpoint (ABAC) | A | owner-only "close" enforced via policy, not code branches |
| E12 | Client-credentials grant against local Keycloak (docker) | I | Client obtains token and calls API with it |

## Week 4 — Linux/Networking/Distributed Systems

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E13 | Break down request latency with `curl -w` for a real API | F | Report identifies largest of dns/conn/tls/ttfb |
| E14 | Two backends behind NGINX/Envoy reverse proxy + health checks; kill one | I | Traffic reroutes; no client errors during failover |
| E15 | Add timeouts + retry + circuit breaker to the E4/E6 client | A | Open breaker short-circuits; half-open recovers |
| E16 | Simulate a partition (block port) and make the client degrade gracefully | A | No hang; bounded wait; clear degraded response + log |

## Definition of "exercise done"

- Code committed with a short note in `projects/m1-unified-api-client/notes.md`.
- Acceptance check demonstrably passes (screenshot/log/test).
- One-line reflection: what tradeoff did this exercise reveal?
