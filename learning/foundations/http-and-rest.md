# HTTP & REST

> **Domain:** foundations
> **Target level:** Advanced (`init.md` L277–L282)
> **Source specs:** feature-001 (Week 1) — `planning/ai-native-security-platform-engineer/features/feature-001-http-rest-foundations.md`
> **Prerequisites:** basic programming, terminal
> **Feeds into:** [[request-lifecycle]], [[json-and-yaml]], [[api-engineering]], [[openapi-and-contracts]], [[oauth2-and-oidc]], [[mcp-fundamentals]]

---

## 1. Introduction

HTTP (HyperText Transfer Protocol) is a **stateless, text-based, request/response application protocol**. A client sends a *request* (method + target + headers + optional body); a server returns a *response* (status + headers + optional body). **REST** (Representational State Transfer) is an **architectural style** layered on HTTP that models a system as **resources** identified by URLs and manipulated with a small, uniform set of methods. Together they are the uniform interface every later abstraction in this role — gateways, SIEM ingest, OTLP/HTTP, MCP's HTTP transport — is built on.

## 2. Learning objectives

- Explain each HTTP method's semantics plus its **safety** and **idempotency** without notes.
- Classify any status code and choose the right one for a scenario.
- Design a REST resource model in **nouns**, with correct methods and codes.
- Apply the Fielding constraints and place an API on the Richardson Maturity Model.
- Use `ETag`/conditional requests for both caching and optimistic concurrency.
- Make writes safe to retry with idempotency keys.

## 3. Why this topic exists

Before HTTP/REST, integrations were bespoke: custom binary protocols, RPC dialects, tight coupling. REST won because it **reuses already-universal HTTP infrastructure** (caches, proxies, gateways, browsers) and imposes a **uniform interface** so any client can talk to any server with the same verbs. In this role you standardize hundreds of vendor APIs — a shared HTTP/REST vocabulary is the substrate that makes standardization possible ([[api-standardization]]).

## 4. Industry adoption

REST-over-HTTP/JSON is the default public API style across AWS, Azure, GCP, GitHub, Okta, ServiceNow, Splunk, Datadog, and PagerDuty. Even newer styles anchor to HTTP: gRPC uses HTTP/2, GraphQL is usually a single HTTP endpoint, and MCP offers a Streamable HTTP transport ([[mcp-transports]]). Whatever you integrate, you speak HTTP.

## 5. Architecture overview

REST layers a uniform interface over HTTP; HTTP rides transport ([[networking-tcp-tls-dns]]); intermediaries sit transparently between client and origin.

```mermaid
flowchart TD
    subgraph L7[Application semantics]
        REST[REST style<br/>resources · representations · HATEOAS]
        HTTP[HTTP protocol<br/>methods · status · headers]
        REST --> HTTP
    end
    subgraph MID[Intermediaries — layered system]
        PX[reverse proxy / API gateway / CDN cache]
    end
    subgraph T[Transport]
        TLS[TLS] --> TCP[TCP]
    end
    Client --> HTTP
    HTTP --> PX --> Server
    HTTP --> TLS
```

Prose: a client encodes intent as an HTTP request, transport carries the bytes, transparent intermediaries may cache/route/rate-limit, and the origin server returns a self-descriptive response. REST's constraints are what let those intermediaries work without understanding your application.

## 6. Core concepts

### 6.1 HTTP methods (verbs)

| Method | Semantics | Safe? | Idempotent? | Body? |
| ------ | --------- | ----- | ----------- | ----- |
| GET | Retrieve a representation | Yes | Yes | No (usually) |
| HEAD | GET without body | Yes | Yes | No |
| OPTIONS | Discover capabilities / CORS preflight | Yes | Yes | No |
| POST | Create / process; non-idempotent | No | No | Yes |
| PUT | Replace resource at URL | No | Yes | Yes |
| PATCH | Partial update | No | No* | Yes |
| DELETE | Remove resource | No | Yes | Maybe |

*PATCH can be made idempotent with the right payload semantics, but is not guaranteed (RFC 9110 §9).

- **Safe** = no intended state change (cacheable, prefetch-able).
- **Idempotent** = N identical requests have the same effect as 1 — the property that makes retries safe ([[distributed-systems]], [[api-engineering]]).

### 6.2 Status codes

| Class | Meaning | Key examples |
| ----- | ------- | ------------ |
| 1xx | Informational | 100 Continue, 101 Switching Protocols |
| 2xx | Success | 200 OK, 201 Created, 202 Accepted, 204 No Content |
| 3xx | Redirection | 301 Moved, 304 Not Modified, 307/308 (preserve method) |
| 4xx | Client error | 400, 401, 403, 404, 409 (conflict), 422 (validation), 429 (rate limit) |
| 5xx | Server error | 500, 502, 503, 504 |

Rule of thumb: **4xx = "you (client) made a mistake"**, **5xx = "I (server) failed."** Correct codes drive client retry logic and observability alerting ([[observability-platforms]]).

### 6.3 Headers

Grouped by role:

