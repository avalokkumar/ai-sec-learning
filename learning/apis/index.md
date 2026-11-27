# apis/ — API Engineering & Standardization

> **Domain:** apis
> **Weeks:** W2 (API Engineering) · W22 (API Standardization)
> **Level:** Advanced throughout
> **Source specs:** feature-002 (Week 2), feature-022 (Week 22)

The `apis/` domain turns "an API" into "a *standardizable* API": formal contracts you can validate, mock, generate clients from, diff for breaking changes, and version — then a **standardization layer** that collapses hundreds of heterogeneous vendor APIs into one unified model. This is a headline skill for the AI-Native Security Platform Engineer role: you cannot standardize what you cannot describe formally.

Prerequisites live in `foundations/`: [[http-and-rest]] and [[json-and-yaml]]. This domain feeds [[api-gateways]], [[mcp-fundamentals]], and [[unified-platform-design]].

---

## Notes in this domain

| Note | Covers | Level | Source |
| ---- | ------ | ----- | ------ |
| [[api-engineering]] | REST maturity, pagination, rate limiting, retries/backoff, webhooks, idempotency | Advanced | feature-002 |
| [[openapi-and-contracts]] | OpenAPI 3.1, JSON Schema, contract-first, codegen, mock/contract testing | Advanced | feature-002 |
| [[grpc-and-graphql]] | gRPC + Protobuf, GraphQL, AsyncAPI; when to use vs REST (tradeoffs) | Advanced | feature-002 |
| [[versioning-and-compatibility]] | Versioning strategies, backward/forward compat, deprecation | Advanced | feature-002 |
| [[api-standardization]] | Unified schemas, transformations, adapters, integration patterns at scale | Advanced | feature-022 |

---

## Intra-domain topic flow

```mermaid
flowchart TD
    HTTP[[http-and-rest]] --> APIE
    JSON[[json-and-yaml]] --> APIE

    APIE[api-engineering<br/>REST · pagination · rate limit · retries · webhooks · idempotency] --> OAPI
    APIE --> GRPC

    OAPI[openapi-and-contracts<br/>OpenAPI 3.1 · JSON Schema · contract-first · codegen]
    GRPC[grpc-and-graphql<br/>gRPC/Protobuf · GraphQL · AsyncAPI]

    OAPI --> VER[versioning-and-compatibility<br/>strategies · compat rules · deprecation]
    GRPC --> VER

    OAPI --> STD
    GRPC --> STD
    VER --> STD[api-standardization<br/>unified schemas · adapters · ACL · transformations]

    STD --> GW[[api-gateways]]
    STD --> MCP[[mcp-fundamentals]]
    STD --> UPD[[unified-platform-design]]
```

## Suggested reading order

1. [[api-engineering]] — the mechanics every large integration surface needs.
2. [[openapi-and-contracts]] — describe the API formally (the prerequisite for standardizing).
3. [[grpc-and-graphql]] — pick the right protocol by tradeoff, not fashion.
4. [[versioning-and-compatibility]] — evolve without breaking consumers.
5. [[api-standardization]] — the W22 advanced revisit: one model, hundreds of adapters.

## What "done" looks like for this domain

- Author a valid OpenAPI 3.1 document; generate a client; contract-test it.
- Choose REST / gRPC / GraphQL with a defensible decision matrix.
- Classify a change as backward-compatible or breaking and version accordingly.
- Design a unified `Alert`/`Ticket` model with 3+ vendor adapters and an anti-corruption layer.
