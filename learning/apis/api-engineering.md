# API Engineering — Cross-Cutting Mechanics

> **Domain:** apis
> **Target level:** Advanced
> **Source specs:** feature-002 (Week 2) — planning/ai-native-security-platform-engineer/features/feature-002-api-engineering.md
> **Prerequisites:** [[http-and-rest]], [[json-and-yaml]]
> **Feeds into:** [[openapi-and-contracts]], [[grpc-and-graphql]], [[versioning-and-compatibility]], [[api-standardization]]

---

## 1. Introduction

API engineering is the discipline of the **cross-cutting mechanics** every serious HTTP API needs regardless of domain: how it paginates, throttles, retries, deduplicates, caches, and pushes events. These are the invariants that let hundreds of integrations behave uniformly — the mechanical substrate beneath a [[api-standardization|standardization layer]]. Where [[http-and-rest]] gives you the protocol and [[openapi-and-contracts]] gives you the description, this note gives you the *behavioral* contract: what a well-engineered endpoint does under load, on failure, and at scale.

## 2. Learning objectives

- Place an API on the **Richardson Maturity Model** (RMM) and explain what HATEOAS buys and costs.
- Choose a **pagination** strategy (offset vs cursor vs link-header) by data shape and scale.
- Design **rate limiting** with the right algorithm (token/leaky bucket, fixed/sliding window) and communicate it via `429` + `Retry-After` + `X-RateLimit-*`.
- Implement **retries** that are safe: transient-only, idempotent-only, exponential backoff + jitter, bounded by circuit breakers and timeouts.
- Build **webhooks** with signed, retried, at-least-once delivery and consumer-side dedup.
- Apply **idempotency keys** and reason about safe/idempotent methods per **RFC 9110**.
- Use **ETag/Cache-Control** to make responses cacheable and conditional.

## 3. Why this topic exists

An endpoint that "returns the right JSON" is not an API. Under real traffic it must bound payloads (pagination), protect itself (rate limiting), survive partner flakiness (retries + breakers), avoid double-charging on a network blip (idempotency), and notify consumers without polling (webhooks). These mechanics are where integrations break in production. Standardizing them once — instead of re-inventing per vendor — is the whole premise of the platform (`init.md` L155–L167).

## 4. Industry adoption

- **Stripe** — the reference implementation for idempotency keys and safe retries on `POST`.
- **GitHub** — link-header pagination (`Link: <…>; rel="next"`) and `X-RateLimit-*` headers.
- **AWS** — token/next-token pagination across nearly every SDK; `Retry-After` on throttling.
- **Slack / GitHub / Stripe webhooks** — HMAC-signed payloads with timestamped signatures.
- **CDNs & browsers** — `ETag` / `Cache-Control` conditional requests everywhere.

## 5. Architecture overview

```mermaid
flowchart LR
    C[Client / Agent] -->|request + Idempotency-Key| GW[API Gateway<br/>rate limit · auth · cache]
    GW -->|429 + Retry-After| C
    GW --> APP[API Service]
    APP --> IDEM[(Idempotency store)]
    APP --> DB[(Data store<br/>cursor keyset)]
    APP -->|event| WH[Webhook dispatcher<br/>sign · retry · DLQ]
    WH -->|POST + HMAC sig| SUB[Subscriber endpoint]
    WH -.at-least-once.-> Q[[Queue / Kafka]]
```

The gateway ([[api-gateways]]) enforces rate limits, auth, and caching at the edge. The service owns idempotency and pagination against its store. A webhook dispatcher pushes events with signing and retry, often backed by a durable queue ([[kafka]], [[data-pipelines]]) for at-least-once semantics.

## 6. Core concepts

### 6.1 REST maturity (Richardson Maturity Model)

| Level | Name | Characteristic |
| ----- | ---- | -------------- |
| 0 | "The Swamp of POX" | Single URI, single verb (usually `POST`), RPC-over-HTTP |
| 1 | Resources | Many URIs, still one verb |
| 2 | HTTP verbs | Proper methods + status codes (`GET`/`POST`/`PUT`/`DELETE`, `2xx`/`4xx`) — where most "REST" APIs live |
| 3 | Hypermedia (HATEOAS) | Responses embed links driving next actions; client follows `rel`s, not hardcoded URIs |

HATEOAS decouples clients from URI structure and encodes state transitions in the payload. Cost: heavier responses, more client machinery, and few clients actually navigate links — so most teams stop at Level 2 deliberately. Know the model to justify *where* you stop.

### 6.2 Pagination

