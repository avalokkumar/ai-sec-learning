# Feature 002 — API Engineering: OpenAPI, gRPC, GraphQL, Contracts, Versioning, Resilience (Week 2)

> **Milestone:** M1 Foundations · **Week:** 2 · **Source:** `docs/learning_plan.md` L155–L184; depth from `docs/init.md` L294–L361, L847–L859.
> **Week level (source):** **Advanced** (`learning_plan.md` L161–L163). Target: *understand how APIs can be standardized across multiple integrations* (L183).

---

## Title & Objectives

**Title:** From "an API" to "a standardizable API" — specifications, alternative protocols, contracts, versioning, and resilience patterns.

**Objectives:**

- Specify APIs formally (OpenAPI/AsyncAPI/JSON Schema/Protobuf) so hundreds of integrations can be described uniformly.
- Choose between REST, gRPC, GraphQL by tradeoff, not fashion.
- Apply versioning, pagination, rate limiting, retries, and transformations — the mechanics of standardization (`init.md` L155–L167).

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Write a valid OpenAPI 3.1 document for a 2-resource API |
| C2 | Explain REST vs gRPC vs GraphQL tradeoffs with a decision matrix |
| C3 | Define a Protobuf message + service; explain wire efficiency |
| C4 | Design a backward-compatible v1→v2 change and a breaking one |
| C5 | Implement cursor pagination + a token-bucket rate limiter conceptually |
| C6 | Implement retry with exponential backoff + jitter honoring idempotency |

## Dependencies

- **Prereq:** feature-001 (HTTP/REST/JSON/YAML).
- **Feeds:** feature-003 (securing these APIs), M2 gateways (enforce rate limits/versioning), M6 API standardization (W22 is the advanced re-visit).

```mermaid
flowchart LR
    F001[HTTP/REST/JSON/YAML] --> F002[API Engineering]
    F002 --> F003[AuthN/AuthZ]
    F002 --> GW[M2 API Gateways]
    F002 --> STD[M6 W22 API Standardization]
```

## Concepts covered (from `learning_plan.md` L167–L179)

OpenAPI · Swagger · AsyncAPI · GraphQL · gRPC · Protocol Buffers · API versioning · Pagination · Rate limiting · API contracts · API compatibility · API transformations · Retry mechanisms. (Plus `init.md` L300–L331: JSON Schema, API gateways, caching, webhooks.)

---

## 1. Introduction

API engineering turns informal endpoints into **contracts**: machine-readable specifications that tools can validate, mock, generate clients from, and diff for breaking changes. It also chooses the right **protocol** (REST/gRPC/GraphQL) and the **cross-cutting mechanics** (versioning, pagination, rate limiting, retries) that any large integration surface needs.

## 2. Why this topic exists

The role's core problem (`init.md` L120–L167): 100+ integrations each with different APIs, auth, payloads, rate limits, schemas, responses → a **standardization layer** → a **unified API model**. You cannot standardize what you cannot describe formally. OpenAPI/JSON Schema/Protobuf are the description languages; versioning/compatibility rules are how you evolve without breaking consumers.

## 3. Historical background

- **WSDL/SOAP** (2000s) — heavy XML contracts.
- **Swagger** (2011) → donated to become **OpenAPI** (OAS 2.0 2014, 3.0 2017, **3.1 2021** aligns with JSON Schema).
- **Protocol Buffers** (Google, open-sourced 2008); **gRPC** (2015) on HTTP/2.
- **GraphQL** (Facebook, open-sourced 2015).
- **AsyncAPI** (2017) — the "OpenAPI for event-driven/messaging".

## 4. Industry adoption

OpenAPI is the lingua franca for public REST APIs and gateway import (Kong/APISIX). gRPC dominates internal service-to-service (low latency, typed). GraphQL powers aggregation layers (GitHub v4 API). AsyncAPI documents Kafka/Webhook topics — directly relevant to SIEM pipelines (M4).

## 5. Core concepts

### 5.1 OpenAPI / Swagger

A YAML/JSON document describing paths, operations, parameters, request/response schemas, security. Enables: client/server codegen (`OpenAPI Generator`, `init.md` L348), mock servers, contract validation, gateway config, docs (Swagger UI).

### 5.2 JSON Schema

Vocabulary to validate JSON structure/types/constraints. OAS 3.1 uses JSON Schema natively. The backbone of **payload validation** and **API standardization** (map every vendor payload to a canonical schema).

### 5.3 gRPC + Protocol Buffers

