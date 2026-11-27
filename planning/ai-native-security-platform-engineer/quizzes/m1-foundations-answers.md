# M1 Foundations — Answer Key

> Attempt `m1-foundations.md` first. Answers include brief rationale (learning > memorization).

## Week 1

1. **c) 204** — success, no representation to return.
2. **c) POST** — not idempotent (repeats create duplicates).
3. **b) client error** — 4xx = client's fault; 5xx = server's.
4. GET must be **safe** (no state change) so it's cacheable/prefetch-able and safe to retry; crawlers/proxies/prefetch would trigger side effects if GET mutated state.
5. Flaw: creation should return **201 + Location** (and the created body). Fix: set status 201, `Location: /v1/incidents/{id}`, return the resource.
6. YAML: comments allowed, more readable for hand-authored specs, anchors reduce repetition. Footgun: unquoted `no`/`yes` → booleans (Norway problem); quote ambiguous scalars.
7. Async SIEM search: `POST /searches` → **202 Accepted** + `Location: /searches/{id}`; poll `GET /searches/{id}` → 200 with `status: running|done`; when done `GET /searches/{id}/results` → 200 (paginate). Use `Retry-After` on polls.

## Week 2

1. **b) add an optional field** — additive = non-breaking.
2. **b) token bucket** — accumulates tokens to absorb bursts up to bucket size.
3. gRPC: internal, low-latency, typed contracts, streaming. GraphQL: clients need flexible field selection / avoid over-fetch / aggregate multiple sources.
4. Duplicates: client retried a non-idempotent POST. Fix client: retry only idempotent/keyed requests; fix server: accept **Idempotency-Key** and dedupe.
5. Cursor/keyset pagination is stable under inserts/deletes and avoids deep-offset scans; offset drifts and degrades.
6. Versioning: introduce `/v2`, keep `/v1` during a published **deprecation window**; announce via `Deprecation`/`Sunset` headers + changelog; provide migration guide; monitor v1 usage before removal.

## Week 3

1. **c) client-credentials** — machine-to-machine, no user present.
2. **b) rejected** — `alg:none` and unexpected algs must be refused (enforce allowlist).
3. Checks: signature via JWKS, `iss`, `aud`, `exp`/`nbf`, alg allowlist. Skipping `aud` lets a token minted for another service be replayed against yours (audience confusion).
4. Local validation can't see revocation. Mitigate: short token TTL, token introspection for high-value ops, a revocation list/`jti` denylist, or push revocation events.
5. RBAC: role `analyst`→`incident:read`; role `owner`→`incident:close`. ABAC: allow `close` when `resource.owner == subject.id` (attribute-based), allow `read` when `subject.role == analyst`.
6. Agent authz: client-credentials token with **read-only scopes** (`siem:search`), no `delete`/`quarantine` scopes; enforce via OPA policy denying mutating actions; separate high-risk tools behind human approval.

## Week 4

1. **b) TCP.**
2. **a) C and A** — consistency vs availability during a partition.
3. Separate address spaces → a crashing process doesn't corrupt others; threads share memory so one can corrupt the whole process.
4. You can't distinguish slow from dead, so you time out and retry; retries are only safe if the operation is idempotent → they belong together.
5. LB: distribute connections/requests across backends. Reverse proxy: terminate + forward (TLS, caching, rewriting). Gateway: adds API concerns (authn, rate limit, versioning, transforms).
6. Causes: non-idempotent writes + retries, at-least-once delivery, duplicate deploys processing the same event, clock-based dedup failing under skew. Fixes: idempotency keys, dedup store, exactly-once-effect design, avoid wall-clock for correctness.

## Milestone quiz

1. Diagram should show: Agent → DNS → LB → Gateway (authn: JWT validate; rate limit: token bucket→429) → Service (authz: RBAC/ABAC) → paginated JSON response (cursor) with ETag caching; retries/timeouts on the agent side. Label each M1 concept at its layer.
2. Standardization answer should cover: one **OpenAPI/JSON Schema** canonical contract; per-vendor **transformation** (field mapping, enum/unit normalization); **auth normalization** (each vendor's API key/OAuth → internal token); **failure handling** (per-vendor rate limits, retries, breakers) surfaced as a uniform error envelope.
