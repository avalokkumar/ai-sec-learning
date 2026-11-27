# HTTP & REST

> **Domain:** foundations
> **Target level:** Advanced (`init.md` L277–L282)
> **Source specs:** feature-001 (Week 1) — `planning/ai-native-security-platform-engineer/features/feature-001-http-rest-foundations.md`
> **Prerequisites:** basic programming, terminal
> **Feeds into:** [[request-lifecycle]], [[json-and-yaml]], [[api-engineering]], [[openapi-and-contracts]], [[oauth2-and-oidc]], [[mcp-fundamentals]]

---

## 1. Survey

> **Survey:** HTTP (HyperText Transfer Protocol) is a **stateless, request/response application protocol**. A client sends a *request* (method + target + headers + optional body); a server returns a *response* (status + headers + optional body). **REST** (Representational State Transfer) is an **architectural style** layered on HTTP that models a system as **resources** identified by URLs and manipulated with a small, uniform set of methods. Together they are the uniform interface every later abstraction in this role — gateways, SIEM ingest, OTLP/HTTP, MCP's HTTP transport — is built on.

This is an Advanced topic. By the end you should be able to recite method semantics from memory, pick the right status code under pressure, design a resource model, and make a client that retries without double-writing.

**Why it exists.** Before HTTP/REST, integrations were bespoke: custom binary protocols, RPC dialects, tight coupling. REST won because it **reuses already-universal HTTP infrastructure** (caches, proxies, gateways, browsers) and imposes a **uniform interface** so any client can talk to any server with the same verbs. In this role you standardize hundreds of vendor APIs — a shared HTTP/REST vocabulary is the substrate that makes standardization possible ([[api-standardization]]).

**Industry adoption.** REST-over-HTTP/JSON is the default public API style across AWS, Azure, GCP, GitHub, Okta, ServiceNow, Splunk, Datadog, and PagerDuty. Even newer styles anchor to HTTP: gRPC uses HTTP/2, GraphQL is usually a single HTTP endpoint, and MCP offers a Streamable HTTP transport ([[mcp-transports]]). Whatever you integrate, you speak HTTP.

### The big picture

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

A client encodes intent as an HTTP request, transport carries the bytes, transparent intermediaries may cache, route or rate-limit, and the origin server returns a self-descriptive response. REST's constraints are what let those intermediaries work without understanding your application: a CDN can cache a `GET` because it knows what `GET` means, not because it knows what an incident is.

### Learning objectives

- Explain each HTTP method's semantics plus its **safety** and **idempotency** without notes.
- Classify any status code and choose the right one for a scenario.
- Design a REST resource model in **nouns**, with correct methods and codes.
- Apply the Fielding constraints and place an API on the Richardson Maturity Model.
- Use `ETag`/conditional requests for both caching and optimistic concurrency.
- Make writes safe to retry with idempotency keys.

### Questions this lesson answers

1. What is an HTTP message, and what does each part carry?
2. What does each method mean, and which are safe or idempotent?
3. Which status code should you return, and which should a client retry?
4. What makes an API RESTful, and how do you design resources?
5. How do content negotiation, caching and conditional requests work?
6. How do you make writes safe to retry, and what goes in the API contract?

## 2. What is an HTTP message, and what does each part carry?

Every HTTP exchange is one **request** and one **response**. Strip away the libraries and this is what crosses the wire in HTTP/1.1:

```http
POST /v1/incidents HTTP/1.1
Host: api.example.com
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json; charset=utf-8
Accept: application/json
Idempotency-Key: 6f1c2a9e-8d1b-4b7e-9a0e-3c5d2f7b1a44
Content-Length: 61

{"title": "Suspicious login", "severity": "high", "tags": []}
```

```http
HTTP/1.1 201 Created
Location: /v1/incidents/42
Content-Type: application/json
ETag: "a7c3"

{"id": 42, "title": "Suspicious login", "severity": "high", "tags": []}
```

| Part | Request | Response |
| ---- | ------- | -------- |
| Start line | **method** + **target** + version (`POST /v1/incidents HTTP/1.1`) | version + **status code** + reason (`HTTP/1.1 201 Created`) |
| Headers | metadata about the request, the client and the body | metadata about the result, the body and caching |
| Blank line | ends the headers | ends the headers |
| Body (content) | optional payload, typically JSON ([[json-and-yaml]]) | optional representation of the result |

### Stateless

**Stateless** means each request carries everything the server needs to understand it: identity (`Authorization`), format (`Content-Type`), intent (method + URL). The server does not rely on "what this client said last time". The server can still *store data* (incidents live in a database); what it must not do is keep per-client conversational state that a later request depends on.

### Headers, grouped by role

| Role | Headers |
| ---- | ------- |
| Representation | `Content-Type`, `Content-Encoding`, `Content-Length` |
| Negotiation | `Accept`, `Accept-Encoding`, `Accept-Language` |
| Caching | `Cache-Control`, `ETag`, `If-None-Match`, `Last-Modified`, `Vary` |
| Auth | `Authorization`, `WWW-Authenticate` ([[oauth2-and-oidc]]) |
| Conditional | `If-Match`, `If-Unmodified-Since` |
| Control | `Host`, `Connection`, `Transfer-Encoding` |

Header **names are case-insensitive** (`content-type` = `Content-Type`; HTTP/2 and HTTP/3 send them lowercase). `Host` is mandatory in HTTP/1.1 because one IP usually serves many hostnames.

### Semantics vs wire format

RFC 9110 defines HTTP **semantics** (what methods, status codes and headers mean). The wire format is separate:

| Version | Wire | What changes for you |
| ------- | ---- | -------------------- |
| HTTP/1.1 (RFC 9112) | text, one request at a time per connection | keep-alive reuses the connection; parallelism needs several connections |
| HTTP/2 (RFC 9113) | binary frames, many concurrent **streams** on one TCP connection, header compression | multiplexing removes per-request connection cost and HTTP-level head-of-line blocking |
| HTTP/3 (RFC 9114) | same idea over QUIC (UDP) | avoids TCP head-of-line blocking on lossy networks, faster setup |

Methods, status codes and headers mean the same thing in all three. Upgrading to HTTP/2 does not change your API design; it changes how efficiently the same calls travel.

```animation
title: One REST call through a layered system
nodes:
  - { id: client, label: "Client or agent", x: 6, y: 50 }
  - { id: gw, label: "API gateway or CDN", x: 36, y: 50 }
  - { id: api, label: "Origin API", x: 66, y: 20 }
  - { id: db, label: "Datastore", x: 94, y: 20 }
steps:
  - { from: client, to: gw, label: "GET /v1/incidents/42", narration: "The client sends a self-contained request - method, URL, Accept and Authorization headers. Nothing depends on an earlier request." }
  - { from: gw, to: api, label: "Forward after checks", narration: "The gateway checks the token and rate limit, adds X-Forwarded-For, and routes by path. It understands HTTP, not incidents." }
  - { from: api, to: db, label: "Load incident 42", narration: "The origin runs authorization and business logic, then reads the resource state." }
  - { from: db, to: api, label: "Row", narration: "The datastore returns the current state of the resource." }
  - { from: api, to: gw, label: "200 + ETag + Cache-Control", narration: "The origin serialises a representation and labels it: format, version validator (ETag) and cacheability." }
  - { from: gw, to: client, label: "Response, maybe cached", narration: "Because the response is self-descriptive, the intermediary can cache it and answer the next identical GET without touching the origin." }
```

> **Analogy:** An HTTP request is a fully addressed, stamped letter with a cover sheet. The post office (intermediaries) can sort, forward and even answer from a copy it already has, because the cover sheet says what kind of letter it is. Nobody has to remember your previous letter.