Protobuf = compact binary, schema-first (`.proto`), strong typing, backward/forward compatibility via field numbers. gRPC = RPC framework over HTTP/2 with streaming. Great for internal, high-throughput, typed contracts.

### 5.4 GraphQL

Single endpoint, client-specified queries, strong type system, avoids over/under-fetching. Cost: caching harder, complexity/`N+1` risk, needs query-depth/cost limits.

### 5.5 Versioning & compatibility

- **Backward compatible (non-breaking):** add optional fields, add endpoints, add enum values *only if clients tolerate unknowns*.
- **Breaking:** remove/rename fields, change types, change semantics, tighten validation.
- **Strategies:** URI (`/v1`), header (`Accept: application/vnd.api.v2+json`), or content negotiation. Prefer URI for public simplicity; keep old versions during deprecation windows.

### 5.6 Pagination

- **Offset/limit** — simple, but drifts on inserts and is slow deep in.
- **Cursor/keyset** — stable, scalable; opaque cursor encodes last-seen key.
- **Link header / next-token** — GitHub/AWS style.

### 5.7 Rate limiting

Algorithms: **token bucket** (bursty-friendly), **leaky bucket** (smooths), **fixed/sliding window**. Communicate via `429` + `Retry-After` + `X-RateLimit-*`. Enforced at gateway (M2).

### 5.8 Retries & resilience

Retry only **idempotent** or **idempotency-keyed** requests, on **transient** failures (5xx, 429, network). Use **exponential backoff + jitter**, cap attempts, add **circuit breakers** + **timeouts**.

### 5.9 API transformations

Map vendor request/response ↔ canonical model (rename, reshape, unit-convert, enrich). This is the literal "standardization layer" of `init.md` L155–L164.

## 6. Architecture — standardization layer

```mermaid
flowchart TD
    subgraph Vendors
        A[AWS API] 
        B[Splunk API]
        C[Okta API]
    end
    A --> T[Transformation + Validation<br/>OpenAPI/JSON Schema contracts]
    B --> T
    C --> T
    T --> U[Unified API Model]
    U --> Clients[Agents / MCP / Dashboards]
```

## 7. Components

Spec docs (OpenAPI/AsyncAPI/Protobuf) · schema registry · codegen · mock server · contract test suite · gateway (rate limit/version routing) · transformation service.

## 8. Workflows

- **Spec-first:** write OpenAPI → generate server stubs + client SDKs → implement → contract-test against spec.
- **Compatibility gate in CI:** diff new spec vs old; fail build on breaking change unless version bumped.
- **Vendor onboarding:** capture vendor spec → write transformation to canonical schema → validate → expose via unified model.

## 9. Design principles

- **Spec is the source of truth** (design-first), not code annotations after the fact.
- **Explicit versioning + deprecation policy.**
- **Validate at the edge**, reject early, canonicalize once.
- **Everything paginated, rate-limited, retryable.**

## 10. Best practices

- OAS 3.1 + JSON Schema; keep reusable `components/schemas`.
- Semantic error envelope shared across all integrations.
- Cursor pagination for large/growing collections.
- Publish `X-RateLimit-*` + honor `Retry-After`.
- Contract tests (e.g., schemathesis/Pact-style) in CI.

## 11. Security considerations

