# OpenAPI & Contracts

> **Domain:** apis
> **Target level:** Advanced
> **Source specs:** feature-002 (Week 2) — planning/ai-native-security-platform-engineer/features/feature-002-api-engineering.md
> **Prerequisites:** [[api-engineering]], [[json-and-yaml]], [[http-and-rest]]
> **Feeds into:** [[versioning-and-compatibility]], [[api-standardization]], [[grpc-and-graphql]]

---

## 1. Introduction

An **API contract** is a machine-readable description of an HTTP API — its paths, operations, parameters, payloads, and errors — precise enough that tools can validate requests, generate clients and servers, mock responses, and diff two versions for breaking changes. **OpenAPI** (formerly Swagger) is the dominant contract language for REST/HTTP APIs; **JSON Schema** is the vocabulary it uses to describe payloads. Together they turn "an endpoint you call" into "a spec you build against."

## 2. Learning objectives

- Author a valid **OpenAPI 3.1** document for a multi-resource API (paths, operations, parameters, `components/schemas`, security schemes).
- Use **JSON Schema** to constrain payloads (types, `required`, `enum`, nullability via type arrays) and explain why OAS 3.1 aligns with it.
- Practice **contract-first** design: treat the spec as the source of truth, not code annotations after the fact.
- Drive **codegen** (client SDKs + server stubs), **mock servers**, and **contract tests** from the spec.
- Wire a **CI compatibility gate** that diffs a new spec against the old and fails the build on an unversioned breaking change.

## 3. Why this topic exists

You cannot standardize what you cannot describe formally ([[api-standardization]]). Informal endpoints drift: docs lie, clients hand-roll payloads, breaking changes ship silently. A formal contract makes the API a **testable, diffable artifact** — one spec feeds documentation, SDKs, mock servers, gateway config, and CI gates, so hundreds of integrations can be described uniformly instead of each being a bespoke reverse-engineering effort.

## 4. Industry adoption

OpenAPI is the lingua franca of public REST APIs and the standard import format for API gateways (Kong, APISIX — [[api-gateways]]). Kubernetes publishes an OpenAPI document for its API surface. Stripe, GitHub (REST v3), and most SaaS vendors ship OpenAPI docs that drive their SDKs and reference docs. **Swagger UI** and Redoc render specs into interactive documentation. **OpenAPI Generator** produces clients/servers in dozens of languages. **AsyncAPI** (see [[grpc-and-graphql]]) is the sibling spec for event-driven/messaging APIs.

## 5. Architecture overview

The spec is the hub; everything else is generated or validated against it.

```mermaid
flowchart TD
    SPEC[OpenAPI 3.1 document<br/>the source of truth]
    SPEC --> GEN_S[codegen: server stubs]
    SPEC --> GEN_C[codegen: client SDKs]
    SPEC --> MOCK[mock server]
    SPEC --> DOCS[Swagger UI / Redoc docs]
    SPEC --> GW[gateway import<br/>routes, rate limits, authz]
    GEN_S --> IMPL[implement handlers]
    IMPL --> CT[contract tests<br/>schemathesis / Pact-style]
    SPEC --> CT
    CT -->|conformance verified| SHIP[ship]
```

**Prose:** In a **contract-first** flow you write the OpenAPI document first, generate server stubs and client SDKs from it, implement the handlers behind the stubs, then run contract tests that assert the running service conforms to the spec. The same document imports into a gateway and renders as docs — one artifact, many consumers.

## 6. Core concepts

### 6.1 OpenAPI document structure

A YAML/JSON document with these top-level objects:

- `openapi` — spec version string (`3.1.0`).
- `info` — title, `version` (the API's version, distinct from the spec version).
- `servers` — base URLs.
- `paths` — URL templates → operations (`get`, `post`, …), each with `parameters`, `requestBody`, `responses`.
- `components` — reusable `schemas`, `parameters`, `responses`, `securitySchemes`, referenced via `$ref`.
- `security` — which security schemes apply.

### 6.2 JSON Schema alignment

OAS 3.1 uses **JSON Schema** as its schema object — a full, standards-compliant dialect, not a subset. Payload shapes are described with `type`, `properties`, `required`, `enum`, `format`, and constraints (`minimum`, `maxLength`, `pattern`). **Nullability** is expressed with a type array: `type: [string, "null"]` (3.1) rather than 3.0's `nullable: true`. This alignment means the same schema validates payloads at runtime and describes them in the contract — the backbone of payload validation and [[api-standardization]].

### 6.3 Contract-first / design-first

The spec is written and reviewed **before** implementation; it is the source of truth. Contrast with **code-first**, where annotations in handler code generate a spec after the fact (spec lags reality, drifts, and encodes implementation leaks). Contract-first lets front-end/back-end/consumer teams work in parallel against a stable agreed shape.

### 6.4 Codegen

**OpenAPI Generator** reads the document and emits **client SDKs** (typed request/response models per language) and **server stubs** (routing + request validation scaffolding you fill in). Regenerate on spec change so clients and servers never drift from the contract.

### 6.5 Mock servers

A mock server serves example/spec-conformant responses directly from the document — consumers integrate before the real service exists.

### 6.6 Contract testing

**Schemathesis** generates requests from the spec and asserts responses conform (property-based fuzzing of the contract). **Pact-style** consumer-driven tests capture consumer expectations and verify the provider honors them. Run in CI so nonconformance fails the build.

### 6.7 CI compatibility gate

Diff the proposed spec against the baseline; classify changes as additive (safe) or breaking; fail the build on a breaking change unless the API `version` was bumped. See [[versioning-and-compatibility]] for the classification rules.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| OpenAPI (OAS) | Spec language for describing HTTP/REST APIs (formerly Swagger). |
| Swagger | Original name; now the tooling brand (Swagger UI, Swagger Editor). |
| JSON Schema | Vocabulary to validate JSON structure/types/constraints; OAS 3.1's schema dialect. |
| `components` | Reusable objects (schemas, params, responses, security) referenced by `$ref`. |
| `$ref` | JSON Reference pointer to a reusable component. |
| Contract-first | Author the spec before code; spec is source of truth. |
| Codegen | Generating clients/servers from the spec (OpenAPI Generator). |
| Mock server | Server that returns spec-conformant responses without real logic. |
| Contract test | Test asserting a running service conforms to its spec. |
| Compatibility gate | CI check that fails on unversioned breaking spec changes. |
| Security scheme | Declared auth mechanism (`http`, `oauth2`, `apiKey`, `openIdConnect`). |

## 8. Dependencies

Builds on HTTP semantics and JSON/YAML; feeds versioning, standardization, and gateway config.

```mermaid
flowchart LR
    HTTP[[http-and-rest]] --> OAPI[openapi-and-contracts]
    JSON[[json-and-yaml]] --> OAPI
    APIE[[api-engineering]] --> OAPI
    OAPI --> VER[[versioning-and-compatibility]]
    OAPI --> STD[[api-standardization]]
    OAPI --> GW[[api-gateways]]
    OAPI -. schema validation as defense .-> SEC[[owasp-and-api-security]]
```

Builds on: [[http-and-rest]] (methods, status codes, content negotiation), [[json-and-yaml]] (document format), [[api-engineering]] (pagination, rate limits, errors the spec describes). Depended on by: [[versioning-and-compatibility]], [[api-standardization]], [[api-gateways]].

## 9. Design principles

- **Spec is the source of truth** — design-first, not annotations bolted on later.
- **Reuse via `components/schemas`** — DRY schemas, single definition per resource.
- **Validate at the edge** — reject non-conformant payloads early against the schema.
- **One document, many outputs** — docs, SDKs, mocks, gateway config, CI gates all derive from it.
- **Version explicitly** — the `info.version` and the compatibility gate keep evolution honest.
- **Shared error envelope** — one error schema `$ref`'d across all operations.

## 10. Real-world examples

- **Kubernetes** publishes an OpenAPI document describing its entire API surface; `kubectl` and client libraries build against it.
- **Stripe** ships an OpenAPI spec that drives its SDKs and famed versioned docs.
- **GitHub REST v3** provides an OpenAPI description consumed by Octokit generators.
- **Kong / APISIX** import OpenAPI to configure routes, request validation, and rate limits.

## 11. Best practices

- Use **OAS 3.1 + JSON Schema**; keep every resource in `components/schemas` and `$ref` it.
- Define a **shared error schema** and reference it from all error responses.
- Describe **pagination** (cursor/limit params), **rate-limit** responses (`429`), and headers in the spec, not just prose ([[api-engineering]]).
- Generate clients/servers from the spec; never hand-write payload models.
- Run **contract tests** (schemathesis/Pact-style) and a **compatibility diff gate** in CI.
- Keep examples in the spec so the mock server and docs are realistic.

## 12. Security considerations

- Schema validation is a **defense**: enforcing `type`, `maxLength`, `pattern`, and rejecting unknown fields blocks injection and oversized payloads (OWASP API #8 — [[owasp-and-api-security]]).
- Declare **security schemes** (`oauth2`, `bearer`, `mTLS` via `http`) in `components/securitySchemes` and apply them per operation.
- Don't leak internal fields — the canonical response schema is the allow-list; extra fields should not appear.
- A spec is public documentation of your attack surface; don't expose internal-only operations in the published document.

## 13. Performance considerations

- Validation cost scales with schema depth/size — **precompile** schemas (compiled validators) on hot paths rather than re-parsing per request.
- Generated clients avoid ad-hoc serialization bugs and let you batch/paginate correctly.
- Large `components` trees with deep `$ref` chains slow tooling; keep schemas flat where practical.
- Mock servers offload integration testing from the real backend during development.

## 14. Common mistakes

- **Code-first drift** — generating the spec from annotations after the fact, so the contract lags reality.
- Using `nullable: true` in a 3.1 document (that's 3.0); use `type: [string, "null"]`.
- Duplicating schemas inline instead of `$ref`-ing `components/schemas`.
- Omitting error responses (`4xx`/`429`) so clients can't generate proper handling.
- No CI diff gate — breaking changes ship silently.
- Treating the `info.version` bump as optional when making breaking changes.

## 15. Practical implementations

**OpenAPI 3.1 — two-resource API (incidents + alerts), cursor pagination, shared error + page schemas:**

```yaml
openapi: 3.1.0
info: { title: Incidents API, version: "1.0.0" }
servers: [{ url: https://api.example.com }]
paths:
  /v1/incidents:
    get:
      operationId: listIncidents
      parameters:
        - { name: cursor, in: query, schema: { type: string } }
        - { name: limit, in: query, schema: { type: integer, maximum: 100, default: 20 } }
      responses:
        "200":
          content:
            application/json:
              schema: { $ref: "#/components/schemas/IncidentPage" }
        "429":
          description: Too Many Requests
          content:
            application/json:
              schema: { $ref: "#/components/schemas/Error" }
  /v1/alerts:
    get:
      operationId: listAlerts
      responses:
        "200":
          content:
            application/json:
              schema:
                type: array
                items: { $ref: "#/components/schemas/Alert" }
components:
  securitySchemes:
    bearerAuth: { type: http, scheme: bearer, bearerFormat: JWT }
  schemas:
    Incident:
      type: object
      required: [id, title, severity]
      properties:
        id: { type: integer }
        title: { type: string, maxLength: 200 }
        severity: { type: string, enum: [low, medium, high, critical] }
    Alert:
      type: object
      required: [id, source]
      properties:
        id: { type: integer }
        source: { type: string }
    IncidentPage:
      type: object
      properties:
        items: { type: array, items: { $ref: "#/components/schemas/Incident" } }
        next_cursor: { type: [string, "null"] }   # nullable via type array (3.1)
    Error:
      type: object
      required: [code, message]
      properties:
        code: { type: string }
        message: { type: string }
security:
  - bearerAuth: []
```

**Standalone JSON Schema (same `Incident` shape, reusable for runtime validation):**

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "required": ["id", "title", "severity"],
  "properties": {
    "id": { "type": "integer" },
    "title": { "type": "string", "maxLength": 200 },
    "severity": { "type": "string", "enum": ["low", "medium", "high", "critical"] }
  },
  "additionalProperties": false
}
```

**Codegen (OpenAPI Generator CLI):**

```bash
# client SDK
openapi-generator-cli generate -i openapi.yaml -g python -o ./client
# server stubs
openapi-generator-cli generate -i openapi.yaml -g python-flask -o ./server
```

**CI compatibility gate:**

```mermaid
flowchart LR
    PR[PR: changed openapi.yaml] --> DIFF[diff vs baseline spec]
    DIFF --> CLASS{breaking change?}
    CLASS -->|no / additive| PASS[pass]
    CLASS -->|yes| VER{info.version bumped?}
    VER -->|yes| PASS
    VER -->|no| FAIL[fail build]
```

## 16. Hands-on exercises

From `planning/ai-native-security-platform-engineer/exercises/m1-foundations.md` (E5–E8):

1. **Author** a valid OpenAPI 3.1 document for incidents + alerts (two resources); validate it with a linter/validator.
2. **Generate** a client from the spec and call the feature-001 server.
3. Add **cursor pagination** to the collection endpoint in the spec and regenerate.
4. Describe the **`429`** rate-limit response with the shared `Error` schema.

**Micro-drills:**

- Convert a 3.0 `nullable: true` field to the 3.1 type-array form.
- Extract an inline schema into `components/schemas` and `$ref` it from two operations.
- Write a schemathesis run against a mock server and read the conformance report.

## 17. Revision notes

- OpenAPI 3.1 describes HTTP APIs; **JSON Schema** describes payloads and 3.1 uses it natively.
- Structure: `info` · `paths`→operations→(`parameters`, `requestBody`, `responses`) · `components` (`$ref` reuse) · `securitySchemes`.
- Nullable in 3.1 = `type: [string, "null"]`, not `nullable: true`.
- **Contract-first**: spec is source of truth → codegen (clients + server stubs), mocks, docs, gateway import, contract tests.
- CI: diff spec vs baseline → fail on breaking change unless `version` bumped.
- Schema validation = payload-injection defense.

## 18. Interview questions

1. What changed between OAS 3.0 and 3.1, and why does JSON Schema alignment matter?
2. Contract-first vs code-first — tradeoffs, and how each affects drift.
3. How do you express a nullable field in OAS 3.1? Why not `nullable: true`?
4. What is the role of `components/schemas` and `$ref`, and what do they buy you?
5. How would you design a CI gate that blocks breaking API changes?
6. How does schema validation function as a security control?
7. What can you generate from a single OpenAPI document, and how does that reduce integration cost across many APIs?
8. Contract testing (schemathesis vs Pact-style) — what does each verify?

## 19. References

- **OpenAPI Specification 3.1.0** — <https://spec.openapis.org/oas/v3.1.0>
- **JSON Schema Specification** — <https://json-schema.org/specification>
- **RFC 9110 (HTTP Semantics)** — <https://www.rfc-editor.org/rfc/rfc9110> (methods/status codes the spec describes)

## 20. Completion criteria

- [ ] **C1 (feature-002):** wrote a valid OpenAPI 3.1 document for a **two-resource** API (incidents + alerts), validated by a linter.
- [ ] Payloads defined in `components/schemas` and reused via `$ref`, including a shared error schema.
- [ ] Nullable expressed correctly with a type array; `enum` and constraints applied.
- [ ] Generated a client SDK (and/or server stub) from the spec with OpenAPI Generator.
- [ ] Ran a contract test against a mock or real server.
- [ ] Understand and can implement a CI compatibility gate that fails on unversioned breaking changes.