> **Explain it simply:** A request says "do this (method) to that thing (URL), here's who I am and what format I speak (headers), and here's the data (body)". The response says "here's how it went (status), some notes (headers), and the result (body)". Every request stands on its own.

> **Watch out:** "Stateless" does not mean "no database". It means no hidden per-client session that the next request depends on. Sticky sessions held in one server's memory break this and break horizontal scaling.

```quiz
- q: What does "HTTP is stateless" mean?
  options:
    - "Each request carries everything the server needs to understand it"
    - "The server may not store any data"
    - "The connection is closed after every request"
    - "Cookies and tokens are forbidden"
  answer: 0
  difficulty: easy
  explain: Statelessness is about self-contained requests. Servers still persist data, connections are reused with keep-alive, and tokens are exactly how a request carries identity.
- q: HTTP header names are case-sensitive, so `content-type` and `Content-Type` are different headers.
  answer: false
  difficulty: easy
  explain: Header names are case-insensitive. HTTP/2 and HTTP/3 even require lowercase names on the wire. Code that does exact-case lookups on a raw header map is a common bug.
- q: Your team moves an API from HTTP/1.1 to HTTP/2. What changes?
  options:
    - "How requests are framed and multiplexed on the connection"
    - "The meaning of methods and status codes"
    - "The URL scheme becomes http2://"
    - "REST constraints no longer apply"
  answer: 0
  difficulty: medium
  explain: RFC 9110 semantics are version-independent. HTTP/2 changes the wire (binary frames, streams, header compression), not what GET or 404 mean. The scheme stays https.
```

## 3. What does each method mean, and which are safe or idempotent?

| Method | Semantics | Safe? | Idempotent? | Body? |
| ------ | --------- | ----- | ----------- | ----- |
| GET | Retrieve a representation | Yes | Yes | No (usually) |
| HEAD | GET without body | Yes | Yes | No |
| OPTIONS | Discover capabilities / CORS preflight | Yes | Yes | No |
| POST | Create / process; non-idempotent | No | No | Yes |
| PUT | Replace resource at URL | No | Yes | Yes |
| PATCH | Partial update | No | No* | Yes |
| DELETE | Remove resource | No | Yes | Maybe |

*PATCH can be made idempotent with the right payload semantics, but is not guaranteed (RFC 9110 §9; PATCH itself is RFC 5789).

- **Safe** = no intended state change (cacheable, prefetch-able). Crawlers, link previewers and caches assume they can call safe methods freely.
- **Idempotent** = N identical requests have the same effect on server state as 1 — the property that makes retries safe ([[distributed-systems]], [[api-engineering]]).

Every safe method is idempotent; not every idempotent method is safe. `PUT` and `DELETE` change state, but repeating them doesn't change it *further*.

### Worked examples

- `PUT /v1/incidents/42` with the full incident body, sent 3 times → incident 42 ends in the same state. Idempotent.
- `DELETE /v1/incidents/42` twice → first returns `204`, second returns `404`. The **response** differs, but the **state** (incident gone) is the same. Still idempotent: idempotency is about effect, not response.
- `POST /v1/incidents` twice → two incidents. Not idempotent, which is why it needs an idempotency key (section 7).
- `PATCH /v1/incidents/42` with `{"severity": "critical"}` (JSON Merge Patch, RFC 7396) → idempotent in practice: setting a field to a value twice is the same as once.
- `PATCH` with a JSON Patch (RFC 6902) `{"op": "add", "path": "/tags/-", "value": "vip"}` → appends to the list each time. Not idempotent.

### PUT vs PATCH

| | PUT | PATCH |
| - | --- | ----- |
| Body | the **complete** new representation | a **description of changes** |
| Missing fields | are removed / reset | are left alone |
| Idempotent | always | only if the patch format is absolute (set) rather than relative (append, increment) |
| Retry after timeout | safe | safe only for absolute patches |

### When an action doesn't fit CRUD

"Escalate incident 42" is not a field update. Model it as creating a sub-resource: `POST /v1/incidents/42/escalations`. You keep nouns, get an audit record, and can make it idempotent with a key.

> **Analogy:** `PUT` is "set the thermostat to 21°C" — press it ten times, still 21. `POST` is "add one degree" — press it ten times and you're sweating. `GET` is reading the display.

> **Explain it simply:** Safe means "only looks". Idempotent means "doing it again doesn't do more". GET only looks. PUT and DELETE change things, but repeating them is harmless. POST might do the thing again every time.

> **Watch out:** A `GET` with side effects (`GET /v1/alerts/7/ack`) will be triggered by prefetchers, link scanners in chat tools, and cache revalidation. Security tools that "preview" URLs have acknowledged real alerts this way.

```quiz
- q: Which method is idempotent but not safe?
  options: [PUT, GET, POST, HEAD]
  answer: 0
  difficulty: easy
  explain: PUT changes state, so it isn't safe, but repeating the same replacement has no further effect. GET and HEAD are both safe and idempotent; POST is neither.
- q: Which methods are safe? (Select all that apply)
  options: [GET, HEAD, OPTIONS, DELETE]
  answer: [0, 1, 2]
  difficulty: easy
  explain: GET, HEAD and OPTIONS have no intended state change. DELETE is idempotent but clearly changes state, so it is not safe.
- q: A client sends DELETE /v1/incidents/42 twice. The first returns 204 and the second 404. This shows DELETE was not idempotent here.
  answer: false
  difficulty: medium
  explain: Idempotency is defined by the effect on server state, not by identical responses. After one or two calls the incident is gone, so the method behaved idempotently.
- q: Why is PATCH not guaranteed to be idempotent?
  options:
    - "A patch can describe a relative change such as append to a list or increment a counter"
    - "PATCH requests have no body"
    - "Servers must create a new resource for every PATCH"
    - "PATCH is a safe method so idempotency does not apply"
  answer: 0
  difficulty: medium
  explain: A JSON Patch 'add to end of array' applied twice adds two items. Absolute patches (set field to value) are idempotent, but the method doesn't promise it.
```

## 4. Which status code should you return, and which should a client retry?

| Class | Meaning | Key examples |
| ----- | ------- | ------------ |
| 1xx | Informational | 100 Continue, 101 Switching Protocols |
| 2xx | Success | 200 OK, 201 Created, 202 Accepted, 204 No Content |
| 3xx | Redirection | 301 Moved, 304 Not Modified, 307/308 (preserve method) |
| 4xx | Client error | 400, 401, 403, 404, 409 (conflict), 422 (validation), 429 (rate limit) |
| 5xx | Server error | 500, 502, 503, 504 |

Rule of thumb: **4xx = "you (client) made a mistake"**, **5xx = "I (server) failed."** Correct codes drive client retry logic and observability alerting ([[observability-platforms]]).

### Picking the code

