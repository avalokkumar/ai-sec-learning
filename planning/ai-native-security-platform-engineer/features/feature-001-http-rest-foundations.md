# Feature 001 — HTTP, REST, JSON, YAML, Networking & the Request Lifecycle (Week 1)

> **Milestone:** M1 Foundations · **Week:** 1 · **Source:** `docs/learning_plan.md` L120–L152; depth from `docs/init.md` L276–L291, L798–L802.
> **Week level (source):** Intermediate (`learning_plan.md` L132–L134). Advanced sub-goals are optional stretch, capped so the week stays Intermediate per the target mix.

---

## Title & Objectives

**Title:** The wire beneath everything — HTTP semantics, REST design, serialization (JSON/YAML), networking basics, and the full request lifecycle.

**Objectives (from `learning_plan.md` L149–L151):**

- Understand how large-scale APIs are designed and consumed.
- Reason about the request lifecycle from client intent to server response and back.
- Read and write the two serialization formats that dominate this role: JSON (payloads) and YAML (config/specs).

**Why this is Week 1:** Every later topic — API standardization, MCP (an "AI equivalent of REST APIs", `init.md` L190), SIEM ingestion over HTTP, OpenTelemetry OTLP/HTTP, gateways — is built on HTTP semantics and serialization. Get this wrong and every downstream abstraction leaks.

---

## Milestones (this week's checkpoints)

| Checkpoint | Definition of done |
| ---------- | ------------------ |
| C1 | Explain each HTTP method's semantics + safety/idempotency without notes |
| C2 | Classify any status code and choose the right one for a scenario |
| C3 | Write a small REST resource model (nouns, not verbs) with correct methods & codes |
| C4 | Hand-write valid JSON and equivalent YAML; explain when each is used |
| C5 | Trace a request through DNS → TCP → TLS → HTTP → response |
| C6 | Design and consume a webhook (server→client callback) |

---

## Dependencies

- **Prereqs:** basic programming (any of Java/Python/TS — `init.md` L1, assumed per `assumptions.md` A1); comfort in a terminal.
- **Feeds into:** feature-002 (API Engineering), feature-003 (AuthN/AuthZ over HTTP), feature-004 (networking/dist-sys depth), and all of M3–M6.

```mermaid
flowchart LR
    F001[feature-001 HTTP/REST/JSON/YAML/Net] --> F002[feature-002 API Engineering]
    F001 --> F003[feature-003 AuthN/AuthZ]
    F001 --> F004[feature-004 Linux/Net/DistSys]
    F002 --> M3[M3 SIEM ingest over HTTP]
    F002 --> M5[M5 MCP = REST for AI]
```

---

## Concepts covered (topic list from `learning_plan.md` L124–L147)

HTTP fundamentals · APIs · REST principles · JSON · YAML · Networking basics · Request lifecycle · HTTP methods · Headers · Status codes · Content negotiation · Serialization · API contracts · Idempotency · API lifecycle · Client vs Server communication · Webhooks.

Each is expanded below using the required 20-section topic structure. The **HTTP/REST** core gets the full treatment; JSON/YAML/networking/webhooks are treated as focused sub-topics using the same lens (What/Why/When/Where/How/Tradeoffs).

---

## 1. Introduction

HTTP (HyperText Transfer Protocol) is a **stateless, text-based, request/response application protocol**. A client sends a *request* (method + target + headers + optional body); a server returns a *response* (status + headers + optional body). REST (Representational State Transfer) is an **architectural style** layered on HTTP that models a system as **resources** identified by URLs and manipulated with a small, uniform set of methods.

Serialization formats carry the data: **JSON** for machine-to-machine payloads, **YAML** for human-authored configuration and API specifications (OpenAPI, Kubernetes manifests, CI configs).

## 2. Why this topic exists

Before HTTP/REST, integrations were bespoke: custom binary protocols, RPC dialects, tight coupling. REST won because it reuses the **already-universal** HTTP infrastructure (caches, proxies, gateways, browsers) and imposes a **uniform interface** so any client can talk to any server with the same verbs. In this role you will standardize *hundreds* of vendor APIs (`init.md` L123–L167) — a shared HTTP/REST vocabulary is the substrate that makes standardization possible.

## 3. Historical background