- **Representation:** `Content-Type`, `Content-Encoding`.
- **Negotiation:** `Accept`, `Accept-Encoding`, `Accept-Language`.
- **Caching:** `Cache-Control`, `ETag`, `If-None-Match`, `Last-Modified`.
- **Auth:** `Authorization`, `WWW-Authenticate` ([[oauth2-and-oidc]]).
- **Conditional:** `If-Match`, `If-Unmodified-Since`.
- **Control:** `Host`, `Connection`, `Transfer-Encoding`.

### 6.4 REST principles (Fielding constraints)

1. **Client–server** separation.
2. **Stateless** — each request self-contained (no server session dependency).
3. **Cacheable** — responses declare cacheability.
4. **Uniform interface** — resources, representations, self-descriptive messages, HATEOAS.
5. **Layered system** — proxies/gateways transparent.
6. **Code-on-demand** (optional).

**Richardson Maturity Model:** L0 (RPC-over-HTTP) → L1 (resources) → L2 (verbs + status codes) → L3 (hypermedia/HATEOAS). Most production APIs sit at L2.

### 6.5 Content negotiation & serialization

Client sends `Accept: application/json`; server picks a representation and echoes `Content-Type`. Serialization turns in-memory objects into bytes and back — see [[json-and-yaml]].

### 6.6 API contracts & idempotency

A **contract** is the agreed shape of requests/responses (paths, methods, schemas, codes, errors), later formalized as OpenAPI ([[openapi-and-contracts]]). **Idempotency keys** (`Idempotency-Key` header) let clients safely retry POSTs without double-creating.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Resource | A named concept addressable by URL (`/incidents/42`) |
| Representation | A serialized snapshot of resource state (JSON, etc.) |
| Safe method | No intended state change |
| Idempotent method | Repeating has the same effect as doing it once |
| ETag | Opaque validator for a representation version |
| Conditional request | Request gated on a validator (`If-None-Match`) |
| HATEOAS | Hypermedia links drive client state transitions (L3) |
| Content negotiation | Client/server agree on representation via `Accept`/`Content-Type` |
| Idempotency key | Client-supplied token to dedupe retried writes |

## 8. Dependencies

```mermaid
flowchart LR
    TCP[TCP transport] --> HTTP[HTTP]
    TLS[TLS] --> HTTP
    HTTP --> REST[REST]
    REST --> API[[api-engineering]]
    REST --> OAPI[[openapi-and-contracts]]
    REST --> MCP[[mcp-fundamentals]]
    HTTP --> GW[[api-gateways]]
    HTTP --> SIEM[[siem-integrations]]
```

Builds on: [[networking-tcp-tls-dns]] (transport). Depended on by: essentially every API, gateway, and integration in the platform.

## 9. Design principles

- Model **nouns** (`/incidents`, `/alerts`), not verbs (`/getIncident` ❌).
- Plural collection + item: `/incidents` and `/incidents/{id}`.
- Return correct status codes and a **consistent error envelope**.
- Version at the boundary (`/v1/…`) — see [[api-engineering]].
- Make writes **idempotent where possible**; document where not.

## 10. Real-world examples

- **GitHub REST API:** `/repos/{owner}/{repo}/issues`, ETags, pagination via `Link` header — mirrors the GitHub MCP server you'll build ([[mcp-implementations]]).
- **Splunk REST API:** `/services/search/jobs` — create-then-poll (202 Accepted → job status), the async pattern behind SIEM queries ([[siem-integrations]]).
- **Kubernetes API:** everything is a resource with `GET/POST/PATCH/DELETE` and `resourceVersion` for optimistic concurrency ([[kubernetes]]).

## 11. Best practices

- `Content-Type` + `Accept` always explicit; default to `application/json; charset=utf-8`.
- Consistent error object: `{ "error": { "code", "message", "details" } }`.
- `201 + Location` for creation, `204` for empty success, `409` for conflicts, `422` for validation.
- Support conditional requests (`ETag`) for caching and optimistic concurrency.
- Pagination + filtering from day one (detailed in [[api-engineering]]).

## 12. Security considerations

- Always HTTPS/TLS ([[mtls]]); **never put credentials in URLs** — they leak into logs and SIEM.
- Validate and size-limit bodies; reject unexpected `Content-Type`.
- `4xx`/`5xx` bodies must not leak internals (no stack traces in prod).
- CORS via `OPTIONS` preflight for browser clients.
- Idempotency keys prevent duplicate side effects on retry.
- Deep dive: OWASP API Security Top 10 ([[owasp-and-api-security]]).

## 13. Performance considerations

- Reuse connections (HTTP/1.1 keep-alive, HTTP/2 multiplexing) — avoid per-request TCP+TLS cost.
- Caching (`Cache-Control`, `ETag`) cuts origin load dramatically.
- Compression (`Accept-Encoding: gzip, br`).
- Pagination bounds response size.
- Prefer HTTP/2 for many small calls (SIEM/agent fan-out).

## 14. Common mistakes