| Situation | Code | Notes |
| --------- | ---- | ----- |
| Read succeeded | 200 OK | body is the representation |
| Create succeeded | 201 Created | add `Location: /v1/incidents/42` so the client knows the new id |
| Work accepted, will finish later | 202 Accepted | return a status URL to poll (async jobs, long searches) |
| Success, nothing to return | 204 No Content | typical for DELETE or a PUT that returns no body |
| Cached copy still valid | 304 Not Modified | answer to a conditional GET, no body |
| Moved, keep the method | 307 (temporary) / 308 (permanent) | 301/302 historically let clients turn POST into GET |
| Malformed request (bad JSON, wrong types) | 400 Bad Request | |
| No or invalid credentials | 401 Unauthorized | really means "unauthenticated"; send `WWW-Authenticate` |
| Authenticated but not allowed | 403 Forbidden | |
| Doesn't exist (or you may not know it exists) | 404 Not Found | often used instead of 403 to avoid confirming existence |
| Wrong `Accept` / wrong `Content-Type` | 406 Not Acceptable / 415 Unsupported Media Type | |
| State conflict (duplicate, stale version, invalid transition) | 409 Conflict | |
| `If-Match` precondition failed | 412 Precondition Failed | the optimistic-concurrency signal (section 6) |
| Well-formed but semantically invalid (`severity: "urgent"`) | 422 Unprocessable Content | |
| Rate limited | 429 Too Many Requests (RFC 6585) | include `Retry-After` |
| Bug / unhandled error | 500 Internal Server Error | |
| Upstream returned garbage / is down / timed out | 502 / 503 / 504 | 503 may carry `Retry-After` |

### Which codes should a client retry?

| Response | Retry? | Why |
| -------- | ------ | --- |
| 429, 503 | Yes, after `Retry-After` or with backoff | the server is telling you "later" |
| 502, 504, connection reset, timeout | Yes, with exponential backoff + jitter | transient, but only for idempotent requests or requests with an idempotency key |
| 500 | Cautiously, same rule as above | could be a deterministic bug; cap attempts |
| 400, 401, 403, 404, 409, 412, 422 | No (fix the request, re-auth, or re-read first) | retrying an invalid request gets the same answer and adds load |

> **Analogy:** 4xx is the waiter saying "that's not on the menu"; asking again won't help. 5xx is "the kitchen is on fire"; try again in a minute. 429 is "you've ordered too much, wait ten minutes".

> **Explain it simply:** 2xx worked, 3xx look elsewhere, 4xx your fault, 5xx our fault. Retry "our fault" and "slow down" answers after waiting; fix "your fault" answers instead of retrying them.

> **Watch out:** Returning `200 OK` with `{"error": "..."}` in the body hides failures from every proxy, dashboard and retry library that reads status codes. Error rates look like 0% while users fail.

```quiz
- q: A POST successfully creates an incident with id 42. What is the best response?
  options:
    - "201 Created with Location /v1/incidents/42"
    - "200 OK with an empty body"
    - "202 Accepted"
    - "204 No Content"
  answer: 0
  difficulty: easy
  explain: 201 plus Location tells the client the resource now exists and where. 202 means not done yet; 200 or 204 with no id leave the client guessing.
- q: A caller presents a valid token but lacks permission to read the resource. Which code fits?
  options: [401 Unauthorized, 403 Forbidden, 400 Bad Request, 500 Internal Server Error]
  answer: 1
  difficulty: easy
  explain: 403 means authenticated but not allowed. 401 means the server doesn't know who you are (missing or invalid credentials), despite its misleading name.
- q: Which responses should a client generally retry with backoff? (Select all that apply)
  options: [429 Too Many Requests, 503 Service Unavailable, 504 Gateway Timeout, 400 Bad Request, 422 Unprocessable Content]
  answer: [0, 1, 2]
  difficulty: medium
  explain: 429, 503 and 504 are transient and usually resolve after waiting. 400 and 422 say the request itself is wrong, so a retry returns the same error and only adds load.
```

## 5. What makes an API RESTful, and how do you design resources?

### The Fielding constraints

1. **Client–server** separation — UI and storage evolve independently.
2. **Stateless** — each request self-contained (no server session dependency).
3. **Cacheable** — responses declare cacheability.
4. **Uniform interface** — resources, representations, self-descriptive messages, HATEOAS.
5. **Layered system** — proxies/gateways transparent; a client can't tell if it talks to the origin or an intermediary.
6. **Code-on-demand** (optional) — server may send executable code (e.g. JavaScript).

The payoff of statelessness in a horizontally scaled platform: **any instance can serve any request**, so you add or remove instances behind a load balancer freely and a crashed instance loses no session. The cost: every request repeats context (token, filters), and each request must be authenticated and authorised again, which costs bytes and CPU. Caching and connection reuse claw much of that back.

### Richardson Maturity Model

L0 (RPC-over-HTTP) → L1 (resources) → L2 (verbs + status codes) → L3 (hypermedia/HATEOAS). Most production APIs sit at L2.

```mermaid
flowchart LR
    L0["L0 - one endpoint, POST /api with an action field"] --> L1["L1 - resources, /incidents/42"]
    L1 --> L2["L2 - HTTP verbs + status codes"]
    L2 --> L3["L3 - hypermedia links drive next actions"]
```

**HATEOAS** (Hypermedia As The Engine Of Application State): responses include links to the valid next actions, so the client follows links instead of building URLs. Pagination `Link` headers (RFC 8288) are the piece of L3 nearly everyone uses:

```http
Link: <https://api.example.com/v1/incidents?page=3>; rel="next", <https://api.example.com/v1/incidents?page=9>; rel="last"
```

### Designing resources

| Do | Don't |
| -- | ----- |
| `GET /v1/incidents` (collection) | `GET /v1/getIncidents` |
| `GET /v1/incidents/42` (item) | `GET /v1/incident?id=42&action=read` |
| `POST /v1/incidents` (create) | `POST /v1/createIncident` |
| `POST /v1/incidents/42/escalations` (action as sub-resource) | `POST /v1/incidents/42/escalate` used as a verb with no record |
| `GET /v1/incidents?severity=high&status=open` (filter with query) | a new endpoint per filter |
| one level of nesting `/incidents/42/comments` | `/tenants/1/sites/2/hosts/3/alerts/4/comments/5` |

> **Analogy:** REST is a filing cabinet with a fixed set of hand movements: open a drawer (GET), add a folder (POST), replace a folder (PUT), shred one (DELETE). Every cabinet in the building works the same way, so anyone can use any cabinet. RPC is a different custom machine at every desk.

> **Explain it simply:** Name the things (nouns), not the actions. Use the standard HTTP verbs to act on them, report results with standard status codes, and keep each request self-contained. That's what lets generic tools — caches, gateways, SDK generators — work with your API.

> **In practice:** When standardizing vendor APIs ([[api-standardization]]), the first triage is the Richardson level. An L0 vendor (everything is `POST /api` with an `action` field) needs a translation layer before gateways, caches and retry policies can treat it like the others.

```quiz
- q: At which Richardson Maturity level do most production APIs sit?
  options: [Level 0, Level 1, Level 2, Level 3]
  answer: 2
  difficulty: easy
  explain: Level 2 uses resources plus proper verbs and status codes. Full hypermedia (L3) is rare outside pagination links.
- q: Which design follows REST resource naming?
  options:
    - "POST /v1/incidents"
    - "POST /v1/createIncident"
    - "GET /v1/getIncident?id=42"
    - "POST /v1/incidents/42/delete"
  answer: 0
  difficulty: easy
  explain: The URL names the collection and the method carries the verb. The others put verbs in the path, which collapses toward RPC (Richardson L0).
- q: What does the statelessness constraint buy a horizontally scaled platform?
  options:
    - "Any instance can serve any request, so instances can be added or removed freely"
    - "Smaller requests"
    - "No need for authentication"
    - "Every response becomes cacheable automatically"
  answer: 0
  difficulty: medium
  explain: With no server-held session, a load balancer can send each request anywhere. Requests actually get bigger (they repeat context) and still need auth; cacheability is a separate constraint.
```

## 6. How do content negotiation, caching and conditional requests work?

### Content negotiation