- **1991** HTTP/0.9 — one line, GET only.
- **1996** HTTP/1.0 (RFC 1945) — headers, status codes, methods.
- **1997/1999** HTTP/1.1 (RFC 2068 → 2616) — persistent connections, chunked transfer, Host header.
- **2000** Roy Fielding's dissertation defines REST.
- **2015** HTTP/2 (RFC 7540) — binary framing, multiplexing, header compression.
- **2022** HTTP/3 (RFC 9114) — over QUIC/UDP.
- **2022** HTTP semantics consolidated into **RFC 9110** (obsoletes 7230–7235) — *the* modern reference (`init.md` L799–L802).

## 4. Industry adoption

REST-over-HTTP/JSON is the default public API style across AWS, Azure, GCP, GitHub, Okta, ServiceNow, Splunk, Datadog, PagerDuty — exactly the integrations named in `init.md` L125–L139. Even newer styles anchor to HTTP: gRPC uses HTTP/2, GraphQL is usually one HTTP endpoint, and MCP offers a Streamable HTTP transport (`init.md` L553, `learning_plan.md` L580).

## 5. Core concepts

### 5.1 HTTP methods (verbs)

| Method | Semantics | Safe? | Idempotent? | Body? |
| ------ | --------- | ----- | ----------- | ----- |
| GET | Retrieve a representation | Yes | Yes | No (usually) |
| HEAD | GET without body | Yes | Yes | No |
| OPTIONS | Discover capabilities/CORS | Yes | Yes | No |
| POST | Create / process; non-idempotent | No | No | Yes |
| PUT | Replace resource at URL | No | Yes | Yes |
| PATCH | Partial update | No | No* | Yes |
| DELETE | Remove resource | No | Yes | Maybe |

*PATCH can be made idempotent with the right payload semantics, but is not guaranteed. (RFC 9110 §9.)

- **Safe** = no intended state change (cacheable, prefetch-able).
- **Idempotent** = N identical requests have the same effect as 1 (critical for retries — see feature-002).

### 5.2 Status codes