| Strategy | How | Pros | Cons |
| -------- | --- | ---- | ---- |
| **Offset/limit** | `?offset=40&limit=20` | Trivial; jump to page N | Drifts on insert/delete; `OFFSET` scans get slow deep in |
| **Cursor/keyset** | opaque cursor encodes last-seen sort key | Stable under writes; O(1) seek via index | No random page access; cursor must be opaque & signed |
| **Link header / next-token** | server returns `Link: …rel="next"` or `next_token` | Client stays dumb; server controls scheme | Opaque; can't precompute total pages |

Prefer **cursor** for large/growing collections. Encode `(sort_key, id)` so ties are deterministic; make the cursor opaque (base64) so its structure isn't a contract.

### 6.3 Rate limiting

| Algorithm | Behavior | Use when |
| --------- | -------- | -------- |
| **Token bucket** | Refill at rate R, capacity B; each call spends a token | Bursty traffic tolerated up to B |
| **Leaky bucket** | Fixed drain rate; queue/overflow | Smooth, shape outflow |
| **Fixed window** | Count per wall-clock window | Simplest; boundary spikes (2× at edges) |
| **Sliding window** | Weighted/rolling count | Smooths boundary problem |

Communicate limits: `429 Too Many Requests` + `Retry-After: <seconds>` + `X-RateLimit-Limit` / `X-RateLimit-Remaining` / `X-RateLimit-Reset`. Enforce at the gateway ([[api-gateways]]); rate limiting is also an abuse/DoS control ([[owasp-and-api-security]]).

### 6.4 Retries & resilience

Retry **only** on transient failures (`5xx`, `429`, connection/timeout) and **only** for requests whose repeat is safe (idempotent methods or idempotency-keyed `POST`). Use **exponential backoff + jitter** to avoid thundering herds, cap attempts, and wrap calls in **timeouts** and a **circuit breaker** (open after a failure threshold; half-open probes recovery).

```mermaid
sequenceDiagram
    participant C as Client
    participant B as Circuit Breaker
    participant S as Server
    C->>B: request (attempt 1)
    B->>S: forward
    S-->>B: 503 (transient)
    B-->>C: retryable failure
    Note over C: sleep = min(2^n, cap) + rand(0,1)
    C->>B: request (attempt 2)
    B->>S: forward
    S-->>B: 200 OK
    B-->>C: success
    Note over B: too many 5xx → breaker OPEN<br/>fail fast, no calls, then half-open probe
```

### 6.5 Webhooks

Server-to-client event push. Requirements: **signed** payloads (HMAC over body + timestamp), **retried** delivery with backoff on non-`2xx`, **at-least-once** semantics (so consumers must dedup by event id), and a **dead-letter** path after max attempts. Back the dispatcher with a durable queue ([[kafka]]) for replay. Consumers must respond `2xx` fast (ack) and process async.

### 6.6 Idempotency

**Safe** methods (`GET`, `HEAD`, `OPTIONS`) have no side effects. **Idempotent** methods (`GET`, `PUT`, `DELETE`, plus safe ones) can be repeated with the same effect (RFC 9110 §9.2.2). `POST` is neither — so to make `POST` retry-safe, the client sends an **`Idempotency-Key`**; the server records the key→result and replays the stored response on a repeat instead of re-executing.

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    participant K as Idempotency store
    C->>S: POST /charges  Idempotency-Key: abc123
    S->>K: lookup abc123
    K-->>S: miss
    S->>S: execute (create charge)
    S->>K: store abc123 → response
    S-->>C: 201 Created
    Note over C,S: network blip → client retries same key
    C->>S: POST /charges  Idempotency-Key: abc123
    S->>K: lookup abc123
    K-->>S: hit (stored response)
    S-->>C: 201 Created (replayed, no double charge)
```

### 6.7 Caching

`ETag` (content hash/version) + conditional `GET` via `If-None-Match` → `304 Not Modified` (no body, save bandwidth). `Cache-Control` (`max-age`, `no-store`, `private`) governs freshness. `ETag` also enables optimistic concurrency on writes via `If-Match` (reject on stale).

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| HATEOAS | Hypermedia as the Engine of Application State — links drive client transitions (RMM L3) |
| Cursor / keyset | Pagination anchored on last-seen sort key, not numeric offset |
| Token bucket | Rate-limit algorithm allowing bursts up to bucket capacity |
| Backoff + jitter | Exponentially growing retry delay + randomization to de-synchronize clients |
| Circuit breaker | Stops calls to a failing dependency; fails fast; probes for recovery |
| Idempotency key | Client-supplied token making a `POST` safely retryable |
| At-least-once | Delivery guarantee: message arrives ≥1 time → consumers must dedup |
| ETag | Response validator for conditional requests / optimistic concurrency |
| DLQ | Dead-letter queue for undeliverable events after max retries |

## 8. Dependencies

```mermaid
flowchart TD
    HTTP[[http-and-rest]] --> APIE[api-engineering]
    JSON[[json-and-yaml]] --> APIE
    APIE --> OAPI[[openapi-and-contracts]]
    APIE --> VER[[versioning-and-compatibility]]
    APIE --> STD[[api-standardization]]
    APIE --> GW[[api-gateways]]
    APIE --> WH_Q[[kafka / data-pipelines]]