Client sends `Accept: application/json`; server picks a representation and echoes `Content-Type`. Serialization turns in-memory objects into bytes and back — see [[json-and-yaml]].

- `Accept` = what the client wants **back**. `Content-Type` = what **this body** is (on requests and responses).
- If the server can't produce anything acceptable → `406 Not Acceptable`. If it can't read the request body's type → `415 Unsupported Media Type`.
- If a response varies by a request header (`Accept`, `Accept-Encoding`), send `Vary: Accept` so caches store one copy per variant.

### Caching headers

| Directive | Meaning |
| --------- | ------- |
| `Cache-Control: max-age=60` | fresh for 60 s; caches may serve it without asking |
| `public` / `private` | shared caches (CDN) may store it / only the end client may |
| `no-cache` | may store, but **must revalidate** with the origin before each use |
| `no-store` | must not be stored at all (sensitive data) |
| `ETag: "a7c3"` | opaque version validator for this representation |
| `Last-Modified` | timestamp validator (coarser than ETag) |

Responses to requests carrying `Authorization` are not stored by shared caches unless the response explicitly allows it (`public`, `s-maxage`) — RFC 9111.

### ETag does two jobs

1. **Caching (read path).** Client sends `If-None-Match: "a7c3"`. If unchanged, the server answers `304 Not Modified` with no body: no serialization, no transfer.
2. **Optimistic concurrency (write path).** Client sends `PUT` with `If-Match: "a7c3"`. If someone else changed the resource since, the ETag no longer matches and the server answers `412 Precondition Failed` instead of silently overwriting. This prevents the **lost update**.

```mermaid
sequenceDiagram
    participant A as Analyst A
    participant B as Analyst B
    participant S as API
    A->>S: GET /v1/incidents/42
    S-->>A: 200 + ETag "v1"
    B->>S: GET /v1/incidents/42
    S-->>B: 200 + ETag "v1"
    A->>S: PUT /v1/incidents/42 + If-Match "v1"
    S-->>A: 200 + ETag "v2"
    B->>S: PUT /v1/incidents/42 + If-Match "v1"
    S-->>B: 412 Precondition Failed
    Note over B,S: B re-reads v2, merges, retries with If-Match "v2"
```

ETags come in **strong** (`"a7c3"`, byte-identical) and **weak** (`W/"a7c3"`, semantically equivalent) forms. `If-Match` requires strong comparison; `If-None-Match` uses weak comparison. A server can demand conditional writes with `428 Precondition Required` (RFC 6585).

> **Analogy:** An ETag is the revision number on a shared document. "Send it only if it changed" is caching. "Save my edit only if it's still revision 7" is optimistic concurrency.

> **Explain it simply:** The server stamps each version with a tag. Show the tag back on a read and the server can say "nothing new" (304). Show it on a write and the server can say "someone changed it first, re-read" (412).

> **Watch out:** `no-cache` does not mean "don't cache". It means "store but revalidate every time". Use `no-store` for responses that must never sit in a cache, such as tokens or PII.

```quiz
- q: A client sends If-None-Match with the current ETag of a resource. What should the server return?
  options: [200 OK with the body, 304 Not Modified with no body, 412 Precondition Failed, 409 Conflict]
  answer: 1
  difficulty: easy
  explain: A matching If-None-Match means the client's copy is current, so 304 with no body. 412 is for a failed If-Match on a write.
- q: Analyst B sends PUT with If-Match carrying an ETag that is no longer current because Analyst A already saved. What should the server return?
  options: [409 Conflict, 304 Not Modified, 412 Precondition Failed, 428 Precondition Required]
  answer: 2
  difficulty: medium
  explain: A failed precondition header is exactly 412. 409 is for other state conflicts, 304 is a read-path answer, and 428 means the client sent no precondition at all.
- q: "Cache-Control: no-cache" means the response must never be stored.
  answer: false
  difficulty: easy
  explain: no-cache allows storing but forces revalidation before each use. no-store is the directive that forbids storage.
```

## 7. How do you make writes safe to retry, and what goes in the API contract?

### The contract

A **contract** is the agreed shape of requests/responses (paths, methods, schemas, codes, errors), later formalized as OpenAPI ([[openapi-and-contracts]]). At minimum it pins down:

- resources and methods, with which status codes each can return;
- request/response schemas, required fields, enums;
- a **consistent error envelope** — e.g. `{ "error": { "code", "message", "details" } }`, or the standard **Problem Details** format `application/problem+json` (RFC 9457) with `type`, `title`, `status`, `detail`;
- versioning (`/v1/…`), pagination, rate limits, and which writes are idempotent.

```json
{
  "error": {
    "code": "validation_failed",
    "message": "severity must be one of low, medium, high, critical",
    "details": [{ "field": "severity", "value": "urgent" }]
  }
}
```

### Versioning

Put the major version at the boundary (`/v1/…`) — see [[api-engineering]]. A path version is visible in access logs and traces, routable by a gateway without parsing headers, part of the cache key, and testable with a bare `curl`. Header-only versioning (`X-API-Version: 2`) is invisible in logs, needs `Vary` for caches, and is easy for a client to forget. It can work — GitHub uses a date-based `X-GitHub-Api-Version` header with a documented default — but only with a default and disciplined clients.

### Idempotency keys

Networks fail *after* the server did the work. The client sees a timeout and cannot know whether the incident was created. Retrying a plain `POST` risks a duplicate; not retrying risks a lost write.

**Idempotency keys** (`Idempotency-Key` header) let clients safely retry POSTs without double-creating. The client generates one unique key (a UUID) **per logical operation** and sends the same key on every retry. The server stores `key → response` and replays the stored response for repeats. The header is used by Stripe and others and is being standardised by the IETF (draft-ietf-httpapi-idempotency-key-header).

Server rules:

- Scope keys per client/tenant, and expire them after a window (e.g. 24 h).
- Store a fingerprint of the request body; same key with a **different** body is a client bug → reject (the draft suggests `422`).
- A repeat arriving while the first is still in progress → `409 Conflict` (retry later), never a second execution.
- Reserve the key and do the write in one transaction (or with a unique constraint), so two concurrent retries can't both win.

```animation
title: Retrying a POST with an Idempotency-Key
nodes:
  - { id: client, label: "Client", x: 6, y: 50 }
  - { id: api, label: "API", x: 40, y: 50 }
  - { id: keys, label: "Key store", x: 78, y: 15 }
  - { id: db, label: "Incidents DB", x: 78, y: 85 }
steps:
  - { from: client, to: api, label: "POST + key k1", narration: "The client generates one key for this logical create and sends it with the request." }
  - { from: api, to: keys, label: "Reserve k1", narration: "The API records k1 as in progress, together with a fingerprint of the body. A unique constraint stops a parallel duplicate." }
  - { from: api, to: db, label: "Insert incident 42", narration: "The real side effect happens exactly once." }
  - { from: api, to: client, label: "201 lost in transit", narration: "The response is lost to a timeout or reset. The client cannot tell whether the create happened." }
  - { from: client, to: api, label: "Retry, same key k1", narration: "The client retries with backoff and reuses k1. A new key here would defeat the whole mechanism." }
  - { from: api, to: keys, label: "k1 done, load response", narration: "The API finds k1 completed with a matching fingerprint and loads the stored response instead of inserting again." }
  - { from: api, to: client, label: "Replay 201, id 42", narration: "The client gets the same 201 and id. One incident exists, no matter how many retries." }
```

> **Analogy:** An idempotency key is the order number on a takeaway receipt. If you call to ask "did my order 1187 go through?", the shop checks the number instead of cooking a second meal.

