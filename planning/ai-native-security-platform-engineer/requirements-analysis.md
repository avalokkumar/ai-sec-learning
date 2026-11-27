# Requirements Analysis — AI Native Security Platform Engineer

> Source documents analyzed (verbatim, no external scope added):
> - `docs/init.md` — role framing, technology map, 10-level roadmap, RFC list, success criteria.
> - `docs/learning_plan.md` — learning philosophy, level distribution, 26-week (6-month) week-by-week plan, target-level table, "what NOT to learn".
>
> This document captures **only** what those two files state. Anything not present in them is marked as an assumption or open question, never invented.

---

## 1. Goal / Target Role

Become an **AI Native Security Platform Engineer** capable of designing and building (`learning_plan.md` L1–L12):

- SIEM Platforms
- API Standardization Layers
- MCP Servers & Clients
- Security & Observability Platforms
- AI Agent integrations
- Unified Tooling Platforms
- Large-scale integrations
- Platform capabilities used by multiple teams

The role sits at the convergence of **security engineering, platform engineering, observability, and AI systems** (`init.md` L1020–L1034).

**Explicit non-goal (`learning_plan.md` L3, L37):** Not to become an expert in every technology. Depth over breadth. Understanding *why* > knowing many tools superficially.

---

## 2. Conceptual Architecture (from `init.md`)

The role's mental model is the stack (`init.md` L14–L44):

```mermaid
flowchart TD
    Users --> Agents[AI Agents]
    Agents --> Host[MCP Client/Host]
    Host --> Proto[MCP Protocol]
    Proto --> APIs[Standardized APIs]
    APIs --> GW[API Gateway]
    GW --> SIEM
    GW --> Tools
    GW --> LLMs
    SIEM --> Logs --> Kafka --> Cribl --> OTel[OpenTelemetry] --> Storage
    Tools --> REST --> GraphQL --> OAuth --> VectorDB[Vector DB]
    LLMs --> Agents2[Agents] --> RAG --> Memory
    Storage --> Security
    VectorDB --> Security
    Memory --> Security
    Security --> Observability --> Cloud
```

Three pillars named in the title: **SIEM + API Standardization + MCPs** (`init.md` L2), expanded into 5 platform domains: Security Data, AI Agent, API & Tooling, Developer Experience, Security Automation (`init.md` L4–L8).

---

## 3. Complete Requirement Inventory

### 3.1 Level-based topic map (`init.md` LEVEL 1–10)

| Level | Theme | Topics (verbatim) |
| ----- | ----- | ----------------- |
| L1 (Mandatory) | Foundations | Java(Adv), Python(Int), TypeScript(Int), REST(Adv), JSON(Adv), YAML(Adv), HTTP(Adv), OAuth2(Adv), JWT(Adv), OpenAPI(Adv), Async APIs(Int), Git(Adv), Linux(Adv), Docker(Int), Kubernetes(Int), SQL(Int), Regex(Adv), Networking(Int) |
| L2 | API Engineering (Adv) | REST, gRPC, GraphQL, OpenAPI, AsyncAPI, JSON Schema, Protocol Buffers, API gateways, Rate limiting, Caching, API versioning, API contracts, pagination, retry mechanisms, webhooks |
| L3 | SIEM Platform (Int→Adv) | Security logs, Correlation, Detection rules, Incident mgmt, Threat intel, Security automation, Log analytics, Search engines, Real-time processing, Data pipelines; formats: Syslog, CEF, LEEF, OpenTelemetry, Windows events, Linux/Audit/K8s/AWS/Azure/GCP logs |
| L4 | OpenTelemetry (Adv) | Logs, Metrics, Traces, Collectors, Exporters, Processors, Instrumentation, semantic conventions; OTLP, Prometheus, Tempo, Loki, Grafana, Jaeger, Zipkin |
| L5 | MCP (Adv) | MCP architecture, servers, clients, Resources, Prompts, Tools, Sampling, AuthN, AuthZ, Context handling, Transport layers; stdio, SSE, streamable HTTP, tool calling, agent architectures |
| L6 | AI Agents (Int) | Agent architectures, RAG, planning, memory, workflows, multi-agents, reasoning, tool calling, evaluation |
| L7 | Security (Adv) | OAuth2, OIDC, JWT, mTLS, TLS, RBAC, ABAC, IAM, Secrets mgmt, API security, Zero trust, OWASP Top 10; OPA, Vault, KMS, Keycloak, Auth0 |
| L8 | Platform Engineering (Adv) | API gateways, event-driven systems, distributed systems, queues, caching, service mesh, observability; Kafka, Redis, Istio, Envoy, NGINX, Kong, APISIX, Traefik |
| L9 | Data Processing (Int) | Pipelines, Transformations, Parsers, Chunking, Indexing, Streaming, Compression, Batch processing; Kafka, Flink, Spark, Cribl, Vector, Fluentbit |
| L10 | RFCs to read | See §3.3 |