```

Builds on HTTP semantics and JSON/YAML. Feeds contract description, versioning, the standardization layer, gateway enforcement, and event pipelines.

## 9. Design principles

- **Everything paginated, rate-limited, retryable** — no unbounded lists, no unprotected endpoints.
- **Make writes retry-safe** — idempotency keys on all non-idempotent mutations.
- **Fail fast, degrade gracefully** — timeouts + breakers everywhere; never hang on a dependency.
- **Communicate limits explicitly** — `429` + `Retry-After` + `X-RateLimit-*`, don't make clients guess.
- **Opaque tokens are a feature** — cursors/webhook ids opaque so their structure isn't a contract.
- **At-least-once + dedup** beats at-most-once for events you can't afford to lose.

## 10. Real-world examples

- **Stripe** — `Idempotency-Key` header on `POST`; stores result 24h; documented retry guidance with backoff.
- **GitHub** — `Link` header pagination + `X-RateLimit-Remaining`/`Reset`; `304` via `ETag` on most reads.
- **AWS SDKs** — `next_token` pagination; adaptive retry with backoff + jitter built into every client.
- **Slack Events API** — HMAC signature (`v0=` + timestamp) validated by subscribers; 3-retry delivery.

## 11. Best practices

- Cursor pagination for growing collections; cap `limit` (e.g. `maximum: 100`).
- Return `429` with `Retry-After`; publish `X-RateLimit-*` on every response.
- Retry transient-only, idempotent-only, with `min(2^n, cap) + jitter`; bound attempts.
- Wrap outbound calls in timeouts + circuit breakers.
- Sign webhooks (HMAC + timestamp), verify constant-time, reject stale timestamps (replay defense).
- Consumers dedup webhook events by id (at-least-once).
- Support `ETag` + `If-None-Match` on reads; `If-Match` for optimistic writes.

## 12. Security considerations

- **Rate limiting is a security control** — throttles credential-stuffing, scraping, DoS ([[owasp-and-api-security]]).
- **Webhook signature verification** — constant-time HMAC compare; reject old timestamps to stop replay; never trust unsigned callbacks.
- **Idempotency store** is a side channel — scope keys per authenticated principal so one tenant can't replay another's.
- **Opaque, signed cursors** — an unsigned cursor exposing raw offsets/ids invites enumeration (BOLA, [[owasp-and-api-security]]).
- **SSRF** — a webhook/callback URL is attacker-influenced; allow-list destinations.

## 13. Performance considerations

- **Offset pagination degrades** — `OFFSET 100000` scans and discards; keyset seeks via index.
- **Backoff + jitter** prevents retry storms that turn a blip into an outage.
- **`ETag`/`304`** saves body serialization + bandwidth on unchanged reads.
- **Webhook fan-out** — async dispatch off a queue; never block the request thread on delivery.
- **Circuit breakers** cut latency amplification when a dependency is down (fail fast vs pile up).

## 14. Common mistakes

- Retrying non-idempotent `POST` without a key → duplicate side effects (double charges, dup tickets).
- Retrying `4xx` (except `429`) → wasted calls; the request is wrong, not transient.
- Backoff **without jitter** → synchronized retry waves (thundering herd).
- Offset pagination on a table with concurrent inserts → skipped/duplicated rows.
- Webhook consumers that process synchronously and time out → sender marks failure, retries, duplicates.
- Non-constant-time signature compare → timing oracle.
- Unbounded `limit` → a single request pulls the whole table.

## 15. Practical implementations

**Token-bucket rate limiter (Python):**

```python
import time

class TokenBucket:
    def __init__(self, rate, capacity):   # rate: tokens/sec, capacity: burst
        self.rate, self.capacity = rate, capacity
        self.tokens = capacity
        self.ts = time.monotonic()

    def allow(self, cost=1) -> bool:
        now = time.monotonic()
        self.tokens = min(self.capacity, self.tokens + (now - self.ts) * self.rate)
        self.ts = now
        if self.tokens >= cost:
            self.tokens -= cost
            return True
        return False   # caller returns 429 + Retry-After