> **Explain it simply:** Give every "create" its own ticket number and send the same number when you retry. The server remembers numbers it has already handled and hands back the original answer instead of doing the work twice.

> **Watch out:** Generating a fresh key inside the retry loop is the classic bug: every retry looks new, and you get duplicates anyway. Create the key once, before the first attempt.

```quiz
- q: What does an Idempotency-Key header let a client do?
  options:
    - "Retry a POST without creating duplicates"
    - "Skip authentication on retries"
    - "Have a CDN cache POST responses"
    - "Choose the response format"
  answer: 0
  difficulty: easy
  explain: The server dedupes by key and replays the original result. It has nothing to do with auth, caching or negotiation.
- q: A client reuses an Idempotency-Key it already used, but with a different request body. What should the server do?
  options:
    - "Execute the new body as a new operation"
    - "Reject it as a client error without executing"
    - "Silently return the original stored response"
    - "Delete the stored key and start over"
  answer: 1
  difficulty: medium
  explain: Same key with a different payload is a client bug. Rejecting it (the IETF draft suggests 422) surfaces the bug. Silently replaying the old response hides that the new request was never applied.
- type: scenario
  difficulty: hard
  scenario: An integration posts incidents to your API. During a network blip the client times out after 10 s, retries, and the SOC sees two identical incidents. Logs show both requests succeeded.
  q: What is the right fix?
  options:
    - "The client creates one Idempotency-Key per logical create and reuses it on retries, and the server stores key to response and replays it"
    - "The server returns 500 when it sees a duplicate title"
    - "The client waits 60 s before retrying"
    - "Change the endpoint to PUT /v1/incidents with a server-generated id"
  answer: 0
  explain: Only a client-chosen key ties the retry to the original attempt. Longer waits shrink but don't remove the race, title dedup blocks legitimate duplicates, and PUT needs the client to know the id up front (which would also work, but not with a server-generated id).
```

## 8. Connect

### Mind map

```mermaid
mindmap
  root((HTTP and REST))
    Message
      Start line
      Headers by role
      Body
      Stateless
      HTTP/1.1 vs 2 vs 3
    Methods
      Safe
        GET HEAD OPTIONS
      Idempotent
        PUT DELETE
      Not idempotent
        POST
        PATCH usually
    Status codes
      2xx success
        201 plus Location
        202 async
        204 empty
      3xx redirect
        304 not modified
        307 308 keep method
      4xx client error
        401 vs 403
        409 412 422 429
      5xx server error
      Retry rules
    REST
      Fielding constraints
      Richardson levels
      Nouns not verbs
      HATEOAS links
    Negotiation and caching
      Accept vs Content-Type
      Cache-Control
      ETag
        If-None-Match gives 304
        If-Match gives 412
    Safe writes
      Idempotency-Key
      Error envelope
      Versioning
      Contract
```

### Important terminologies

| Term | Meaning |
| ---- | ------- |
| Resource | A named concept addressable by URL (`/incidents/42`) |
| Representation | A serialized snapshot of resource state (JSON, etc.) |
| Safe method | No intended state change |
| Idempotent method | Repeating has the same effect as doing it once |
| ETag | Opaque validator for a representation version |
| Conditional request | Request gated on a validator (`If-None-Match`, `If-Match`) |
| HATEOAS | Hypermedia links drive client state transitions (L3) |
| Content negotiation | Client/server agree on representation via `Accept`/`Content-Type` |
| Idempotency key | Client-supplied token to dedupe retried writes |
| Lost update | A write silently overwriting a concurrent write; prevented with `If-Match` |
| Problem Details | RFC 9457 standard error body (`application/problem+json`) |
| Multiplexing | HTTP/2+ running many concurrent requests over one connection |

### Dependencies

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

- **Builds on:** [[networking-tcp-tls-dns]] (transport).
- **Depended on by:** essentially every API, gateway, and integration in the platform — next stops are [[json-and-yaml]] (the bodies) and [[request-lifecycle]] (the end-to-end path).

## 9. Apply in real work

### Real-world examples

- **GitHub REST API:** `/repos/{owner}/{repo}/issues`, ETags, pagination via `Link` header — mirrors the GitHub MCP server you'll build ([[mcp-implementations]]). A conditional request that returns `304` does not count against GitHub's primary rate limit, so polling with `If-None-Match` is nearly free.
- **Splunk REST API:** `/services/search/jobs` — create-then-poll: the POST returns a search id (`sid`), you poll the job until it is done, then fetch results. It is the async pattern that generic REST expresses as `202 Accepted` + a status URL, and it sits behind SIEM queries ([[siem-integrations]]).
- **Kubernetes API:** everything is a resource with `GET/POST/PATCH/DELETE` and `resourceVersion` for optimistic concurrency; an update with a stale `resourceVersion` gets `409 Conflict` ([[kubernetes]]).

### Scenarios you will hit

| Symptom at work | Likely cause | Fix |
| --------------- | ------------ | --- |
| Duplicate incidents after network blips | POST retried without dedup | Idempotency key, created once per operation |
| Analyst edits "disappear" | Lost update, last write wins | ETag + `If-Match` → 412, client re-reads and merges |
| Dashboard shows 0% errors, users complain | Errors returned as `200` | Real status codes + error envelope |
| API keys found in SIEM logs | Credentials in query strings | Move to `Authorization` header, rotate keys, scrub logs |
| Long SIEM searches cut off at 60 s by the gateway | Synchronous long-running request | `202 Accepted` + job resource to poll |
| Client hammers API during outages | Retrying 4xx, no backoff | Retry only transient codes, exponential backoff + jitter, honour `Retry-After` |

### Design principles

- Model **nouns** (`/incidents`, `/alerts`), not verbs (`/getIncident` is wrong).
- Plural collection + item: `/incidents` and `/incidents/{id}`.
- Return correct status codes and a **consistent error envelope**.
- Version at the boundary (`/v1/…`) — see [[api-engineering]].
- Make writes **idempotent where possible**; document where not.

### Best practices

- `Content-Type` + `Accept` always explicit; default to `application/json; charset=utf-8`.
- Consistent error object: `{ "error": { "code", "message", "details" } }` (or RFC 9457 Problem Details).
- `201 + Location` for creation, `204` for empty success, `409` for conflicts, `422` for validation.
- Support conditional requests (`ETag`) for caching and optimistic concurrency.
- Pagination + filtering from day one (detailed in [[api-engineering]]).
- Send `Retry-After` with `429` and `503` so clients know how long to wait.

### Security considerations

