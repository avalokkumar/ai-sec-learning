# gRPC & GraphQL — Alternative API Protocols and When to Use Them

> **Domain:** apis
> **Target level:** Advanced
> **Source specs:** feature-002 (Week 2) — planning/ai-native-security-platform-engineer/features/feature-002-api-engineering.md
> **Prerequisites:** [[api-engineering]], [[http-and-rest]], [[openapi-and-contracts]]
> **Feeds into:** [[versioning-and-compatibility]], [[api-standardization]]

---

## 1. Introduction

REST is not the only contract shape. **gRPC** (Protobuf over HTTP/2) gives typed, binary, streaming RPC for internal service-to-service traffic. **GraphQL** gives clients a single endpoint where they declare exactly the shape they want, killing over/under-fetching. **AsyncAPI** describes event-driven/messaging surfaces (Kafka topics, webhooks) the way [[openapi-and-contracts|OpenAPI]] describes request/response HTTP. This note's central job: choose between REST, gRPC, and GraphQL **by tradeoff, not fashion**.

## 2. Learning objectives

- Explain gRPC = Protocol Buffers + HTTP/2, and its four call types (unary, server-streaming, client-streaming, bidi).
- Write a `.proto` message + service and explain why **field numbers are the wire-compatibility contract**.
- Explain GraphQL's single-endpoint/client-specified-query model, the N+1 problem, and dataloader batching.
- Describe AsyncAPI's role for event/messaging contracts feeding [[kafka]] / [[data-pipelines]].
- Produce a **REST vs gRPC vs GraphQL decision matrix** and defend a choice for a given use case.

## 3. Why this topic exists

REST/JSON is human-readable and cache-friendly but verbose, weakly typed on the wire, and awkward for streaming or for clients with wildly different data needs. Two problems recur: (1) internal microservices need **low latency, strong typing, and streaming** — gRPC; (2) client UIs need **flexible, single-round-trip fetches** across many resources — GraphQL. Event pipelines need contracts too, but request/response specs don't fit pub/sub — AsyncAPI. Knowing which to reach for is a core API-engineering judgment.

## 4. Industry adoption

- **gRPC** — dominates internal service-to-service at scale; Kubernetes uses Protobuf internally, publishes OpenAPI for external clients.
- **GraphQL** — aggregation/BFF layers; GitHub's v4 API runs GraphQL beside its REST v3.
- **AsyncAPI** — documents Kafka topics and webhook streams; directly relevant to SIEM ingest pipelines (M4).

## 5. Architecture overview

**gRPC over HTTP/2** — a single connection multiplexes many streams; Protobuf frames are binary. Four call types:

```mermaid
sequenceDiagram
    participant C as Client stub
    participant H as HTTP/2 conn (multiplexed streams)
    participant S as Server impl

    Note over C,S: Unary — 1 req / 1 resp
    C->>H: GetIncident(id)
    H->>S: stream 1
    S-->>C: Incident

    Note over C,S: Server-streaming — 1 req / N resp
    C->>S: WatchIncidents(filter)
    S-->>C: Incident (stream…)
    S-->>C: Incident (stream…)

    Note over C,S: Client-streaming — N req / 1 resp
    C->>S: ReportEvents(e1)
    C->>S: ReportEvents(e2)
    S-->>C: Summary

    Note over C,S: Bidi-streaming — N req / N resp
    C->>S: Chat(msg)
    S-->>C: Chat(msg)
```

**GraphQL request resolution** — one endpoint; the query tree drives resolver calls. Naïve resolvers cause N+1; a dataloader batches keys into one backend call:

```mermaid
flowchart TD
    Q[Single POST /graphql<br/>client-specified query] --> P[Parse + validate against schema]
    P --> R[Resolve query tree]
    R --> R1[incidents resolver]
    R1 --> R2["assignee resolver (per incident)"]
    R2 -. "N+1: 1 call per incident" .-> DB[(Data source)]
    R2 --> DL[DataLoader batches keys]
    DL -- "1 batched call" --> DB
```

**AsyncAPI pub/sub** — describes channels/messages instead of paths/operations:

```mermaid
flowchart LR
    PUB[Producer] -->|publish| CH["Channel: incidents.created"]
    CH -->|subscribe| SUB1[SIEM ingest]
    CH -->|subscribe| SUB2[Alerting]
    CH -.described by.-> SPEC[AsyncAPI doc]
```

## 6. Core concepts

### 6.1 Protocol Buffers (Protobuf)

Schema-first IDL in a `.proto` file: compact **binary** encoding, strong static typing, code generation for many languages. Field **numbers** — not names — are serialized on the wire, so they are the compatibility contract (see [[versioning-and-compatibility]]). Open-sourced by Google 2008.

### 6.2 gRPC

RPC framework over **HTTP/2** (multiplexing, header compression, bidirectional streams). Contracts are `.proto` services; `protoc` generates client stubs + server skeletons. Four call types as diagrammed. Best fit: **internal, high-throughput, low-latency, strongly-typed** service-to-service. Released 2015.

