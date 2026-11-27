# TODO — M1 Unified Incident API + Client

> This is the work. Check items as you go. Each maps to a requirement (F#) and exercise (E#).

## Week 1 — HTTP/REST core

- [ ] Pick a stack; scaffold `src/` (F1)
- [ ] `Incident` model + in-memory store (F1)
- [ ] GET item (200/404) + collection (F2)
- [ ] POST create (201 + Location, 409 conflict) (F2, E1)
- [ ] PUT replace (idempotent) + DELETE (204/404) (F2, E1)
- [ ] Schema validation → 422 on bad input (F3)
- [ ] ETag + If-None-Match → 304 (F4, E2)
- [ ] Idempotency-Key on POST (F5, E3)

## Week 2 — API engineering

- [ ] Write `docs/openapi.yaml` (OAS 3.1) for incidents + alerts (E5)
- [ ] Validate the spec (linter/validator) (E5)
- [ ] Generate a client SDK from spec OR hand-write typed client (E6)
- [ ] Cursor pagination on collection (F6, E7)
- [ ] Token-bucket rate limiter → 429 + Retry-After (F7, E8)

## Week 3 — auth

- [ ] Run local Keycloak (docker); create a client (E12)
- [ ] Client-credentials grant in the client (F8, E12)
- [ ] JWT validation middleware: sig/iss/aud/exp + alg allowlist (F8, E9)
- [ ] RBAC check on mutating endpoints (F9, E10)
- [ ] OPA/Rego ABAC policy for one endpoint (F9, E11)

## Week 4 — networking / resilience

- [ ] Reverse proxy (NGINX/Envoy) with TLS + health checks + 2 backends (F11, E14)
- [ ] Client: timeouts + retry(backoff+jitter) + circuit breaker (F10, E15)
- [ ] Partition simulation → graceful degradation (E16)
- [ ] Latency breakdown report with `curl -w` (E13)

## Assessment prep

- [ ] All `tests/` acceptance checks pass (Part B)
- [ ] Design doc in `docs/` (Part A)
- [ ] Troubleshooting writeups (Part C)
- [ ] Update `../../progress-tracker.md`

## Stretch

- [ ] Deprecation/Sunset headers (S1)
- [ ] DPoP/mTLS (S2)
- [ ] Second vendor API + transformation to canonical (S3)
