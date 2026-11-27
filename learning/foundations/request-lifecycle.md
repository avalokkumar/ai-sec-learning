# Request Lifecycle

> **Domain:** foundations
> **Target level:** Advanced (`init.md` L277–L282; lifecycle depth per `learning_plan.md` L145)
> **Source specs:** feature-001 (Week 1) — `planning/ai-native-security-platform-engineer/features/feature-001-http-rest-foundations.md`
> **Prerequisites:** [[http-and-rest]], [[json-and-yaml]]
> **Feeds into:** [[networking-tcp-tls-dns]], [[api-gateways]], [[oauth2-and-oidc]], [[siem-integrations]], [[mcp-transports]]

---

## 1. Introduction

The request lifecycle is the full journey from a client's *intent* to a server's *response* and back: name resolution, transport setup, the HTTP exchange, any intermediaries, server-side processing, and the return trip. Understanding it end-to-end is what lets you reason about latency, failures, caching, and security at the right layer — and it includes the inverted case, **webhooks**, where the server calls the client.

## 2. Learning objectives

- Trace a request through **DNS → TCP → TLS → HTTP → intermediaries → server → response**.
- Attribute latency to each stage of that path.
- Explain how conditional requests and caching short-circuit the round trip (304).
- Design and consume a **webhook** (server→client callback) safely.
- Identify which stage owns a given failure or slow-down.

## 3. Why this topic exists

A "slow API" is rarely just application code — it is often DNS, a fresh TCP+TLS handshake, a proxy hop, or a cache miss. Engineers who only see the HTTP layer misdiagnose constantly. Making the whole lifecycle explicit turns vague "it's slow" into "TTFB is fine but `time_appconnect` is 300 ms — TLS resumption isn't working." It also grounds every downstream topic: gateways, ingestion, OTLP, and MCP transports are all variations on this path.

## 4. Industry adoption

Every HTTP client library, browser, CDN, and API gateway implements this pipeline. `curl -w`, browser devtools waterfalls, and distributed traces ([[opentelemetry]]) all decompose requests along exactly these stages. Vendor APIs (GitHub, Splunk) and MCP's Streamable HTTP transport ([[mcp-transports]]) are consumed through it.

## 5. Architecture overview

The request crosses several layers; intermediaries sit transparently between client and origin.

```mermaid
flowchart LR
    C[Client / Agent] --> R[DNS Resolver]
    C --> P[Reverse Proxy / API Gateway<br/>TLS term · rate limit · routing]
    P --> S[Origin Server]
    S --> DB[(Datastore)]
    P -. cache hit .-> C
    R -. name→IP .-> C
```

Prose: the client resolves a name to an IP, opens a transport connection to the nearest intermediary, and issues the HTTP request. The proxy/gateway may serve a cached response, enforce rate limits, terminate TLS, and route to an origin. The origin runs auth, business logic, and data access, then returns a response that the intermediary may cache for next time.

## 6. Core concepts — the end-to-end sequence

```mermaid
sequenceDiagram
    participant C as Client
    participant R as DNS Resolver
    participant P as Proxy/Gateway
    participant S as Server
    C->>R: resolve api.example.com
    R-->>C: 93.184.x.x (subject to TTL cache)
    C->>P: TCP handshake (SYN / SYN-ACK / ACK)
    C->>P: TLS handshake (ClientHello ... Finished)
    C->>P: HTTP request (GET /v1/incidents, Accept: application/json, Authorization: Bearer ...)
    P->>S: forward (adds X-Forwarded-For, routing, rate-limit check)
    S->>S: authn/authz, business logic, DB
    S-->>P: 200 OK + JSON body + ETag + Cache-Control
    P-->>C: response (next time: 304 via If-None-Match)
```

### 6.1 Stages and what each owns