### 6.3 GraphQL

Single endpoint; client sends a **query** selecting exactly the fields it needs — eliminating over-fetching (too much data) and under-fetching (too many round trips). Strong type system expressed in **SDL** (Schema Definition Language). Costs: HTTP caching is harder (everything is one POST), the **N+1 resolver problem**, and unbounded query cost — mitigate with **dataloaders** and **query depth/cost limits**. Open-sourced by Facebook 2015.

### 6.4 AsyncAPI

The "OpenAPI for event-driven/messaging" (2017). Describes **channels**, **messages**, and **operations** (publish/subscribe) for Kafka, MQTT, webhooks. Lets you generate docs/validators for the streaming side of a platform. Feeds [[kafka]] and [[data-pipelines]].

### 6.5 Decision matrix — REST vs gRPC vs GraphQL

| Axis | REST | gRPC | GraphQL |
| --- | --- | --- | --- |
| Transport | HTTP/1.1 or 2 | **HTTP/2** (required) | HTTP (single POST) |
| Payload / encoding | JSON (text) | **Protobuf (binary)** | JSON (text) |
| Typing | Optional ([[openapi-and-contracts|OpenAPI]]) | **Strong** (`.proto`) | **Strong** (SDL) |
| Streaming | Limited (SSE/chunked) | **Native, 4 modes** | Subscriptions (add-on) |
| Caching | **Easy** (HTTP/URL/ETag) | Hard | Hard (one endpoint) |
| Browser support | **Native** | Needs gRPC-Web proxy | **Native** |
| Fetch flexibility | Fixed per endpoint | Fixed per method | **Client-specified** |
| Tooling | Huge, mature | protoc/codegen | Introspection, playground |
| Best-fit use case | **Public, cacheable, debuggable** APIs | **Internal**, high-throughput, typed, streaming | **Aggregation/BFF**, varied client needs |

## 7. Important terminologies

| Term | Meaning |
| --- | --- |
| IDL | Interface Definition Language (`.proto`, SDL) — the contract source. |
| Stub / skeleton | Generated client / server code from the IDL. |
| Field number | Integer tag serialized on the Protobuf wire; the compat key. |
| Unary / streaming | gRPC call shapes: 1:1, 1:N, N:1, N:N. |
| Resolver | GraphQL function that fetches a field's value. |
| N+1 problem | 1 parent query triggering N child queries. |
| DataLoader | Batches + caches resolver keys into one backend call. |
| Query cost/depth limit | Guardrail bounding a GraphQL query's expense. |
| Channel | AsyncAPI's pub/sub topic abstraction. |

## 8. Dependencies

Builds on [[http-and-rest]] (HTTP/2 for gRPC), [[api-engineering]], and [[openapi-and-contracts]] (contract-first mindset). Depended on by [[versioning-and-compatibility]] (Protobuf/SDL evolution rules) and [[api-standardization]] (adapters may speak gRPC/GraphQL under one unified model). Relates to [[mcp-fundamentals]] (typed tool contracts).

```mermaid
flowchart LR
    HTTP[http-and-rest] --> G[grpc-and-graphql]
    APIE[api-engineering] --> G
    OAPI[openapi-and-contracts] --> G
    G --> VER[versioning-and-compatibility]
    G --> STD[api-standardization]
    G -.-> KAFKA[kafka]
```

## 9. Design principles

- **Contract-first** — write the `.proto`/SDL/AsyncAPI doc before code; generate from it.
- **Pick the protocol per boundary** — gRPC inside, REST/GraphQL at the public edge; one product can use all three.
- **Never reuse or renumber Protobuf field numbers** — that is the wire contract.
- **Bound every GraphQL query** — depth + cost limits are mandatory, not optional.
- **Batch, don't loop** — dataloaders for any 1:N resolver.

## 10. Real-world examples

- **GitHub** — REST v3 and GraphQL v4 side by side; clients pick per need.
- **Kubernetes** — Protobuf on the internal wire, OpenAPI published for external clients.
- **SIEM ingest** — AsyncAPI documents the `incidents.created` Kafka topic consumed by detection ([[data-pipelines]]).

## 11. Best practices

- gRPC: keep `.proto` in a shared registry; version packages (`incidents.v1`); use `reserved` for retired fields.
- GraphQL: persist/allow-list queries in production; enforce depth + cost limits; dataloaders everywhere.
- Use gRPC streaming for high-volume telemetry rather than polling REST.
- Document event topics with AsyncAPI so pipelines have a real contract.
- Apply authz at the **method** (gRPC), **field/resolver** (GraphQL), and **endpoint** (REST) level — see [[owasp-and-api-security]].

## 12. Security considerations

- gRPC and GraphQL need their **own authz** — per-method for gRPC, per-field/per-resolver for GraphQL; REST-level checks don't transfer ([[owasp-and-api-security]]).
- GraphQL introspection + unbounded queries are a DoS/enumeration surface: disable introspection or gate it, enforce cost limits.
- Protobuf is binary, not encrypted — always run gRPC over TLS.
- Validate all inputs regardless of protocol; strong typing is not input validation.

