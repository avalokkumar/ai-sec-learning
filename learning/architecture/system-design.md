# System Design for the Unified Security Platform

> **Domain:** architecture
> **Target level:** Advanced (source: feature-024, M6; W24 level treated Advanced per `init.md` L894–L895)
> **Source specs:** feature-024 (Week 24) — planning/ai-native-security-platform-engineer/features/feature-024-architecture-design.md
> **Prerequisites:** [[distributed-systems]], [[unified-platform-design]], [[api-standardization]], [[mcp-security]], [[siem-fundamentals]]
> **Feeds into:** [[scalability-reliability]], [[design-patterns]], [[documentation-and-standards]]

---

## 1. Introduction

System design is the discipline of turning requirements and **quality attributes** (scale, reliability, latency, security, cost) into a deliberate decomposition of components, data flows, and trust boundaries — with every non-obvious choice recorded as a trade-off. This domain **composes** the rest of the platform: it does not re-teach [[kafka]], [[service-mesh]], or [[oauth2-and-oidc]] — it decides *how they fit together* to make the source's reference **Unified Security Platform** (`docs/init.md` L12–L44) sound. The single running subject throughout is that platform.

## 2. Learning objectives

- Turn requirements + quality attributes into a component decomposition with explicit contracts.
- Map data flow and trust boundaries end-to-end across the Unified Security Platform.
- Make trade-offs explicit (sync vs async, consistency vs availability, build vs buy) and record them.
- Model the system at C4 levels (context → container → component) with diagrams-as-code.
- Right-size: choose the simplest architecture that meets the quality attributes.

## 3. Why this topic exists

A platform fronting hundreds of integrations, streaming logs, and serving AI agents is a distributed system under real pressure: partial failure, scale, latency, and multi-tenant isolation. Absent deliberate design, feature-completeness still yields something fragile and unmaintainable. System design forces the architect to name the quality attributes first, decompose against them, and choose trade-offs *on purpose* — the operationalization of *"reason about distributed systems and cloud-native concerns rather than only application development"* (`init.md` L1031).

## 4. Industry adoption

The method is universal; the vocabulary here is the C4 model (Simon Brown) for structure and ADRs (Michael Nygard) for decisions — both standard in cloud-native shops. The concrete building blocks are the source's own stack: [[api-gateways]] (Kong/APISIX/Envoy), [[kafka]] for async, [[service-mesh]] (Istio) for east-west traffic, [[opentelemetry]] for signals. Amazon's "working-backwards" and Google's design-doc culture are the same requirements-first discipline.

## 5. Architecture overview

The target **Unified Security Platform** (`docs/init.md` L12–L44) — the reference system every note in this domain architects:

```mermaid
flowchart TD
    U[Users] --> AG[AI Agents]
    AG --> MC[MCP Client / Host]
    MC --> MP[MCP Protocol]
    MP --> SA[Standardized APIs]
    SA --> GW[API Gateway]
    GW --> SIEM[SIEM]
    GW --> TOOLS[Tools]
    GW --> LLMS[LLMs]

    SIEM --> SL[Logs] --> SK[Kafka] --> SC[Cribl] --> SO[OpenTelemetry] --> ST[(Storage)]
    TOOLS --> TA[APIs] --> TR[REST] --> TG[GraphQL] --> TAU[OAuth]
    LLMS --> LA[Agents] --> LR[RAG] --> LM[Memory] --> LV[(Vector DB)]

    TAU --> SEC[Security]
    ST --> SEC
    LV --> SEC
    SEC --> OBS[Observability] --> CLD[Cloud]
```

The architect's job is to read this top-to-bottom as a **request path** (agent → MCP → standardized API → gateway → capability) and cross-cut it with the quality attributes: where does it scale ([[scalability-reliability]]), where does it fail, where is the trust boundary ([[mcp-security]], [[oauth2-and-oidc]]), and what is written down ([[documentation-and-standards]]).

## 6. Core concepts

### 6.1 Requirements → quality attributes

Start with functional requirements (*what it does*) and, crucially, the **quality attributes** (*how well*): throughput, p99 latency budget, availability target (SLO), consistency needs, security/isolation, and cost ceiling. These attributes — not features — drive the structure. Write them down before drawing boxes.

### 6.2 Decomposition

Split into components with a **single clear responsibility** and an explicit contract ([[openapi-and-contracts]], [[api-standardization]]). Group by change-rate and blast radius, not by layer. Not every component is a microservice — right-size. On the reference platform the natural seams are: gateway, the [[mcp-fundamentals]] surface, the standardization layer, per-capability services (SIEM query, tools, LLM), and the ingestion pipeline.

