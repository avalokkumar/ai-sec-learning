# Requirements — M1 Unified Incident API + Client

## Functional (Essential / Must)

- **F1** Incidents resource at `/v1/incidents` and `/v1/incidents/{id}`.
- **F2** Methods with correct semantics + status codes: GET(200/404), POST(201+Location/409), PUT(200/204 idempotent), DELETE(204/404).
- **F3** JSON payloads validated against a schema (reject unknown/invalid → 422).
- **F4** `ETag` on items; `If-None-Match` → 304.
- **F5** `Idempotency-Key` on POST → repeats return the first result, no duplicate.
- **F6** Cursor pagination on the collection (`cursor`, `limit`≤100, `next_cursor`).
- **F7** Token-bucket rate limiting → 429 + `Retry-After` + `X-RateLimit-*`.
- **F8** OAuth2 client-credentials; validate JWT (sig via JWKS, iss, aud, exp/nbf, alg allowlist).
- **F9** One authorization policy: mutating endpoints require a role/attribute check (RBAC or OPA/ABAC).
- **F10** Resilient client: content negotiation, retry only 5xx/429 with backoff+jitter, timeout, circuit breaker.
- **F11** Reverse proxy in front (TLS termination + health checks) with two backend instances.

## Functional (Stretch / Could)

- **S1** `Deprecation`/`Sunset` headers demoing a v1→v2 change.
- **S2** DPoP or mTLS sender-constrained tokens.
- **S3** Second vendor-shaped API + a transformation to the canonical `Incident` (seed for M6 standardization).

## Non-Functional

- **Performance:** connection reuse; p99 request < 100ms locally (no artificial sleeps in hot path). *(SLA/SLO: local dev target only — not production.)*
- **Reliability:** graceful shutdown on SIGTERM; no hung requests (timeouts everywhere).
- **Security:** HTTPS via proxy; never log `Authorization`; secrets from env/Vault, not code.
- **Quality gates:** `tests/` acceptance checks pass; OpenAPI validates in CI.
- **Observability:** structured request logs (method, path, status, latency) — foreshadows M3.
- **Docs:** `docs/openapi.yaml` + `architecture.md` + assessment design doc.

## Out of scope (Non-requirements)

- Persistent database (in-memory store is fine at M1).
- Multi-tenant auth, refresh-token UX, production TLS certs.
- Real SIEM integration (that's M3+).