## 13. Performance considerations

- gRPC/Protobuf: smaller payloads + HTTP/2 multiplexing → lower latency for chatty internal calls; ideal for fan-out.
- GraphQL: one round trip for a whole view, but watch N+1 — dataloaders collapse it; cache is harder than REST.
- REST/JSON: easiest to cache (URL + ETag/Cache-Control) and debug; verbose on the wire.
- Streaming (gRPC) beats polling for continuous data.

## 14. Common mistakes

- Renumbering or reusing Protobuf field numbers → silent wire corruption across versions.
- Shipping GraphQL with no depth/cost limit and introspection open → DoS.
- N+1 resolvers with no dataloader → database meltdown.
- Choosing gRPC for a public, browser-facing API (no native browser support without gRPC-Web).
- Treating strong typing as a substitute for input validation/authz.

## 15. Practical implementations

**Protobuf service (proto3):**

```proto
syntax = "proto3";
package incidents.v1;

message Incident {
  int64  id       = 1;   // field numbers are the compatibility contract —
  string title    = 2;   // never reuse or renumber them; add new fields with new numbers
  string severity = 3;
}
message GetIncidentRequest  { int64 id = 1; }
message WatchIncidentsRequest { string severity = 1; }

service Incidents {
  rpc GetIncident(GetIncidentRequest) returns (Incident);              // unary
  rpc WatchIncidents(WatchIncidentsRequest) returns (stream Incident); // server-streaming
}
```

**GraphQL SDL:**

```graphql
type Incident {
  id: ID!
  title: String!
  severity: Severity!
  assignee: User          # resolved per-incident → dataloader-batch this
}
enum Severity { LOW MEDIUM HIGH CRITICAL }

type Query {
  incidents(limit: Int = 20): [Incident!]!
  incident(id: ID!): Incident
}
schema { query: Query }
```

**AsyncAPI (excerpt, YAML):**

```yaml
asyncapi: 3.0.0
info: { title: Incidents Events, version: "1.0.0" }
channels:
  incidentsCreated:
    address: incidents.created
    messages:
      incident:
        payload:
          type: object
          properties:
            id:       { type: integer }
            severity: { type: string, enum: [low, medium, high, critical] }
operations:
  onIncidentCreated:
    action: receive
    channel: { $ref: "#/channels/incidentsCreated" }
```

## 16. Hands-on exercises

Source: `planning/ai-native-security-platform-engineer/exercises/m1-foundations.md` (E5–E8).

- **C3 drill:** Define a Protobuf `Incident` message + `Incidents` service with one unary and one server-streaming rpc; run `protoc`, inspect the generated stub, and compare encoded byte size vs the equivalent JSON.
- Write a GraphQL SDL for incidents + alerts; add an `assignee` field and implement a dataloader to defeat N+1.
- Author an AsyncAPI doc for an `incidents.created` topic; validate it.
- Micro-drill: given a `.proto`, add a field non-breakingly (new number) and remove one using `reserved`.

## 17. Revision notes

- gRPC = Protobuf + HTTP/2; 4 calls: unary, server-stream, client-stream, bidi.
- Protobuf: binary, schema-first, **field numbers = wire contract** (never reuse/renumber).
- GraphQL: single endpoint, client-specified query; kills over/under-fetch; costs = caching hard, N+1, unbounded cost → dataloaders + depth/cost limits.
- AsyncAPI = OpenAPI for events/messaging (Kafka/webhooks).
- Choose: REST = public/cacheable/debuggable · gRPC = internal/typed/streaming · GraphQL = flexible aggregation.

## 18. Interview questions

1. REST vs gRPC vs GraphQL — when each, and why? Walk the decision matrix.
2. How does Protobuf keep wire compatibility as schemas evolve? Why field numbers, not names?
3. Explain the four gRPC call types and a use case for each.
4. What is the N+1 problem in GraphQL and how do dataloaders fix it?
5. Why is caching harder in GraphQL than REST, and how do teams cope?
6. How do you bound a malicious/expensive GraphQL query?
7. Where does authz live for gRPC vs GraphQL vs REST?
8. When would you document a surface with AsyncAPI instead of OpenAPI?

## 19. References

- **Protocol Buffers** — https://protobuf.dev/
- **gRPC docs** — https://grpc.io/docs/
- **GraphQL spec** — https://spec.graphql.org/
- **AsyncAPI spec** — https://www.asyncapi.com/docs/reference/specification/latest

## 20. Completion criteria

- [ ] **C2:** Produce the REST vs gRPC vs GraphQL decision matrix and defend a protocol choice for a given scenario.
- [ ] **C3:** Define a Protobuf message + service; explain wire efficiency (binary encoding + field numbers) vs JSON.
- [ ] Explain all four gRPC call types with use cases.
- [ ] Explain and mitigate the GraphQL N+1 problem (dataloader) and unbounded-query risk (depth/cost limits).
- [ ] Explain AsyncAPI's role for event/messaging contracts feeding [[kafka]]/[[data-pipelines]].