```

**Retry with exponential backoff + jitter (Python, adapted from feature-002):**

```python
import random, time
import httpx

RETRYABLE = {429, 500, 502, 503, 504}

def get_with_retry(url, max_attempts=5):
    for attempt in range(max_attempts):
        r = httpx.get(url, timeout=5.0)
        if r.status_code not in RETRYABLE:
            return r                                   # success or non-retryable 4xx
        sleep = min(2 ** attempt, 30) + random.uniform(0, 1)   # exp backoff + jitter
        time.sleep(sleep)
    raise RuntimeError("exhausted retries")            # only retried 5xx/429
```

**Webhook HMAC verification (Python):**

```python
import hashlib, hmac, time

def verify(secret: bytes, body: bytes, sig_header: str, ts: int, tol=300) -> bool:
    if abs(time.time() - ts) > tol:                    # reject stale → replay defense
        return False
    expected = hmac.new(secret, f"{ts}.".encode() + body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, sig_header)   # constant-time compare
```

**Cursor pagination response (JSON):**

```json
{
  "items": [{ "id": 41, "title": "…" }],
  "next_cursor": "eyJpZCI6NDEsInRzIjoiMjAyNi0wNy0xNSJ9"
}
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m1-foundations.md` **E5–E8**:

- **E7** — implement cursor pagination on the collection endpoint.
- **E8** — token-bucket rate limiter middleware returning `429` + `Retry-After`.

Micro-drills:

1. Convert an offset endpoint to keyset; prove stability under concurrent inserts.
2. Add an `Idempotency-Key` path to a `POST /charges` and replay a stored response.
3. Sign a webhook with HMAC+timestamp; write a verifier that rejects stale/forged requests.
4. Add `ETag` + `If-None-Match` and observe `304`.
5. Wrap an outbound call in a circuit breaker; trip it and watch fail-fast.

## 17. Revision notes

- RMM: L0 POX → L1 resources → L2 verbs+status (most APIs) → L3 HATEOAS. Stop at L2 on purpose.
- Pagination: cursor > offset at scale; opaque signed cursor.
- Rate limit: token(burst)/leaky(smooth)/fixed(edge spikes)/sliding; emit `429`+`Retry-After`+`X-RateLimit-*`.
- Retry: transient-only, idempotent-only, backoff+jitter, capped, breaker+timeout.
- `POST` retry-safe ⇒ `Idempotency-Key` → store key→result, replay on repeat.
- Safe = `GET/HEAD/OPTIONS`; idempotent adds `PUT/DELETE` (RFC 9110 §9.2).
- Webhooks: sign (HMAC+ts), retry, at-least-once → consumers dedup; DLQ.
- Cache: `ETag`+`If-None-Match`→`304`; `If-Match` for optimistic concurrency.

## 18. Interview questions

1. Which HTTP requests are safe to retry, and how do you make a `POST` retry-safe?
2. Why cursor over offset pagination at scale? What must the cursor encode?
3. Token bucket vs leaky bucket — behavior under a burst, and which do you pick?
4. Why does backoff need jitter? What breaks without it?
5. Design at-least-once webhook delivery — signing, retries, and what the consumer must do.
6. How do idempotency keys prevent double effects, and what's the tenancy risk in the key store?
7. When is a circuit breaker worth its complexity over plain timeouts + retries?
8. How does `ETag` serve both caching and optimistic concurrency?

## 19. References

- **RFC 9110 — HTTP Semantics** (§9 methods incl. safe/idempotent §9.2; §15 status codes incl. `304`, `429`) — <https://www.rfc-editor.org/rfc/rfc9110>
- **OpenAPI Specification 3.1** (describing these mechanics) — <https://spec.openapis.org/oas/v3.1.0>
- **JSON Schema** (payload/cursor validation) — <https://json-schema.org/specification>

## 20. Completion criteria

- [ ] Place a given API on the Richardson Maturity Model and justify where to stop.
- [ ] **C5:** implement cursor pagination on a collection endpoint (stable under writes).
- [ ] **C5:** implement a token-bucket rate limiter returning `429` + `Retry-After` + `X-RateLimit-*`.
- [ ] **C6:** implement retry with exponential backoff + jitter, transient-only.
- [ ] **C6:** make a `POST` retry-safe with an `Idempotency-Key` (store + replay).
- [ ] Sign and verify a webhook (HMAC + timestamp), with dedup on the consumer.
- [ ] Add `ETag`/`If-None-Match` conditional GET and observe `304`.
- [ ] Correctly classify HTTP methods as safe / idempotent per RFC 9110.