**Libraries named (L2):** Spring, FastAPI, Express, OpenAPI Generator, Swagger, grpc-java, Jackson, Pydantic, Zod.
**Frameworks named (L6):** LangGraph, Pydantic AI, OpenAI Agents, CrewAI, AutoGen, Mastra, ADK.
**MCP servers to build (L5):** GitHub MCP, Filesystem MCP, SIEM MCP, Splunk MCP, ServiceNow MCP, Kubernetes MCP.
**SIEM tools named (L3):** Splunk, Chronicle, Elastic, Datadog, Crowdstrike, Cribl, Fluentbit, Vector, Kafka, ServiceNow. (Examples list also: IBM QRadar, Microsoft Sentinel, Sumo Logic, LogRhythm — `init.md` L67–L76.)

### 3.2 Week-by-week plan (`learning_plan.md`)

| Month | Week | Focus | Level | Target statement |
| ----- | ---- | ----- | ----- | ---------------- |
| 1 Foundation | W1 | HTTP/APIs/REST/JSON/YAML/Networking/Request lifecycle | Int | Understand how large-scale APIs are designed & consumed |
| 1 | W2 | API Engineering (OpenAPI, Swagger, AsyncAPI, GraphQL, gRPC, Protobuf, versioning, pagination, rate limiting, contracts, compatibility, transformations, retries) | Adv | Standardize APIs across integrations |
| 1 | W3 | AuthN/AuthZ (OAuth2, OIDC, JWT, API keys, bearer, sessions, mTLS, RBAC, ABAC, Zero Trust, secrets) | Adv | Design secure APIs |
| 1 | W4 | Linux/Networking/Distributed systems (processes, threads, DNS, TCP, TLS, LB, reverse proxies, service comms) | Int | Understand how modern platforms communicate |
| 2 Platform Eng | W5 | Kubernetes (pods, services, deployments, configmaps, secrets, networking, scaling, discovery) | Int | Understand cloud-native apps |
| 2 | W6 | Platform Engineering (API gateways, service mesh, sidecars, abstractions, capabilities, DevEx, IDPs) | Adv | Understand how platforms are built |
| 2 | W7 | API Gateways (Kong, patterns, routing, policies, security, authN, transformations, rate limiting) | Adv | Understand enterprise integrations |
| 2 | W8 | Monthly Revision | — | Revision/notes/missing topics/hands-on/docs |
| 3 SIEM & Obs | W9 | SIEM Fundamentals (events, incidents, detection rules, correlation, threat intel, workflows, incident lifecycle) | Adv | Understand SIEM internals |
| 3 | W10 | Log Analytics (ingestion, normalization, parsing, search, indexing, pipelines, streaming, batch) | Adv | Large-scale log processing |
| 3 | W11 | OpenTelemetry (logs, metrics, traces, semantic conventions, OTLP, collectors, exporters, instrumentation) | Adv | Build observability foundations |
| 3 | W12 | Observability Platforms (metrics, monitoring, alerting, dashboards, perf analysis, distributed tracing) | Int | Understand observability ecosystems |
| 4 Data Platforms | W13 | Kafka (producers, consumers, topics, scaling, streaming, event-driven) | Int | — |
| 4 | W14 | Data Pipelines (transformations, normalization, parsing, compression, chunking, streaming arch) | Int | — |
| 4 | W15 | SIEM Integrations (Syslog, security/cloud/K8s/audit logs, OTel integrations) | Int | — |
| 4 | W16 | Monthly Revision | — | Revision/practice/missing/docs |
| 5 MCP & AI | W17 | MCP Fundamentals (architecture, resources, tools, prompts, clients, servers, context, transport) | Adv | Understand MCP standardization of tools |
| 5 | W18 | MCP Implementations (stdio, streamable HTTP, tool calling, authN, security, server design) | Adv | Build MCP integrations |
| 5 | W19 | AI Agents (architectures, planning, memory, workflows, multi-agent, evals, tool usage) | Int | — |
| 5 | W20 | Agentic Systems (RAG, context mgmt, structured outputs, orchestration, security) | Int | — |
| 6 Security & Integration | W21 | Security Engineering (OWASP, API security, threat modelling, zero trust, secrets, platform security) | Adv | — |
| 6 | W22 | API Standardization (contracts, unified schemas, transformations, compatibility, versioning, integration patterns) | Adv | Standardize APIs across hundreds of integrations |
| 6 | W23 | Unified Platform Design (capabilities, API abstractions, security/MCP/SIEM/observability integrations) | Adv | Design complete platforms |
| 6 | W24 | Architecture Design (system design, scalability, reliability, performance, docs, design patterns) | — | — |
| 6 | W25–W26 | Final Revision | — | Revision, docs reading, gap-fill, hands-on, notes repo, architectural review |