| Class | Meaning | Key examples |
| ----- | ------- | ------------ |
| 1xx | Informational | 100 Continue, 101 Switching Protocols |
| 2xx | Success | 200 OK, 201 Created, 202 Accepted, 204 No Content |
| 3xx | Redirection | 301 Moved, 304 Not Modified, 307/308 (preserve method) |
| 4xx | Client error | 400, 401 (unauth'd), 403 (forbidden), 404, 409 (conflict), 422, 429 (rate limit) |
| 5xx | Server error | 500, 502, 503, 504 |

Rule of thumb: **4xx = "you (client) made a mistake"**, **5xx = "I (server) failed"**. Correct codes drive client retry logic and observability alerting.

### 5.3 Headers

Grouped by role: **representation** (`Content-Type`, `Content-Encoding`), **negotiation** (`Accept`, `Accept-Encoding`, `Accept-Language`), **caching** (`Cache-Control`, `ETag`, `If-None-Match`, `Last-Modified`), **auth** (`Authorization`, `WWW-Authenticate` — feature-003), **conditional** (`If-Match`, `If-Unmodified-Since`), **control** (`Host`, `Connection`, `Transfer-Encoding`).

### 5.4 REST principles (Fielding constraints)

1. **Client–server** separation.
2. **Stateless** — each request self-contained (no server session dependency).
3. **Cacheable** — responses declare cacheability.
4. **Uniform interface** — resources, representations, self-descriptive messages, HATEOAS.
5. **Layered system** — proxies/gateways transparent.
6. **Code-on-demand** (optional).

Richardson Maturity Model: L0 (RPC-over-HTTP) → L1 (resources) → L2 (verbs + status codes) → L3 (hypermedia/HATEOAS). Most production APIs sit at L2.

### 5.5 Content negotiation & serialization

Client sends `Accept: application/json`; server picks a representation and echoes `Content-Type`. Serialization = turning in-memory objects into bytes (JSON/YAML/Protobuf) and back. See §JSON/YAML below.

### 5.6 API contracts & idempotency

A **contract** is the agreed shape of requests/responses (paths, methods, schemas, codes, errors) — later formalized as OpenAPI (feature-002). **Idempotency keys** (`Idempotency-Key` header) let clients safely retry POSTs without double-creating.

## 6. Architecture — request lifecycle end to end

```mermaid
sequenceDiagram
    participant C as Client
    participant R as DNS Resolver
    participant P as Proxy/Gateway
    participant S as Server
    C->>R: resolve api.example.com
    R-->>C: 93.184.x.x
    C->>P: TCP handshake (SYN/SYN-ACK/ACK)
    C->>P: TLS handshake (ClientHello ... Finished)
    C->>P: HTTP request (GET /v1/incidents, Accept: application/json, Authorization: Bearer ...)
    P->>S: forward (adds X-Forwarded-For, routing, rate-limit check)
    S->>S: authn/authz, business logic, DB
    S-->>P: 200 OK + JSON body + ETag + Cache-Control
    P-->>C: response (maybe cached next time via 304)
```

## 7. Components

- **Client** (SDK, curl, browser, AI agent/MCP client).
- **Resolver** (DNS) — feature-004.
- **Transport** — TCP + TLS (feature-003/004).
- **Intermediaries** — reverse proxy, API gateway, CDN cache (M2).
- **Server** — framework (Spring/FastAPI/Express — `init.md` L342–L360) + handlers + data store.

## 8. Workflows

- **Read:** `GET /v1/incidents/42` → 200 + JSON (or 404).
- **Create:** `POST /v1/incidents` → 201 + `Location: /v1/incidents/43`.
- **Update:** `PUT /v1/incidents/43` (full) or `PATCH` (partial) → 200/204.
- **Conditional GET:** send `If-None-Match: "<etag>"` → 304 Not Modified (saves bandwidth).
- **Webhook:** server POSTs an event to a client-registered URL (inverted direction).

## 9. Design principles

- Model **nouns** (`/incidents`, `/alerts`), not verbs (`/getIncident` ❌).
- Use plural collection + item: `/incidents` and `/incidents/{id}`.
- Return correct status codes and a **consistent error envelope**.
- Version at the boundary (`/v1/…`) — feature-002.
- Make writes **idempotent where possible**; document where not.

## 10. Best practices

- `Content-Type` + `Accept` always explicit; default to `application/json; charset=utf-8`.
- Consistent error object: `{ "error": { "code", "message", "details" } }`.
- Use `201 + Location` for creation, `204` for empty success, `409` for conflicts, `422` for validation.
- Support conditional requests (`ETag`) for caching & optimistic concurrency.
- Pagination + filtering from day one (detailed in feature-002).

## 11. Security considerations

- Always HTTPS/TLS (feature-003); never credentials in URLs (they leak into logs/SIEM!).
- Validate & size-limit bodies; reject unexpected `Content-Type`.
- `4xx` vs `5xx` must not leak internals (no stack traces in prod bodies).
- CORS via `OPTIONS` preflight for browser clients.
- Idempotency keys prevent duplicate side effects on retry.
- Relevant: OWASP API Security Top 10 (deep-dive in feature-021).

## 12. Performance considerations

- Reuse connections (HTTP/1.1 keep-alive, HTTP/2 multiplexing) — avoid per-request TCP+TLS cost.
- Caching (`Cache-Control`, `ETag`) cuts load dramatically.
- Compression (`Accept-Encoding: gzip, br`).
- Pagination to bound response size.
- Prefer HTTP/2 for many small calls (SIEM/agent fan-out).

## 13. Real-world examples

- **GitHub REST API:** resources `/repos/{owner}/{repo}/issues`, ETags, pagination via `Link` header — mirrors the GitHub MCP you'll build (`init.md` L564, L992).
- **Splunk REST API:** `/services/search/jobs` create-then-poll (202 Accepted → job status) — the async pattern behind SIEM queries.
- **Kubernetes API:** everything is a resource with `GET/POST/PATCH/DELETE`, `resourceVersion` for optimistic concurrency (feature-005).

## 14. Practical implementations (small, readable)

**Minimal REST endpoint (Python / FastAPI — `init.md` L344):**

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
        raise HTTPException(status_code=404, detail="incident not found")  # correct 4xx
    return inc

@app.post("/v1/incidents", status_code=status.HTTP_201_CREATED)
def create_incident(inc: Incident, response: Response):
    if inc.id in INCIDENTS:
        raise HTTPException(status_code=409, detail="already exists")      # conflict
    INCIDENTS[inc.id] = inc
    response.headers["Location"] = f"/v1/incidents/{inc.id}"               # 201 + Location
    return inc
```

**Same shape in Java / Spring (`init.md` L342):**

```java
@RestController
@RequestMapping("/v1/incidents")
class IncidentController {
    private final Map<Long, Incident> store = new ConcurrentHashMap<>();

    @GetMapping("/{id}")
    ResponseEntity<Incident> get(@PathVariable long id) {
        Incident i = store.get(id);
        return (i == null) ? ResponseEntity.notFound().build()  // 404
                           : ResponseEntity.ok(i);              // 200
    }

    @PostMapping
    ResponseEntity<Incident> create(@RequestBody Incident i) {
        if (store.putIfAbsent(i.id(), i) != null)
            return ResponseEntity.status(HttpStatus.CONFLICT).build(); // 409
        return ResponseEntity.created(URI.create("/v1/incidents/" + i.id())).body(i); // 201
    }
}
```

**Consume it (curl, showing negotiation + conditional GET):**

```bash
curl -s https://api.example.com/v1/incidents/42 \
  -H "Accept: application/json" \
  -H 'If-None-Match: "abc123"' -i   # -> 304 if unchanged, 200 + body otherwise
```

## 15. Interview questions

1. Difference between **safe** and **idempotent**? Give a method that is idempotent but not safe. *(PUT/DELETE.)*
2. When do you return **201 vs 200 vs 202 vs 204**?
3. PUT vs PATCH — semantics and idempotency implications for retries.
4. How does `ETag` + `If-None-Match` enable both caching and optimistic concurrency?
5. Why is REST statelessness valuable in a horizontally-scaled platform? What's the cost?
6. A client retries a POST after a timeout and creates two incidents. How do you prevent it? *(Idempotency-Key.)*
7. Why HTTP/2 multiplexing matters for an agent making 50 tool calls.
8. Where should the API version live, and why not in a header only?

## 16. Quiz questions (answers in `quizzes/m1-foundations-answers.md`)

- **MCQ (Foundation):** Which status code for a successful DELETE with no body? (a)200 (b)201 (c)204 (d)404
- **MCQ (Basic):** Which method is NOT idempotent? (a)GET (b)PUT (c)POST (d)DELETE
- **Conceptual (Intermediate):** Explain why `GET` must be safe and what breaks if it isn't.
- **Debugging (Intermediate):** A client gets 200 but empty body on creation and never learns the new ID. What's wrong with the API design? Fix it.
- **Scenario (Advanced):** Design status-code + header behavior for an async SIEM search (submit → poll → fetch results).

## 17. Coding exercises (see `exercises/m1-foundations.md` E1–E4)

1. Extend the FastAPI/Spring sample with `PUT` (idempotent replace) and `DELETE` returning correct codes.
2. Add `ETag` generation + `If-None-Match` handling (return 304).
3. Add an `Idempotency-Key` header to POST so repeats don't double-create.
4. Write a client that does content negotiation and gracefully handles 4xx vs 5xx (retry only 5xx/429).

## 18. Milestone exercises (contribute to M1 project)

- Model 3 resources for a mini "security incidents" API (incidents, alerts, assets) with correct methods/codes.
- Produce a request-lifecycle trace document for one real vendor API (GitHub or Splunk).

## 19. References (official only — `init.md` L794–L872)

- **RFC 9110** HTTP Semantics — <https://www.rfc-editor.org/rfc/rfc9110>
- **RFC 7231** HTTP/1.1 Semantics (historical, superseded by 9110) — <https://www.rfc-editor.org/rfc/rfc7231>
- **RFC 9112** HTTP/1.1 message syntax — <https://www.rfc-editor.org/rfc/rfc9112>
- **MDN HTTP** (methods/status/headers reference) — <https://developer.mozilla.org/en-US/docs/Web/HTTP>
- **JSON — RFC 8259** — <https://www.rfc-editor.org/rfc/rfc8259>
- **YAML 1.2.2 spec** — <https://yaml.org/spec/1.2.2/>
- **Fielding REST dissertation Ch.5** — <https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm>

## 20. Revision notes (condensed — also in `revisions/m1.md`)

- Methods table + safe/idempotent (memorize).
- Status-code classes; 4xx=client, 5xx=server; know 201/204/304/409/422/429.
- REST = resources + uniform interface + stateless + cacheable.
- Lifecycle: DNS → TCP → TLS → HTTP req → intermediaries → server → response.
- JSON = payloads; YAML = config/specs; both map to the same data model.
- Idempotency + retries + ETags are the trio that makes distributed clients safe.

---

## Sub-topic: JSON (Advanced target — `init.md` L277)

- **What:** text data-interchange format (objects, arrays, string, number, bool, null). **RFC 8259.**
- **Why:** universal, human-readable, native to JS, first-class in every language.
- **When/Where:** API request/response bodies, event payloads, log records (SIEM), config where machine-generated.
- **How:** libraries — Jackson (Java), Pydantic/`json` (Python), `JSON`/Zod (TS) — `init.md` L354–L360.
- **Tradeoffs:** verbose vs binary (Protobuf), no comments, no schema by itself → pair with **JSON Schema** (feature-002).
- **Common mistakes:** trailing commas (invalid), integers losing precision (use strings for big IDs), mixing types across records (breaks parsers/SIEM normalization).

```json
{
  "id": 42,
  "title": "Suspicious login",
  "severity": "high",
  "tags": ["auth", "geo-anomaly"],
  "assignee": null
}
```

## Sub-topic: YAML (Advanced target — `init.md` L278)

- **What:** human-friendly superset-ish of JSON; indentation-based. **YAML 1.2.2.**
- **Why:** readable config; comments allowed; anchors/aliases reduce repetition.
- **When/Where:** OpenAPI specs (feature-002), Kubernetes manifests (feature-005), CI pipelines, collector configs (OTel/Cribl/Vector).
- **Tradeoffs vs JSON:** more readable but whitespace-sensitive and has footguns.
- **Common mistakes / gotchas:** the "Norway problem" (`no` → boolean false), unquoted `1.0` → number, tabs forbidden, `:` in unquoted strings. Quote ambiguous scalars.

```yaml
# equivalent to the JSON above
id: 42
title: Suspicious login
severity: high            # quote if value could be misread (e.g. "no", "yes")
tags:
  - auth
  - geo-anomaly
assignee: null
```

## Sub-topic: Networking basics & request lifecycle (Intermediate — `learning_plan.md` L129,L145)

- **DNS:** name → IP (feature-004 goes deeper). **TCP:** reliable, ordered byte stream (3-way handshake). **TLS:** confidentiality/integrity/auth on top of TCP (feature-003). **HTTP:** application semantics on top.
- **Ports:** 80 (HTTP), 443 (HTTPS). **Latency budget:** DNS + TCP + TLS + server time + transfer — connection reuse amortizes the first three.

## Sub-topic: Webhooks (from `learning_plan.md` L147)

- **What:** server-initiated HTTP callback to a URL the client registered. Inverts the normal direction.
- **Why:** push instead of poll (efficient for events: new incident, PR opened, alert fired).
- **How:** you expose an endpoint; provider POSTs JSON on events; you verify a signature (HMAC) and return 2xx fast.
- **Best practices:** verify signatures, respond quickly then process async, make handling **idempotent** (providers retry), log deliveries for the SIEM.
- **Common mistakes:** doing heavy work inline (provider times out and retries → duplicates), not verifying signatures (spoofed events).

```mermaid
sequenceDiagram
    participant Prov as Provider (e.g. GitHub)
    participant You as Your webhook endpoint
    Prov->>You: POST /webhooks/github (event JSON + X-Hub-Signature-256)
    You->>You: verify HMAC, enqueue job
    You-->>Prov: 202 Accepted (fast)
    You->>You: process asynchronously (idempotent)
```

---

## Completion criteria (Week 1)

- [ ] C1–C6 checkpoints met (top of doc).
- [ ] Exercises E1–E4 in `exercises/m1-foundations.md` pass their acceptance checks.
- [ ] Week-1 quiz ≥ 80% (`quizzes/m1-foundations.md`).
- [ ] Contributed the 3-resource model to the M1 mini-project.
- [ ] Read RFC 9110 §9 (methods) and §15 (status codes) at least once.

## What / Why / When / Where / How / Tradeoffs (topic-level summary)

- **What:** the HTTP/REST + serialization substrate of all platform communication.
- **Why:** uniform interface enables standardizing hundreds of integrations and AI tooling (MCP).
- **When to go deep:** now — it's a prerequisite for everything.
- **Where used:** every API, gateway, SIEM ingest path, OTLP/HTTP, MCP HTTP transport.
- **How deeply (recommended target):** **Advanced** for HTTP/REST/JSON/YAML (`init.md` L277–L282); **Intermediate** for networking this week (deepened in feature-004).
- **Tradeoffs/alternatives:** REST vs gRPC vs GraphQL (feature-002) — REST wins on ubiquity/caching; others win on streaming/typed contracts/flexible queries.