- Verbs in URLs (`/createIncident`) — collapses to RPC (Richardson L0).
- Returning `200` for creation and never revealing the new ID → use `201 + Location`.
- Making `GET` cause side effects — breaks caches and prefetch.
- Using `500` for client errors (misleads retry/alert logic).
- Non-idempotent POST with no dedup → duplicate incidents on retry.

## 15. Practical implementations

**Minimal REST endpoint (Python / FastAPI):**

```python
from fastapi import FastAPI, HTTPException, Response, status
from pydantic import BaseModel

app = FastAPI()
INCIDENTS: dict[int, "Incident"] = {}

class Incident(BaseModel):
    id: int
    title: str
    severity: str  # low|medium|high|critical

@app.get("/v1/incidents/{iid}")
def get_incident(iid: int):
    inc = INCIDENTS.get(iid)
    if inc is None:
        raise HTTPException(status_code=404, detail="incident not found")  # 4xx
    return inc

@app.post("/v1/incidents", status_code=status.HTTP_201_CREATED)
def create_incident(inc: Incident, response: Response):
    if inc.id in INCIDENTS:
        raise HTTPException(status_code=409, detail="already exists")      # conflict
    INCIDENTS[inc.id] = inc
    response.headers["Location"] = f"/v1/incidents/{inc.id}"               # 201 + Location
    return inc
```

**Same shape in Java / Spring:**

```java
@RestController
@RequestMapping("/v1/incidents")
class IncidentController {
    private final Map<Long, Incident> store = new ConcurrentHashMap<>();

    @GetMapping("/{id}")
    ResponseEntity<Incident> get(@PathVariable long id) {
        Incident i = store.get(id);
        return (i == null) ? ResponseEntity.notFound().build()   // 404
                           : ResponseEntity.ok(i);               // 200
    }

    @PostMapping
    ResponseEntity<Incident> create(@RequestBody Incident i) {
        if (store.putIfAbsent(i.id(), i) != null)
            return ResponseEntity.status(HttpStatus.CONFLICT).build();          // 409
        return ResponseEntity.created(URI.create("/v1/incidents/" + i.id())).body(i); // 201
    }
}
```

**Consume it (curl — negotiation + conditional GET):**

```bash
curl -s https://api.example.com/v1/incidents/42 \
  -H "Accept: application/json" \
  -H 'If-None-Match: "abc123"' -i   # -> 304 if unchanged, 200 + body otherwise
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m1-foundations.md` (E1–E4).

- Extend the sample with `PUT` (idempotent replace) and `DELETE` returning correct codes.
- Add `ETag` generation + `If-None-Match` handling (return 304).
- Add an `Idempotency-Key` header to POST so repeats don't double-create.
- Write a client that negotiates content and retries only `5xx`/`429`, never `4xx`.
- **Micro-drill:** from memory, write the method table with safe/idempotent columns.

## 17. Revision notes

- Methods table + safe/idempotent (memorize).
- Status-code classes; 4xx=client, 5xx=server; know 201/204/304/409/422/429.
- REST = resources + uniform interface + stateless + cacheable + layered.
- Richardson: most APIs live at L2 (verbs + codes).
- `ETag` + `If-None-Match` = caching **and** optimistic concurrency.
- Idempotency + retries is the trio (with ETags) that makes distributed clients safe.

## 18. Interview questions

1. Difference between **safe** and **idempotent**? Give a method idempotent but not safe. *(PUT/DELETE.)*
2. When do you return **201 vs 200 vs 202 vs 204**?
3. PUT vs PATCH — semantics and idempotency implications for retries.
4. How does `ETag` + `If-None-Match` enable both caching and optimistic concurrency?
5. Why is REST statelessness valuable in a horizontally-scaled platform? What's the cost?
6. A client retries a POST after a timeout and creates two incidents — how do you prevent it? *(Idempotency-Key.)*
7. Why does HTTP/2 multiplexing matter for an agent making 50 tool calls?
8. Where should the API version live, and why not in a header only?

## 19. References

- **RFC 9110** HTTP Semantics — <https://www.rfc-editor.org/rfc/rfc9110>
- **RFC 9112** HTTP/1.1 Message Syntax — <https://www.rfc-editor.org/rfc/rfc9112>
- **RFC 7231** HTTP/1.1 Semantics (historical, superseded by 9110) — <https://www.rfc-editor.org/rfc/rfc7231>
- **MDN HTTP** (methods/status/headers reference) — <https://developer.mozilla.org/en-US/docs/Web/HTTP>
- **Fielding REST dissertation, Ch. 5** — <https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm>

## 20. Completion criteria

- [ ] Recite the method table (semantics + safe + idempotent) from memory.
- [ ] Classify any status code and justify a choice for a given scenario.
- [ ] Design a 3-resource model in nouns with correct methods/codes.
- [ ] Implement `ETag`/conditional GET and an idempotency key on POST.
- [ ] Explain the six Fielding constraints and place an API on the Richardson model.
- [ ] Read RFC 9110 §9 (methods) and §15 (status codes) at least once.