### 3.3 RFCs / specifications to read (`init.md` L794–L872)

- **APIs:** RFC 9110 & RFC 7231 (HTTP semantics), RFC 6750 (Bearer tokens), RFC 7519 (JWT), RFC 6749 (OAuth2), RFC 9449 (DPoP), RFC 8705 (mTLS).
- **Security:** RFC 5424 (Syslog), RFC 5425 (TLS Syslog), RFC 5426 (UDP Syslog), RFC 5280 (X.509).
- **MCP:** MCP specifications, JSON-RPC, OpenAPI specs, AsyncAPI specs.
- **OpenTelemetry:** OTEL specs, semantic conventions, OTLP specs.

---

## 4. Learning Objectives (success criteria)

From `init.md` L1022–L1031 and `learning_plan.md` L797–L805 — a graduate must be able to:

1. Design standardized API contracts / integration patterns for hundreds of integrations.
2. Build MCP servers exposing SIEM capabilities safely to AI agents; reason about MCP clients & servers.
3. Understand & normalize logs from multiple security/observability systems.
4. Design secure authN/authZ for APIs and MCP tools.
5. Build scalable ingestion/processing pipelines (Kafka, OpenTelemetry).
6. Implement AI-agent workflows that investigate incidents, query security data, and automate remediation.
7. Architect platform capabilities: API gateways, schema standardization, versioning, tool discovery.
8. Reason about distributed systems, observability, cloud-native concerns; communicate architectural trade-offs.

---

## 5. Constraints (explicit in source docs)

| Constraint | Source |
| ---------- | ------ |
| **Total duration ~26 weeks / 6 months** | `learning_plan.md` L50 |
| **5 learning days/week, 2 buffer days/week** | L54–L55 |
| **Weekly catch-up slots; monthly revision slots** | L56–L57 |
| **Daily budget 3–4 hrs**: 45m concepts / 45m docs / 45m hands-on / 30m notes / 30m revision | L63–L106 |
| **Degraded modes**: 1h→concepts only; 2h→concepts+practice; 3h+→full | L108–L112 |
| **Target level mix**: Advanced 35% / Intermediate 40% / Basic 20% / Foundation 5% | L28–L35 |
| **5-tier level model**: Foundation / Basic / Intermediate / Advanced / Expert | L18–L24 |
| **Depth over breadth; no Expert required everywhere** | L26, L37 |
| **Explicit "do NOT learn deeply" list** | L775–L784 |

**Do-NOT-learn-deeply list (`learning_plan.md` L777–L784):** ten languages; K8s expertise; security research; LLM research; every SIEM product; every AI framework.

---

## 6. Milestone Mapping (derived strictly from the plan structure)

| Milestone | Weeks | Definition of done (per plan targets) | Suggested project scale |
| --------- | ----- | ------------------------------------- | ----------------------- |
| M1 Foundations | W1–W4 | Design & consume large-scale secure APIs; understand platform communication | Mini projects |
| M2 Platform Engineering | W5–W8 | Explain how platforms/gateways are built; enterprise integration patterns | Mini projects + W8 revision |
| M3 SIEM & Observability | W9–W12 | SIEM internals + large-scale log processing + OTel observability | Medium project |
| M4 Data Platforms | W13–W16 | Kafka + pipelines + SIEM integrations | Medium project + W16 revision |
| M5 MCP & AI Systems | W17–W20 | Build MCP integrations; reason about agents/agentic systems | Medium→Large project (build MCP servers) |
| M6 Security & Integration | W21–W24 | Security eng + API standardization + unified platform + architecture design | Large capstone |
| Capstone | W24 + final phase | Unified Security Platform / AI Security Agents (`init.md` L1008–L1016) | Large project |

Capstone build path (`init.md` L986–L1016): GitHub MCP → SIEM MCP → Splunk MCP → K8s MCP → API Standardization Layer → Unified Security Platform → AI Security Agents.

---

## 7. Dependencies (topic prerequisite graph — derived from suggested order)

