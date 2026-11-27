# architecture/ — Architecture Design Domain

> The capstone-thinking domain. It does not introduce new infrastructure — it applies **engineering rigor**
> to everything the other domains built: how to design a system deliberately, make it scale, keep it reliable
> and fast, document the decisions, and pick patterns that fit rather than patterns that impress.
>
> **Week:** W24 (M6 Security & Integration). **Level:** Advanced throughout.
> **Source specs:** feature-024. Every note follows [`../TOPIC-TEMPLATE.md`](../TOPIC-TEMPLATE.md).

This domain **composes** the others; it does not re-teach them. Where a note needs Kafka, service mesh, SLOs,
OpenAPI, or MCP, it links out to [[kafka]], [[service-mesh]], [[opentelemetry]], [[api-standardization]],
[[mcp-fundamentals]] rather than re-explaining them. The single running subject is the source's reference
**Unified Security Platform** (`docs/init.md` L12–L44), architected in [[unified-platform-design]].

---

## Notes in this domain

| # | Note | Covers | Week | Level |
| - | ---- | ------ | ---- | ----- |
| 1 | [[system-design]] | Requirements → quality attributes → decomposition → data flow → explicit trade-offs; C4 modelling | W24 | Advanced |
| 2 | [[scalability-reliability]] | Horizontal scale, partitioning, statelessness, redundancy/failover, graceful degradation, SLOs, capacity, failure modes | W24 | Advanced |
| 3 | [[design-patterns]] | Distributed + integration patterns (circuit breaker, bulkhead, saga, CQRS, adapter, ACL, facade, gateway) and the anti-patterns | W24 | Advanced |
| 4 | [[documentation-and-standards]] | Architecture docs, ADRs, diagrams-as-communication, diagrams-as-code, engineering standards | W24 | Advanced |

## Intra-domain topic flow

```mermaid
flowchart TD
    SD[system-design<br/>method · decomposition · trade-offs · C4] --> SR[scalability-reliability<br/>scale · redundancy · SLOs · failure modes]
    SD --> DP[design-patterns<br/>distributed + integration patterns]
    SR --> DP
    SD --> DOC[documentation-and-standards<br/>ADRs · diagrams-as-code · standards]
    SR --> DOC
    DP --> DOC
    DOC --> CAP([Capstone: full platform architecture])
    SR --> CAP
    DP --> CAP
```

## Where this domain sits

```mermaid
flowchart LR
    F[[distributed-systems]] --> ARCH
    PLAT[[unified-platform-design]] --> ARCH
    API[[api-standardization]] --> ARCH
    MCP[[mcp-fundamentals]] --> ARCH
    SIEM[[siem-fundamentals]] --> ARCH
    SEC[[threat-modeling-and-platform-security]] --> ARCH
    OBS[[opentelemetry]] --> ARCH
    ARCH{{architecture design<br/>W24}} --> CAP([Capstone])
```

Architecture design sits **on top of** every other domain. It takes the runtime ([[kubernetes]], [[service-mesh]],
[[api-gateways]]), the API contracts ([[api-standardization]], [[openapi-and-contracts]]), the agent surface
([[mcp-fundamentals]]), the detection plane ([[siem-fundamentals]], [[data-pipelines]]), the security posture
([[threat-modeling-and-platform-security]], [[rbac-abac-zerotrust]]) and the observability signals
([[opentelemetry]], [[telemetry-signals]]) — and asks the architect's questions: *is it deliberate, does it scale,
does it survive failure, is it fast enough, is it written down, and are the patterns fit-for-purpose?*

## Suggested reading order

1. [[system-design]] — the method: how to reason about a system before building it.
2. [[scalability-reliability]] — the quality attributes that decide whether the design survives production.
3. [[design-patterns]] — the reusable moves (and the anti-patterns to name and avoid).
4. [[documentation-and-standards]] — capture the decisions so others (and future-you) can build on them.

## What "done" looks like for this domain

- Produce a system-design doc for the Unified Security Platform: components, data flow, trust boundaries, trade-offs.
- Design one capability for 10× scale and defend the reliability + performance story with SLOs.
- Select patterns fit-for-purpose and name the anti-patterns you avoided and why.
- Deliver an ADR set + a C4-style diagram set that a new engineer can onboard from.

## References (official)

- Architecture Decision Records — <https://adr.github.io/>
- C4 model — <https://c4model.com/>
- Google SRE (SLOs / error budgets) — <https://sre.google/books/>
- Apache Kafka — <https://kafka.apache.org/documentation/> · Redis — <https://redis.io/docs/> · OpenTelemetry — <https://opentelemetry.io/docs/>