### 6.3 Data flow & trust boundaries

Trace every request and every data item across components. Mark the **trust boundaries** — where identity is (re)established, where authz is enforced, where tenant isolation must hold ([[rbac-abac-zerotrust]], [[mcp-security]]). A data-flow diagram doubles as a threat-model surface ([[threat-modeling-and-platform-security]]).

### 6.4 Trade-off analysis

| Axis | Choice A | Choice B | Decide by |
| ---- | -------- | -------- | --------- |
| Coupling | Synchronous call | Async via [[kafka]] | Spikiness, independent scaling, latency budget |
| Consistency | Strong | Eventual | Correctness need vs availability (CAP) |
| Delivery | Build | Buy/adopt (Cribl, Istio) | Differentiation vs undifferentiated heavy lifting |
| State | Stateful service | Stateless + external store | Scalability, failover ([[scalability-reliability]]) |
| Data | Shared DB | Service-owned store | Blast radius, autonomy |

Every row that isn't obvious becomes an ADR ([[documentation-and-standards]]).

### 6.5 C4 modelling

Design at four zoom levels: **Context** (system + external actors/systems), **Container** (deployable units — gateway, services, Kafka, stores), **Component** (inside one container), **Code** (rarely needed). Keep them as diagrams-as-code (Mermaid) in the repo so they stay current.

### 6.6 Right-sizing

The best architecture is the *simplest one that meets the quality attributes*. Premature microservices, speculative CQRS, and cargo-culted patterns ([[design-patterns]]) are design smells. Add complexity only when a measured quality attribute demands it.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Quality attribute | Non-functional requirement (scale, latency, availability, security, cost) that drives structure |
| Decomposition | Splitting a system into single-responsibility components with contracts |
| Trust boundary | Line where identity/authz is (re)established or tenant isolation enforced |
| C4 model | Context / Container / Component / Code hierarchy of architecture diagrams |
| ADR | Architecture Decision Record — one decision: context → decision → consequences |
| CAP | Consistency, Availability, Partition-tolerance — pick 2 under partition |
| Right-sizing | Choosing the minimal architecture that still meets the attributes |
| Build vs buy | Trade-off between owning vs adopting a capability |

## 8. Dependencies

```mermaid
flowchart LR
    DS[[distributed-systems]] --> SD[system-design]
    UP[[unified-platform-design]] --> SD
    API[[api-standardization]] --> SD
    MCP[[mcp-fundamentals]] --> SD
    SIEM[[siem-fundamentals]] --> SD
    SD --> SR[[scalability-reliability]]
    SD --> DP[[design-patterns]]
    SD --> DOC[[documentation-and-standards]]
```

Builds on: [[distributed-systems]] (CAP, partial failure), [[unified-platform-design]] (the subject), [[api-standardization]] and [[openapi-and-contracts]] (component contracts), [[mcp-security]]/[[oauth2-and-oidc]] (trust boundaries), [[siem-fundamentals]] (the detection plane). Feeds: the whole rest of this domain and the capstone.

## 9. Design principles

- **Attributes first, boxes second** — name scale/latency/availability/security/cost before decomposing.
- **Explicit contracts** at every seam ([[api-standardization]], [[openapi-and-contracts]]).
- **Make trade-offs explicit and record them** (ADRs).
- **Design for the request path** — trace the agent→SIEM path end-to-end.
- **Right-size** — simplest architecture that meets the attributes; defer complexity.
- **Trust boundaries are design elements**, not afterthoughts ([[threat-modeling-and-platform-security]]).

## 10. Real-world examples

- **Agent investigation path:** user → [[mcp-fundamentals]] host → standardized API → gateway → SIEM-query service → [[kafka]]-fed store. Design decision: cache hot queries in [[redis]]; async the expensive correlations.
- **Ingestion subsystem:** thousands of sources → Cribl → [[kafka]] → normalizer → SIEM store. Decomposed as a pipeline of stateless stages, partitioned by source ([[data-pipelines]]).
- **Standardization layer:** 100+ vendor APIs behind one [[api-standardization]] contract — adapter per vendor, one unified model out.

## 11. Best practices

- Write a one-page **design doc** (context, components, data flow, trade-offs, risks) before building ([[documentation-and-standards]]).
- Keep C4 diagrams-as-code in the repo next to the code they describe.
- One ADR per significant decision; link ADRs from the design doc.
- Validate the design against the quality attributes with numbers, not adjectives.
- Review the data-flow diagram as a threat model ([[threat-modeling-and-platform-security]]).