```mermaid
flowchart LR
    Linux --> Net[Networking] --> HTTP --> REST --> OAuth --> JWT --> OpenAPI --> APIDesign[API Design]
    APIDesign --> K8s[Kubernetes] --> GW[API Gateways] --> DS[Distributed Systems] --> PE[Platform Engineering]
    PE --> SIEM --> Logs --> Syslog --> Kafka --> Cribl --> OTel[OpenTelemetry] --> Obs[Observability]
    Obs --> MCP --> Agents[AI Agents] --> Tool[Tool Calling] --> RAG --> Memory --> MCPServers[MCP Servers] --> SecAuto[Security Automation]
    SecAuto --> Projects[Capstone Projects]
```

Source: `init.md` Phase-1..Phase-5 (L907–L1018). Note: `init.md` orders Kubernetes/Platform in Phase-3 *after* SIEM Phase-2, whereas `learning_plan.md` places Platform Engineering (M2) *before* SIEM (M3). **See open questions §10.**

---

## 8. Assumptions (explicitly marked — pending user confirmation)

> These are recorded here and mirrored in `assumptions.md`. None are treated as fact until confirmed.

- **A1.** The learner already has (or will self-source) Java/Python/TypeScript language basics; `learning_plan.md`'s 26-week plan does not allocate dedicated language-learning weeks, though `init.md` L1 lists them as mandatory prerequisites.
- **A2.** Where `init.md` and `learning_plan.md` differ on ordering (e.g. Platform Eng vs SIEM sequence), the **`learning_plan.md` 26-week schedule is authoritative** for week ordering, and `init.md` supplies topic depth/detail.
- **A3.** "Advanced" as a target level maps to the 5-tier definition in `learning_plan.md` L18–L24 ("architect and implement systems"), not to Expert.
- **A4.** Exercise/quiz counts (e.g. "Week-1: 10 exercises, 5 quizzes, 2 assignments") in the *user's request* are illustrative targets, not quotas fixed by the source docs. Source docs do not specify per-week counts.
- **A5.** Tooling choices for hands-on (e.g. which SIEM to install) will favor free/open-source options (Elastic, Grafana stack, open-source Kafka) since source docs list many commercial tools as *examples*, not mandates.

---

## 9. Risks & Mitigations

| Risk | Impact | Mitigation |
| ---- | ------ | ---------- |
| **Scope explosion** — 28+ topics at Advanced depth in 26 weeks | Burnout / shallow coverage | Enforce level mix (§5); use buffer/revision weeks; depth-over-breadth rule |
| **Ordering conflict** between the two docs | Confusing roadmap | Resolve via A2 / open question Q3 |
| **Commercial tool access** (Splunk, Chronicle, Crowdstrike, ServiceNow) | Can't do hands-on | Use OSS equivalents (A5); reserve commercial for read-only concept study |
| **Doc volume** — full spec is very large | Unmaintainable single file | Split feature files at ≤2000 lines + `index.md` (per user requirement) |
| **AI-slop / hallucination** | Loss of fidelity | Every topic cites source doc line ranges; no invented topics |
| **Language prereqs unfunded in schedule** | Learner blocked in W1–W2 | Confirm A1; optionally add a pre-week 0 |

---

## 10. Missing Information / Open Questions

- **Q1 (structure/output location).** The `/feature-spec` workflow restricts writes to `/docs/**` and `/planning/<feature>/**`, but the request asks for `features/`, `learning/`, `projects/`, `quizzes/` trees + `index.md`. Where should the generated ecosystem live?
- **Q2 (generation strategy).** Generate all 26 weeks of deep content now, or build incrementally milestone-by-milestone with review checkpoints?
- **Q3 (ordering authority).** Confirm A2: does `learning_plan.md` week order win over `init.md` phase order where they conflict?
- **Q4 (learner starting point).** Confirm A1: are Java/Python/TS basics assumed, or should a pre-week be added?
- **Q5 (tooling).** Confirm A5: OSS-first for hands-on labs?
- **Q6 (exercise/quiz quotas).** Are the counts in the request (10 exercises / 5 quizzes / week) hard targets or guidance?

---

## 11. Fidelity Checklist (self-validation)

- [x] Every topic in this analysis traces to a line range in `init.md` or `learning_plan.md`.
- [x] No topic invented beyond source docs.
- [x] No scope creep (commercial tools kept as examples, not new mandates).
- [x] Conflicts surfaced as open questions, not silently resolved.
- [x] Constraints (time budget, level mix, buffers) captured verbatim.