- Always HTTPS/TLS ([[mtls]]); **never put credentials in URLs** — they leak into logs and SIEM.
- Validate and size-limit bodies; reject unexpected `Content-Type` (`415`).
- `4xx`/`5xx` bodies must not leak internals (no stack traces in prod).
- CORS via `OPTIONS` preflight for browser clients.
- Idempotency keys prevent duplicate side effects on retry.
- Use `Cache-Control: no-store` on responses carrying tokens or sensitive data.
- Prefer `404` over `403` when confirming that a resource exists would itself leak information (e.g. another tenant's incident).
- Deep dive: OWASP API Security Top 10 ([[owasp-and-api-security]]).

### Performance considerations

- Reuse connections (HTTP/1.1 keep-alive, HTTP/2 multiplexing) — avoid per-request TCP+TLS cost.
- Caching (`Cache-Control`, `ETag`) cuts origin load dramatically.
- Compression (`Accept-Encoding: gzip, br`).
- Pagination bounds response size.
- Prefer HTTP/2 for many small calls (SIEM/agent fan-out): an agent making 50 tool calls shares one connection instead of paying 50 handshakes or queueing behind 6 HTTP/1.1 connections.

### Common mistakes

- Verbs in URLs (`/createIncident`) — collapses to RPC (Richardson L0).
- Returning `200` for creation and never revealing the new ID → use `201 + Location`.
- Making `GET` cause side effects — breaks caches and prefetch.
- Using `500` for client errors (misleads retry/alert logic).
- Non-idempotent POST with no dedup → duplicate incidents on retry.
- Retrying every non-2xx, including `400`/`422`, with no backoff.
- Confusing `401` (who are you?) with `403` (I know you, and no).

### Practical implementation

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

**ETag on read, If-Match on write (FastAPI, extends the example above):**

```python
import hashlib
from fastapi import Header

def etag_of(inc: Incident) -> str:
    return '"' + hashlib.sha256(inc.model_dump_json().encode()).hexdigest()[:16] + '"'

@app.get("/v1/incidents/{iid}")                 # replaces get_incident above
def get_with_etag(iid: int, response: Response, if_none_match: str | None = Header(default=None)):
    inc = INCIDENTS.get(iid) or _not_found()
    tag = etag_of(inc)
    if if_none_match == tag:                     # simplified: real If-None-Match may list several tags or "*"
        return Response(status_code=304, headers={"ETag": tag})
    response.headers["ETag"] = tag
    return inc

@app.put("/v1/incidents/{iid}")
def replace(iid: int, inc: Incident, if_match: str | None = Header(default=None)):
    current = INCIDENTS.get(iid) or _not_found()
    if if_match is None:
        raise HTTPException(status_code=428, detail="If-Match required")
    if if_match != etag_of(current):
        raise HTTPException(status_code=412, detail="incident changed, re-read and retry")
    INCIDENTS[iid] = inc
    return Response(status_code=204, headers={"ETag": etag_of(inc)})

def _not_found():
    raise HTTPException(status_code=404, detail="incident not found")
```

**Idempotency key on POST (sketch; production stores keys in a DB with a unique constraint and TTL):**

```python
SEEN: dict[str, tuple[str, int, dict]] = {}   # key -> (body fingerprint, status, response body)

@app.post("/v1/incidents", status_code=201)     # replaces create_incident above
def create_once(inc: Incident, response: Response, idempotency_key: str = Header()):
    fp = hashlib.sha256(inc.model_dump_json().encode()).hexdigest()
    if idempotency_key in SEEN:
        old_fp, code, body = SEEN[idempotency_key]
        if old_fp != fp:
            raise HTTPException(status_code=422, detail="Idempotency-Key reused with a different body")
        response.status_code = code              # replay, do not execute again
        return body
    INCIDENTS[inc.id] = inc
    response.headers["Location"] = f"/v1/incidents/{inc.id}"
    SEEN[idempotency_key] = (fp, 201, inc.model_dump())
    return inc
```

**A client that retries correctly (Python / requests):**

```python
import random, time, uuid
import requests

RETRYABLE = {429, 502, 503, 504}

def create_incident(url: str, payload: dict, token: str, attempts: int = 5) -> requests.Response:
    key = str(uuid.uuid4())                       # ONE key per logical create, reused on every retry
    for n in range(attempts):
        try:
            r = requests.post(url, json=payload, timeout=(3, 10), headers={
                "Authorization": f"Bearer {token}",
                "Accept": "application/json",
                "Idempotency-Key": key,
            })
            if r.status_code not in RETRYABLE:
                return r                          # success or a 4xx to fix, never retried
            wait = float(r.headers.get("Retry-After", 0)) or 2 ** n
        except (requests.ConnectionError, requests.Timeout):
            wait = 2 ** n
        time.sleep(wait + random.uniform(0, 0.5))  # backoff + jitter
    raise RuntimeError("gave up after retries")
```

**Consume it (curl — negotiation + conditional GET):**

```bash
curl -s https://api.example.com/v1/incidents/42 \
  -H "Accept: application/json" \
  -H 'If-None-Match: "abc123"' -i   # -> 304 if unchanged, 200 + body otherwise
```

### Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m1-foundations.md` (E1–E4).

1. Extend the sample with `PUT` (idempotent replace) and `DELETE` returning correct codes.
2. Add `ETag` generation + `If-None-Match` handling (return 304).
3. Add an `Idempotency-Key` header to POST so repeats don't double-create.
4. Write a client that negotiates content and retries only `5xx`/`429`, never `4xx`.
5. Reproduce a lost update with two terminals, then prevent it with `If-Match` and show the `412`.

**Micro-drill:** from memory, write the method table with safe/idempotent columns.

## 10. Recall

### Revision notes

- Methods table + safe/idempotent (memorize). Safe ⊂ idempotent; PUT/DELETE idempotent but not safe; POST neither; PATCH not guaranteed.
- Status-code classes; 4xx=client, 5xx=server; know 201/202/204/304/401/403/409/412/422/429.
- Retry 429/502/503/504 with backoff (honour `Retry-After`); never retry 400/422.
- REST = resources + uniform interface + stateless + cacheable + layered.
- Richardson: most APIs live at L2 (verbs + codes).
- `ETag` + `If-None-Match` = caching (304); `ETag` + `If-Match` = optimistic concurrency (412).
- Idempotency + retries is the trio (with ETags) that makes distributed clients safe.
- Credentials in headers, never URLs.

### Flashcards

```flashcards
- front: Safe vs idempotent?
  back: Safe = no intended state change (GET, HEAD, OPTIONS). Idempotent = N identical calls have the same effect as 1 (safe methods plus PUT, DELETE).
- front: Which common methods are not idempotent?
  back: POST always; PATCH unless the patch is absolute (set a field) rather than relative (append, increment).
- front: 401 vs 403?
  back: 401 = not authenticated (missing/invalid credentials, send WWW-Authenticate). 403 = authenticated but not allowed.
- front: 201 vs 202 vs 204?
  back: 201 created (with Location). 202 accepted, will finish later (give a status URL). 204 success with no body.
- front: 409 vs 412 vs 422?
  back: 409 state conflict. 412 a precondition header (If-Match) failed. 422 well-formed but semantically invalid.
- front: Which status codes are worth retrying?
  back: 429, 502, 503, 504 and network errors, with backoff and jitter, honouring Retry-After. Not 400/401/403/404/422.
- front: The two jobs of an ETag?
  back: Caching via If-None-Match (304 Not Modified) and optimistic concurrency via If-Match (412 Precondition Failed).
- front: no-cache vs no-store?
  back: no-cache = may store but must revalidate before use. no-store = never store.
- front: Accept vs Content-Type?
  back: Accept = format the client wants back. Content-Type = format of this body. Mismatches give 406 / 415.
- front: Richardson Maturity levels?
  back: L0 RPC over HTTP, L1 resources, L2 verbs + status codes (most APIs), L3 hypermedia (HATEOAS).
- front: The six Fielding constraints?
  back: Client-server, stateless, cacheable, uniform interface, layered system, code-on-demand (optional).
- front: How must a client use an Idempotency-Key?
  back: Generate one key per logical operation before the first attempt and reuse it on every retry.
- front: 301/302 vs 307/308?
  back: 307 (temporary) and 308 (permanent) guarantee the method and body are preserved. 301/302 historically let clients switch POST to GET.
- front: What does HTTP/2 change?
  back: Wire framing and multiplexing many streams on one connection. Semantics (methods, codes, headers) stay the same.
```

### Interview Q&A

<details>
<summary>What is the difference between safe and idempotent? Give a method that is idempotent but not safe.</summary>

A **safe** method has no intended side effect on server state (GET, HEAD, OPTIONS), so caches and crawlers may call it freely. An **idempotent** method may change state, but repeating it produces the same final state as doing it once. Every safe method is idempotent. **PUT** and **DELETE** are idempotent but not safe: replacing incident 42 with the same body twice, or deleting it twice, leaves the same state. That is why they can be retried after a timeout, while POST cannot without an idempotency key.

</details>

<details>
<summary>When do you return 201 vs 200 vs 202 vs 204?</summary>

**201 Created** when the request created a resource; include `Location` with its URL. **200 OK** for a successful request that returns a body (reads, updates that return the new state). **202 Accepted** when the work has been queued and will finish later; return a status resource the client can poll. **204 No Content** when it succeeded and there's nothing to return (typical DELETE, or PUT that doesn't echo the resource).