## 12. Security considerations

- Identity and authz enforced at every trust boundary — gateway, MCP surface, per-capability ([[mcp-security]], [[oauth2-and-oidc]], [[rbac-abac-zerotrust]]).
- The design inherits the security platform ([[threat-modeling-and-platform-security]]); scale mechanisms (caches, queues) must not bypass authz or leak across tenants.
- Multi-tenant isolation is a first-class quality attribute, not a bolt-on.
- Security-critical paths must **fail closed** (elaborated in [[scalability-reliability]]).

## 13. Performance considerations

- Attach a **latency budget** to the request path and allocate it across hops (gateway + mesh + MCP + capability) — see [[scalability-reliability]].
- Prefer async ([[kafka]]) for slow/expensive work so hot paths stay lean.
- Design for measurement from day one: every component emits [[opentelemetry]] traces/metrics so the design's claims are verifiable in production.

## 14. Common mistakes

- Drawing boxes before naming quality attributes — structure with no rationale.
- Distributed monolith: microservices that must deploy together and call each other synchronously ([[design-patterns]]).
- Shared mutable database across services — hidden coupling, huge blast radius.
- Premature microservices / speculative CQRS — complexity with no measured driver.
- Trust boundaries discovered during a pentest instead of during design.
- Design docs that describe the *how* but never the *why* (no trade-offs, no ADRs).

## 15. Practical implementations

**Design-doc skeleton (put in the repo, keep it short):**

```markdown
# Design: <capability>
## Context & requirements
- Functional: <what it does>
- Quality attributes: throughput, p99 budget, availability SLO, consistency, isolation, cost
## Decomposition (C4 container level)
- <component> — responsibility, contract, owned data
## Data flow & trust boundaries
- <mermaid data-flow diagram; mark authz + tenant boundaries>
## Trade-offs (link ADRs)
- sync vs async: ADR-00x ; consistency: ADR-00y
## Risks & open questions
```

**Quality-attribute checklist as code (gate the design review):**

```yaml
quality_attributes:
  throughput_eps: 50000          # events/sec at peak
  p99_latency_ms: { agent_to_siem: 800 }
  availability_slo: "99.9%"
  consistency: eventual          # justified in ADR-004
  tenant_isolation: hard         # separate keyspaces + authz per tenant
  cost_ceiling_monthly_usd: 20000
```

## 16. Hands-on exercises

See `planning/.../exercises/m6-security-integration.md` (E12–E14). Micro-drills:

1. Write the quality-attribute list for the agent→SIEM path (numbers, not adjectives).
2. Draw the C4 container diagram for the ingestion subsystem in Mermaid.
3. Mark every trust boundary on the Unified Security Platform data-flow diagram.
4. For one seam, write the sync-vs-async trade-off as a two-line ADR stub.

## 17. Revision notes

- System design = quality attributes → decomposition → data flow → explicit trade-offs → C4 diagrams.
- Attributes (scale/latency/availability/security/cost) drive structure, not features.
- Single-responsibility components with explicit contracts; right-size (no premature microservices).
- Trace the request path end-to-end; mark trust boundaries.
- Record non-obvious choices as ADRs; keep C4 diagrams-as-code.
- This domain *composes* the platform — link out, don't re-teach.

## 18. Interview questions

1. Design the Unified Security Platform for 10× scale — what changes and why?
2. How do you turn a vague "make it fast and reliable" into a designable spec?
3. Walk the agent→SIEM request path and mark every trust boundary.
4. When is async ([[kafka]]) the right seam vs a synchronous call? Trade-offs?
5. What are the C4 levels and when do you stop zooming in?
6. How do you decide build vs buy on this platform?
7. Give an example of right-sizing — where did you *not* add a microservice?
8. Why is a data-flow diagram also a threat model?

## 19. References

- C4 model — <https://c4model.com/>
- Architecture Decision Records — <https://adr.github.io/>
- Google SRE Workbook (design for reliability) — <https://sre.google/workbook/table-of-contents/>
- Apache Kafka — <https://kafka.apache.org/documentation/>
- OpenTelemetry — <https://opentelemetry.io/docs/>

## 20. Completion criteria

- [ ] Produce a design doc for one platform capability: quality attributes, decomposition, data flow, trade-offs.
- [ ] Draw C4 context + container diagrams for the Unified Security Platform in Mermaid.
- [ ] Mark all trust boundaries on the data-flow diagram.
- [ ] Write ≥2 ADRs for non-obvious trade-offs and link them from the design doc.
- [ ] Defend one right-sizing decision (where you avoided complexity).
