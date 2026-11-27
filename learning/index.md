# AI-Native Security Platform Engineer — Learning Platform

> A concept-organized teaching tree for the SIEM + API Standardization + MCP + Agentic + Platform Engineering role.
> Every topic is taught granularly (20-section structure) with mermaid diagrams. Source-faithful to
> `docs/init.md`, `docs/learning_plan.md`, and the per-week feature specs in
> `planning/ai-native-security-platform-engineer/features/`.
>
> **This markdown tree is the platform content.** A website is a later phase built on top of it.

---

## How to use

1. Start at [`roadmap.md`](roadmap.md) — the ordered 26-week path across domains.
2. Learn by **domain** (below) or by **week** (roadmap). Domains are the reference library; the roadmap is the sequence.
3. Follow `[[wiki-links]]` between notes to see how concepts connect.
4. Check [`dependencies.md`](dependencies.md) before starting a topic (know your prerequisites).
5. Track progress in [`progress-tracker.md`](progress-tracker.md).
6. Every note follows [`TOPIC-TEMPLATE.md`](TOPIC-TEMPLATE.md).

---

## Domains

```mermaid
flowchart TD
    F[foundations<br/>HTTP·REST·JSON·YAML·Linux·Net·DistSys] --> A[apis<br/>OpenAPI·gRPC·GraphQL·Standardization]
    F --> S[security<br/>OAuth2·OIDC·JWT·mTLS·RBAC·ZeroTrust·OWASP]
    A --> P[platform<br/>Kubernetes·Gateways·Service Mesh·IDP]
    S --> P
    P --> SI[siem<br/>Detection·Correlation·Log Analytics·Integrations]
    P --> O[observability<br/>OpenTelemetry·Metrics·Traces·Dashboards]
    SI --> D[data<br/>Kafka·Pipelines·Streaming·Normalization]
    O --> D
    D --> M[mcp<br/>Architecture·Servers·Clients·Transports·Security]
    M --> AG[agents<br/>Architectures·RAG·Memory·Orchestration]
    AG --> AR[architecture<br/>System Design·Scale·Reliability·Patterns]
    P --> AR
```

| Domain | Covers | Weeks | Level | Index |
| ------ | ------ | ----- | ----- | ----- |
| `foundations/` | HTTP, REST, JSON, YAML, networking, Linux, distributed systems | W1, W4 | Intermediate→Advanced | [foundations/index.md](foundations/index.md) |
| `apis/` | API engineering, OpenAPI, gRPC, GraphQL, versioning, standardization | W2, W22 | Advanced | [apis/index.md](apis/index.md) |
| `security/` | OAuth2, OIDC, JWT, mTLS, RBAC/ABAC, Zero Trust, OWASP, threat modeling | W3, W21 | Advanced | [security/index.md](security/index.md) |
| `platform/` | Kubernetes, platform engineering, API gateways, service mesh, unified platform | W5–W7, W23 | Intermediate→Advanced | [platform/index.md](platform/index.md) |
| `siem/` | SIEM internals, detection/correlation, log analytics, integrations | W9–W10, W15 | Advanced | [siem/index.md](siem/index.md) |
| `observability/` | OpenTelemetry, metrics/logs/traces, dashboards, SLOs | W11–W12 | Advanced→Intermediate | [observability/index.md](observability/index.md) |
| `data/` | Kafka, data pipelines, streaming, normalization | W13–W14 | Intermediate | [data/index.md](data/index.md) |
| `mcp/` | MCP architecture, servers, clients, transports, tool calling, security | W17–W18 | Advanced | [mcp/index.md](mcp/index.md) |
| `agents/` | AI agents, planning, memory, RAG, orchestration, agentic security | W19–W20 | Intermediate | [agents/index.md](agents/index.md) |
| `architecture/` | System design, scalability, reliability, performance, patterns | W24 | Advanced | [architecture/index.md](architecture/index.md) |

---

## Learning philosophy (from `docs/learning_plan.md`)

Depth over breadth. Target level mix: **Advanced 35% · Intermediate 40% · Basic 20% · Foundation 5%**.
You do NOT need expert level in everything — you need to *architect and reason* about SIEM + API standardization + MCP platforms.

Every topic answers: **What · Why · When · How · Tradeoffs · Best Practices · Real-World Usage · Security · Performance · Architecture.**

## Scope guardrails

- Teach only what the source docs cover. No trendy add-ons, no scope creep, no hallucinated APIs/specs.
- Commercial tools (Splunk, Datadog…) are taught conceptually; OSS-first for hands-on (Cribl→Vector/Fluent Bit, etc.).
- Java/Python/TS are prerequisites — not taught here.