</details>

<details>
<summary>PUT vs PATCH — semantics and idempotency implications for retries.</summary>

PUT sends the **complete** new representation; fields you omit are reset. It is idempotent, so a client can retry it after a timeout. PATCH sends a **description of changes**. A merge patch that sets fields (`{"severity": "high"}`) behaves idempotently, but a JSON Patch that appends to an array or a "increment counter" operation does not, so a blind retry can apply it twice. For retried PATCHes use absolute patch formats, an `If-Match` precondition (the second attempt fails with 412 if the first landed), or an idempotency key.

</details>

<details>
<summary>How does ETag + If-None-Match enable both caching and optimistic concurrency?</summary>

The server labels each representation version with an ETag. On reads, the client sends `If-None-Match: <etag>`; if the resource is unchanged the server answers **304 Not Modified** with no body, saving serialization and transfer, and caches can revalidate cheaply. On writes, the client sends `If-Match: <etag>`; if someone else modified the resource since the client read it, the tag no longer matches and the server answers **412 Precondition Failed** instead of overwriting. The client re-reads, merges and retries. That prevents lost updates without server-side locks.

</details>

<details>
<summary>Why is REST statelessness valuable in a horizontally-scaled platform? What is the cost?</summary>

Because no request depends on session state held by a particular instance, a load balancer can send any request to any instance, instances can be added, removed or crash without losing sessions, and intermediaries can cache and route without coordination. The cost is that every request repeats its context (token, filters, tenant), so requests are bigger and each one must be authenticated and authorised again. Connection reuse, token validation caches and HTTP caching offset most of it. State that must persist goes into a shared store (DB, cache), not instance memory.

</details>

<details>
<summary>A client retries a POST after a timeout and creates two incidents. How do you prevent it?</summary>

Use an **Idempotency-Key**. The client generates a unique key per logical create, before the first attempt, and sends the same key on every retry. The server reserves the key atomically (unique constraint), executes once, stores the response, and replays it for repeats. Reject the same key with a different body (422), answer 409 for a repeat while the first is still running, scope keys per client and expire them. Alternatively let the client choose the id and use PUT, which is naturally idempotent.

</details>

<details>
<summary>Why does HTTP/2 multiplexing matter for an agent making 50 tool calls?</summary>