| Stage | Owns | Detail |
| ----- | ---- | ------ |
| DNS | name → IP | cached at OS/resolver/TTL; see [[networking-tcp-tls-dns]] |
| TCP | reliable connection | 3-way handshake; reused via keep-alive |
| TLS | confidentiality/integrity/auth | handshake cost; resumption amortizes it ([[mtls]]) |
| HTTP request | intent | method + target + headers + body ([[http-and-rest]]) |
| Intermediaries | routing/cache/limits | proxy, gateway, CDN ([[api-gateways]]) |
| Server | logic | authn/authz, business rules, data |
| Response | result | status + headers + body; cache directives |

### 6.2 Latency budget

Total ≈ DNS + TCP + TLS + server time + transfer. The first three are **per-connection** costs — connection reuse (keep-alive / HTTP/2 multiplexing) amortizes them across many requests. Measure with `curl -w` (see §15).

### 6.3 Short-circuiting the round trip

A conditional GET (`If-None-Match: "<etag>"`) lets the server answer **304 Not Modified** with no body, saving bandwidth and server work — the caching payoff of the [[http-and-rest]] contract.

### 6.4 Webhooks — the inverted direction

A webhook is a server-initiated HTTP callback to a URL the client registered — push instead of poll, efficient for events (new incident, PR opened, alert fired).

```mermaid
sequenceDiagram
    participant Prov as Provider (e.g. GitHub)
    participant You as Your webhook endpoint
    Prov->>You: POST /webhooks/github (event JSON + X-Hub-Signature-256)
    You->>You: verify HMAC, enqueue job
    You-->>Prov: 202 Accepted (fast)
    You->>You: process asynchronously (idempotent)
```

Verify the signature (HMAC), respond `2xx` fast, then process **asynchronously** and **idempotently** — providers retry on non-2xx, so slow inline work causes duplicates.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| TTFB | Time to first byte — request sent → first response byte |
| Keep-alive | Reusing a TCP connection for multiple requests |
| TLS resumption | Skipping full handshake on reconnect |
| Conditional request | Gated on a validator; may yield 304 |
| Intermediary | Proxy/gateway/CDN between client and origin |
| Webhook | Server→client HTTP callback to a registered URL |
| HMAC signature | Keyed hash proving a webhook payload's authenticity |
| X-Forwarded-For | Header a proxy adds with the client's original IP |

## 8. Dependencies

```mermaid
flowchart LR
    NET[[networking-tcp-tls-dns]] --> RL[request-lifecycle]
    HTTP[[http-and-rest]] --> RL
    JSON[[json-and-yaml]] --> RL
    RL --> GW[[api-gateways]]
    RL --> OTEL[[opentelemetry]]
    RL --> SIEM[[siem-integrations]]
    RL --> MCP[[mcp-transports]]
```

Builds on transport (DNS/TCP/TLS) and HTTP semantics. Depended on by gateways, tracing, ingestion, and MCP transports.

## 9. Design principles

- Amortize connection setup — reuse connections; don't open a new one per call.
- Push cacheability to the edge (`Cache-Control`, `ETag`) so intermediaries answer for you.
- Set explicit timeouts at every hop (no infinite waits) — see [[distributed-systems]].
- For events, prefer webhooks (push) over polling; make handlers idempotent.
- Keep auth at the boundary and out of URLs (leaks into proxy/SIEM logs).

## 10. Real-world examples

- **GitHub webhooks:** `X-Hub-Signature-256` HMAC, retried delivery — the model behind your event ingestion ([[siem-integrations]]).
- **Splunk async search:** submit (`202 Accepted`) → poll job → fetch results — a lifecycle with a deferred response ([[siem-integrations]]).
- **CDN 304 revalidation:** conditional GET against an edge cache, origin untouched.

## 11. Best practices

- Measure the whole waterfall (`curl -w` or a trace), not just total time.
- Enable HTTP/2 for high-fan-out clients (agents, SIEM collectors).
- Webhooks: verify signature → `202` fast → async idempotent processing → log deliveries.
- Log request IDs / correlation IDs across hops for traceability ([[opentelemetry]]).