- Validate against schema to block injection/oversized payloads (OWASP API #8 — feature-021).
- Don't leak internal fields in canonical responses.
- Rate limiting is a security control (abuse/DoS), not just fairness.
- gRPC/GraphQL need their own authz at method/field/resolver level.

## 12. Performance considerations

- gRPC/Protobuf for chatty internal calls; REST/JSON for public/debuggable.
- GraphQL: enforce query depth/cost limits; use dataloaders to kill N+1.
- Cache with ETag/Cache-Control; paginate to bound payloads.

## 13. Real-world examples

- **GitHub:** REST (v3) + GraphQL (v4) side by side — different tools for different needs.
- **Stripe:** famed for versioning + idempotency keys.
- **Kubernetes:** protobuf internally, OpenAPI published for clients.

## 14. Practical implementations

**OpenAPI 3.1 (excerpt, YAML):**

```yaml
openapi: 3.1.0
info: { title: Incidents API, version: "1.0.0" }
paths:
  /v1/incidents:
    get:
      parameters:
        - { name: cursor, in: query, schema: { type: string } }
        - { name: limit, in: query, schema: { type: integer, maximum: 100, default: 20 } }
      responses:
        "200":
          content:
            application/json:
              schema: { $ref: "#/components/schemas/IncidentPage" }
        "429": { description: Too Many Requests }
components:
  schemas:
    Incident:
      type: object
      required: [id, title, severity]
      properties:
        id: { type: integer }
        title: { type: string }
        severity: { type: string, enum: [low, medium, high, critical] }
    IncidentPage:
      type: object
      properties:
        items: { type: array, items: { $ref: "#/components/schemas/Incident" } }
        next_cursor: { type: [string, "null"] }
```

**Protobuf service:**

```proto
syntax = "proto3";
package incidents.v1;

message Incident {
  int64 id = 1;
  string title = 2;
  string severity = 3;   // field numbers are the compatibility contract
}
message GetIncidentRequest { int64 id = 1; }

service Incidents {
  rpc GetIncident(GetIncidentRequest) returns (Incident);
}
```

**Retry with backoff + jitter (Python):**

```python
import random, time
import httpx

def get_with_retry(url, max_attempts=5):
    for attempt in range(max_attempts):
        r = httpx.get(url, timeout=5.0)
        if r.status_code < 500 and r.status_code != 429:
            return r                                  # success or non-retryable 4xx
        sleep = min(2 ** attempt, 30) + random.uniform(0, 1)  # exp backoff + jitter
        time.sleep(sleep)
    raise RuntimeError("exhausted retries")           # only retried 5xx/429
```

## 15. Interview questions

1. REST vs gRPC vs GraphQL — when each, and why?
2. What makes an API change breaking? Give three non-breaking changes.
3. Why cursor over offset pagination at scale?
4. Token bucket vs leaky bucket — behavior under bursts.
5. Which requests are safe to retry, and how do you prevent duplicate effects?
6. How does Protobuf keep wire compatibility as schemas evolve?
7. How would you standardize 100 vendor APIs into one model? (transformations + canonical schema + contract tests.)

## 16. Quiz questions (answers in `quizzes/m1-foundations-answers.md`)

- **MCQ (Basic):** Which is a non-breaking change? (a)rename field (b)add optional field (c)change type (d)remove endpoint
- **MCQ (Intermediate):** Which algorithm best absorbs short bursts? (a)fixed window (b)token bucket (c)leaky bucket (d)none
- **Debugging (Intermediate):** Clients see duplicate resources after network blips. Diagnose + fix.
- **Scenario (Advanced):** Design versioning + deprecation for a public API with 50 consumers you can't force-upgrade.

## 17. Coding exercises (see `exercises/m1-foundations.md` E5–E8)

1. Author an OpenAPI 3.1 doc for incidents + alerts; validate it.
2. Generate a client from the spec and call the feature-001 server.
3. Implement cursor pagination on the collection endpoint.
4. Implement a token-bucket rate limiter middleware returning 429 + `Retry-After`.

## 18. Milestone exercises (M1 project)

- Write the canonical schema + one vendor→canonical transformation for the M1 mini-project.
- Add a CI check that fails on breaking OpenAPI diffs.

## 19. References (official)

- **OpenAPI Specification 3.1** — <https://spec.openapis.org/oas/v3.1.0>
- **JSON Schema** — <https://json-schema.org/specification>
- **AsyncAPI** — <https://www.asyncapi.com/docs/reference/specification/latest>
- **Protocol Buffers** — <https://protobuf.dev/>
- **gRPC docs** — <https://grpc.io/docs/>
- **GraphQL spec** — <https://spec.graphql.org/>
- **RFC 9110 §9/§15** (methods/status reused here) — <https://www.rfc-editor.org/rfc/rfc9110>

## 20. Revision notes (also `revisions/m1.md`)

- Spec-first: OpenAPI 3.1 + JSON Schema = describe + validate.
- Protocol pick: REST(public/cache) · gRPC(internal/typed/stream) · GraphQL(flexible query).
- Non-breaking = additive; breaking = remove/rename/retype → bump version.
- Pagination: cursor > offset at scale.
- Rate limit: token/leaky/window + 429/Retry-After.
- Retry: transient only, idempotent only, backoff+jitter, breaker+timeout.

---

## Recommended target level

**Advanced** (`learning_plan.md` L161, `init.md` L336) for OpenAPI/contracts/versioning/standardization mechanics; **Intermediate** for GraphQL/gRPC/AsyncAPI (`init.md` L897–L898). Depth here is high-leverage — W22 revisits standardization at architecture level.

## Completion criteria (Week 2)

- [ ] C1–C6 met.
- [ ] Exercises E5–E8 pass.
- [ ] Week-2 quiz ≥ 80%.
- [ ] Canonical schema + one transformation committed to M1 project.