Over HTTP/1.1 each connection carries one request at a time, so 50 calls either queue behind a few connections or open many new ones, each paying TCP and TLS handshakes. HTTP/2 runs all 50 as concurrent streams over one already-established connection, with compressed headers (the same `Authorization` header isn't resent in full every time). Latency drops to roughly the slowest call rather than the sum, and the server and gateway handle far fewer connections. Semantics are unchanged, so the agent code stays the same.

</details>

<details>
<summary>Where should the API version live, and why not in a header only?</summary>

Put the major version in the path (`/v1/`). It is visible in access logs, traces and SIEM events, a gateway can route on it without inspecting headers, it is part of the cache key without needing `Vary`, and anyone can test it with a plain URL. Header-only versioning is invisible in most logs, easy for clients to omit (and then what do they get?), and requires correct `Vary` handling at every cache. Header or date-based versioning (GitHub's `X-GitHub-Api-Version`) can work if there is a documented default and clients are disciplined, but for a platform standardizing many integrations the path is the safer default.

</details>

<details>
<summary>401 or 403 — and when would you return 404 instead?</summary>

401 means the server couldn't authenticate the caller (missing, expired or invalid credentials) and should come with `WWW-Authenticate`; the fix is to (re)authenticate. 403 means the caller is known but not permitted; re-authenticating won't help. Return 404 instead of 403 when merely confirming the resource exists leaks information — for example a tenant-A user probing `/tenants/B/incidents/7`. GitHub does this for private repositories.

</details>

<details>
<summary>What should an API error response look like?</summary>

The right status code first, because proxies, dashboards and retry logic read it. Then a consistent, machine-readable body across every endpoint: a stable error `code`, a human `message`, and `details` (e.g. which field failed), or RFC 9457 Problem Details (`application/problem+json` with `type`, `title`, `status`, `detail`). Include a request/correlation id for support. Never include stack traces, SQL or internal hostnames in production.

</details>

## 11. Final quiz

```quiz final
- q: Which status code class means the server failed?
  options: [2xx, 3xx, 4xx, 5xx]
  answer: 3
  difficulty: easy
  explain: 5xx means the server (or an upstream) failed. 4xx means the client sent something wrong; mixing them up misleads retry logic and alerting.
- q: Which statements about 202 Accepted are true? (Select all that apply)
  options:
    - "The request was accepted but processing is not finished"
    - "It usually comes with a URL the client can poll for status"
    - "It means the resource was created"
    - "It is the right code for a normal successful GET"
  answer: [0, 1]
  difficulty: medium
  explain: 202 is the async answer - queued, not done - typically with a status resource to poll. Creation is 201 and a normal read is 200.
- q: A POST endpoint has permanently moved to a new URL. Which redirect guarantees clients keep using POST with the same body?
  options: [301 Moved Permanently, 308 Permanent Redirect, 302 Found, 303 See Other]
  answer: 1
  difficulty: medium
  explain: 308 (and 307 for temporary) preserve method and body. Clients historically changed POST to GET on 301/302, and 303 explicitly means 'GET this other URL'.
- q: Which request header tells the server which response format the client wants?
  options: [Content-Type, Accept, Content-Encoding, Vary]
  answer: 1
  difficulty: medium
  explain: Accept states what the client can receive. Content-Type labels the body being sent - a common mix-up. Vary is a response header for caches.
- q: A GET endpoint that marks a notification as read is acceptable because GET being safe is only a convention.
  answer: false
  difficulty: medium
  explain: Caches, prefetchers, crawlers and link scanners rely on GET being safe and will trigger it without user intent. State changes belong in POST, PUT, PATCH or DELETE.
- q: A JSON-only endpoint receives a request with Content-Type text/xml. What is the most accurate response?
  options: [406 Not Acceptable, 400 Bad Request, 415 Unsupported Media Type, 501 Not Implemented]
  answer: 2
  difficulty: medium
  explain: 415 means the server won't process the request body's media type. 406 is about the response format the client asked for via Accept.
- q: Which of these are idempotent per RFC 9110? (Select all that apply)
  options: [GET, PUT, DELETE, POST, OPTIONS]
  answer: [0, 1, 2, 4]
  difficulty: medium
  explain: GET and OPTIONS are safe and therefore idempotent; PUT and DELETE are idempotent but not safe. POST is neither, and PATCH is not guaranteed.
- type: scenario
  difficulty: hard
  scenario: A shared client library retries every non-2xx response five times with no delay. During a deploy, a schema change makes the server return 422 for a field, and API load jumps 6x while dashboards fill with errors.
  q: What is the best change to the library?
  options:
    - "Retry only 429, 502, 503, 504 and network errors, with exponential backoff and jitter and honouring Retry-After"
    - "Retry 4xx but not 5xx"
    - "Raise retries to ten so transient failures are absorbed"
    - "Disable retries entirely"
  answer: 0
  explain: 422 is deterministic - the same request will fail every time - so retrying only multiplies load. Transient codes deserve backoff retries. Disabling retries throws away resilience against real blips.
- type: scenario
  difficulty: hard
  scenario: An investigation agent makes about 50 small tool calls per alert to the same internal API. Traces show most of each call's time is TCP and TLS setup, and the HTTP client creates a new client object per call.
  q: What is the most effective fix?
  options:
    - "Reuse one pooled client per process so connections stay alive, and enable HTTP/2 multiplexing"
    - "Batch calls by switching every request to POST"
    - "Add more API server replicas"
    - "Disable TLS on the internal network"
  answer: 0
  explain: The cost is per-connection setup, so reuse amortizes it and HTTP/2 runs the calls concurrently on one connection. More replicas don't remove handshakes, and dropping TLS trades a performance problem for a security one.
- type: scenario
  difficulty: hard
  scenario: Two analysts open incident 42. Both edit and save with PUT. The first analyst's notes vanish. The API currently ignores all conditional headers.
  q: What fixes this with the least coordination?
  options:
    - "Return an ETag on GET, require If-Match on PUT and answer 412 on mismatch so the client re-reads and merges"
    - "Switch PUT to PATCH so only changed fields are sent"
    - "Lock the incident row for the whole time an analyst has the page open"
    - "Keep last-write-wins but log both writes"
  answer: 0
  explain: Optimistic concurrency detects the stale write without long-held locks. PATCH narrows the overlap but two edits to the same field still clobber each other; page-long locks block the SOC; logging doesn't prevent the loss.
- type: scenario
  difficulty: hard
  scenario: A vendor API returns 200 OK with a body like {"status": "error", "msg": "not found"} for failures. Your gateway dashboard shows a 0% error rate while the integration is visibly broken.
  q: What is the root problem?
  options:
    - "Failures are reported in the body instead of the status code, so every HTTP-aware tool treats them as success"
    - "The gateway is sampling too few requests"
    - "The JSON body is not pretty-printed"
    - "The vendor should return 500 for not-found"
  answer: 0
  explain: Proxies, metrics and retry logic read the status line. Not-found should be 404 with an error body; 500 would wrongly blame the server and trigger retries.
- type: scenario
  difficulty: hard
  scenario: A security review finds API keys in SIEM search results. The integration calls GET https://api.vendor.example/v1/alerts?api_key=... and every proxy logs full URLs.
  q: Which actions are needed? (Select all that apply)
  options:
    - "Move the credential to the Authorization header"
    - "Rotate the keys that were logged"
    - "Scrub or restrict the logs that contain them"
    - "Switch the call to POST so the URL is shorter"
  answer: [0, 1, 2]
  explain: URLs end up in access logs, proxy logs, browser history and referrers, so credentials belong in headers. Already-leaked keys must be rotated and the logs cleaned. POST doesn't fix where the key lives.
- q: Which practices make a read-heavy REST API cache-friendly behind a CDN? (Select all that apply)
  options:
    - "Cache-Control with max-age on public GET responses"
    - "ETags so caches can revalidate cheaply"
    - "Vary: Accept when the representation depends on Accept"
    - "Putting the auth token in the URL so the CDN can key on it"
  answer: [0, 1, 2]
  difficulty: hard
  explain: Freshness, validators and correct Vary let shared caches store and reuse responses safely. Tokens in URLs leak credentials into logs and create one cache entry per user.
- type: scenario
  difficulty: hard
  scenario: An endpoint starts a SIEM search that takes up to 3 minutes. The API gateway kills requests after 60 s, so users get 504s and searches are started again and again.
  q: What is the right API design?
  options:
    - "POST creates a search job and returns 202 with a job URL; the client polls the job and fetches results when done"
    - "Raise the gateway timeout to 5 minutes"
    - "Return 200 immediately with empty results"
    - "Have the client retry the POST until it completes within 60 s"
  answer: 0
  explain: Long work should be modelled as a job resource (the Splunk search-jobs pattern). Longer timeouts tie up connections and still fail on slow searches; retrying the POST launches duplicate searches.
- q: What is the strongest argument for putting the major API version in the path rather than only in a custom header?
  options:
    - "RFC 9110 requires path versioning"
    - "Servers cannot read custom headers reliably"
    - "It is visible in logs, routable at the gateway and part of the cache key without needing Vary"
    - "Path versions are faster to parse"
  answer: 2
  difficulty: hard
  explain: The win is operational visibility and simplicity. No RFC mandates a scheme, servers read headers fine, and parsing speed is irrelevant. Header versioning can work with a documented default.
- q: Retrying a PUT after a timeout is safe without an idempotency key, as long as the body is the full replacement representation.
  answer: true
  difficulty: hard
  explain: PUT is idempotent, so a repeat leaves the same state. The remaining risk is overwriting someone else's concurrent change, which If-Match addresses - not duplicates.
- type: scenario
  difficulty: hard
  scenario: A user from tenant A requests GET /v1/tenants/B/incidents/7. They are authenticated, incident 7 exists, and tenant names are confidential.
  q: Which response is most appropriate?
  options:
    - "401 Unauthorized"
    - "404 Not Found, so the response doesn't confirm the incident exists"
    - "200 OK with an empty body"
    - "500 Internal Server Error"
  answer: 1
  explain: When existence itself is sensitive, 404 avoids enumeration. 403 is defensible if existence isn't secret. 401 is wrong because the caller is authenticated, and 200 or 500 misreport what happened.
```

## 12. References

- **RFC 9110** HTTP Semantics — <https://www.rfc-editor.org/rfc/rfc9110>
- **RFC 9111** HTTP Caching — <https://www.rfc-editor.org/rfc/rfc9111>
- **RFC 9112** HTTP/1.1 Message Syntax — <https://www.rfc-editor.org/rfc/rfc9112>
- **RFC 9113** HTTP/2 — <https://www.rfc-editor.org/rfc/rfc9113>
- **RFC 7231** HTTP/1.1 Semantics (historical, superseded by 9110) — <https://www.rfc-editor.org/rfc/rfc7231>
- **RFC 5789** PATCH Method — <https://www.rfc-editor.org/rfc/rfc5789>
- **RFC 6585** Additional Status Codes (428, 429) — <https://www.rfc-editor.org/rfc/rfc6585>
- **RFC 8288** Web Linking (`Link` header) — <https://www.rfc-editor.org/rfc/rfc8288>
- **RFC 9457** Problem Details for HTTP APIs — <https://www.rfc-editor.org/rfc/rfc9457>
- **IETF draft: The Idempotency-Key HTTP Header Field** — <https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/>
- **MDN HTTP** (methods/status/headers reference) — <https://developer.mozilla.org/en-US/docs/Web/HTTP>
- **Fielding REST dissertation, Ch. 5** — <https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm>

## 13. Completion criteria

- [ ] Recite the method table (semantics + safe + idempotent) from memory.
- [ ] Classify any status code and justify a choice for a given scenario.
- [ ] Design a 3-resource model in nouns with correct methods/codes.
- [ ] Implement `ETag`/conditional GET and an idempotency key on POST.
- [ ] Explain the six Fielding constraints and place an API on the Richardson model.
- [ ] Read RFC 9110 §9 (methods) and §15 (status codes) at least once.
- [ ] Score 80%+ on the Hard final quiz.