## 12. Security considerations

- **Never** put credentials in the URL — they land in proxy/access/SIEM logs.
- Enforce TLS on every hop; validate certs ([[mtls]]).
- Webhooks: always verify HMAC signatures — unsigned callbacks are trivially spoofed.
- Beware **SSRF** when the server fetches URLs on the client's behalf — validate egress ([[owasp-and-api-security]]).
- Rate-limit and size-limit at the gateway before work reaches the origin.

## 13. Performance considerations

- The first three stages (DNS/TCP/TLS) dominate cold-start latency — reuse and resumption are the biggest wins.
- Cache hits and 304s remove server + transfer cost entirely.
- Tail latency (p99) matters more than average under fan-out ([[distributed-systems]]).
- Compression trades CPU for bytes on the wire.

## 14. Common mistakes

- Diagnosing "slow API" at the HTTP layer when the cost is DNS/TLS.
- New TCP+TLS per request (no keep-alive) — needless handshake tax.
- Doing heavy work inline in a webhook handler → provider timeout → retries → duplicates.
- Not verifying webhook signatures.
- Ignoring `Cache-Control`/`ETag` and re-fetching unchanged data.

## 15. Practical implementations

**Decompose latency by stage (curl):**

```bash
curl -o /dev/null -s -w \
'dns:%{time_namelookup} conn:%{time_connect} tls:%{time_appconnect} ttfb:%{time_starttransfer} total:%{time_total}\n' \
  https://api.example.com/v1/incidents
```

**A safe webhook receiver (Python / FastAPI):**

```python
import hmac, hashlib
from fastapi import FastAPI, Request, HTTPException

app = FastAPI()
SECRET = b"shared-webhook-secret"

@app.post("/webhooks/github", status_code=202)
async def receive(request: Request):
    body = await request.body()
    sig = request.headers.get("X-Hub-Signature-256", "")
    expected = "sha256=" + hmac.new(SECRET, body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):        # verify HMAC
        raise HTTPException(status_code=401)
    enqueue(body)                                     # process async, idempotently
    return {"status": "accepted"}                     # 202 fast
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m1-foundations.md`.

- Run `curl -w` against a real vendor API; identify the biggest latency component.
- Produce a request-lifecycle trace document for GitHub or Splunk.
- Build the webhook receiver above; replay a delivery and confirm idempotency.
- **Micro-drill:** from memory, list the seven stages in order and what each owns.

## 17. Revision notes

- Lifecycle: DNS → TCP → TLS → HTTP req → intermediaries → server → response.
- First three stages are per-connection cost; reuse amortizes them.
- Conditional GET → 304 skips body and server work.
- Webhook = inverted direction: verify HMAC, 202 fast, async idempotent.
- Credentials never in URLs.

## 18. Interview questions

1. Walk a request from client intent to response; name the cost at each stage.
2. Your API's TTFB is fine but total latency spikes on first call — where do you look?
3. How does a conditional GET save work, and what enables it?
4. Design a webhook receiver: what must it do before returning, and why fast?
5. Why do slow webhook handlers cause duplicate events?
6. What is SSRF and where in the lifecycle does it arise?

## 19. References

- **RFC 9110** HTTP Semantics — <https://www.rfc-editor.org/rfc/rfc9110>
- **RFC 9112** HTTP/1.1 Message Syntax — <https://www.rfc-editor.org/rfc/rfc9112>
- **MDN HTTP** — <https://developer.mozilla.org/en-US/docs/Web/HTTP>
- **RFC 8446** TLS 1.3 — <https://www.rfc-editor.org/rfc/rfc8446>

## 20. Completion criteria

- [ ] Trace a request through all seven stages from memory.
- [ ] Use `curl -w` to attribute latency to a specific stage.
- [ ] Explain the 304 short-circuit and what triggers it.
- [ ] Implement a signature-verifying, fast-ack, idempotent webhook receiver.
- [ ] Name which stage owns a given failure symptom.
