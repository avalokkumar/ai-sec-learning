# Index — AI Native Security Platform Engineer Learning Ecosystem

> Master map of all generated documents, their dependencies, milestone coverage, and references.
> Faithful to `docs/init.md` and `docs/learning_plan.md` only. No invented scope.
> Generation strategy: **incremental per-milestone** (see `assumptions.md` A7). Status below reflects what has been generated so far.

---

## 1. How to use this ecosystem

```mermaid
flowchart LR
    RA[requirements-analysis.md] --> RM[learning-roadmap.md]
    RM --> IDX[index.md]
    IDX --> FEAT[features/*.md]
    FEAT --> EX[exercises/*]
    FEAT --> QZ[quizzes/*]
    FEAT --> PRJ[projects/*]
    EX --> PROG[progress-tracker.md]
    QZ --> PROG
    PRJ --> PROG
```

1. Read `requirements-analysis.md` (why this plan exists, what's in scope).
2. Read `learning-roadmap.md` (the 26-week map + milestones).
3. For each week, open its `features/feature-00X-*.md`.
4. Do the linked exercises + quizzes; build the milestone project.
5. Track completion in `progress-tracker.md`.

---

## 2. Directory structure

```text
planning/ai-native-security-platform-engineer/
├── requirements-analysis.md      # exhaustive requirement capture (DONE)
├── assumptions.md                # explicit assumptions + conflicts (DONE)
├── brainstorming.md              # decision log (DONE)
├── index.md                      # this file
├── learning-roadmap.md           # 26-week roadmap + milestones (DONE)
├── directory-structure.md        # purpose/deps/completion per directory (DONE)
├── progress-tracker.md           # weekly/milestone progress + catch-up (DONE)
├── features/                     # one deep spec per week (feature-001..)
├── learning/                     # topic knowledge tree (foundations/, apis/, security/, ...)
├── exercises/                    # per-milestone coding exercises
├── quizzes/                      # per-milestone quizzes (foundation→advanced)
├── projects/                     # milestone projects + template repos
├── references/                   # RFC/spec reference index
├── revisions/                    # revision notes per milestone
└── assessments/                  # milestone + final assessments
```

Full purpose/dependency/completion-criteria per directory: see `directory-structure.md`.

---

## 3. Document map (feature files → weeks → milestones)

| Doc | Week(s) | Milestone | Topic | Source lines | Status |
| --- | ------- | --------- | ----- | ------------ | ------ |
| `features/feature-001-http-rest-foundations.md` | W1 | M1 | HTTP, REST, JSON, YAML, Networking, request lifecycle | `learning_plan.md` L120–L152; `init.md` L276–L291 | GENERATED |
| `features/feature-002-api-engineering.md` | W2 | M1 | OpenAPI, AsyncAPI, GraphQL, gRPC, Protobuf, versioning, pagination, rate limiting, contracts, retries | `learning_plan.md` L155–L184; `init.md` L294–L361 | GENERATED |
| `features/feature-003-authn-authz.md` | W3 | M1 | OAuth2, OIDC, JWT, API keys, mTLS, RBAC, ABAC, Zero Trust, secrets | `learning_plan.md` L187–L215; `init.md` L634–L687 | GENERATED |
| `features/feature-004-linux-networking-distsys.md` | W4 | M1 | Linux, processes/threads, DNS, TCP, TLS, LB, reverse proxies, distributed systems | `learning_plan.md` L218–L246 | GENERATED |
| `features/feature-005-kubernetes.md` | W5 | M2 | Pods/Services/Deployments/ConfigMaps/Secrets/networking/scaling/discovery | `learning_plan.md` L253–L276; `init.md` L287,L889 | GENERATED |
| `features/feature-006-platform-engineering.md` | W6 | M2 | Gateways, service mesh, sidecars, platform abstractions/capabilities, DevEx, IDPs | `learning_plan.md` L280–L302; `init.md` L690–L730 | GENERATED |
| `features/feature-007-api-gateways.md` | W7 | M2 | Kong, gateway patterns, routing, policies, security, authn, transforms, rate limiting | `learning_plan.md` L306–L329; `init.md` L697,L724–L730 | GENERATED |
| W8 revision | W8 | M2 | Monthly revision (`revisions/w8-monthly.md`) | `learning_plan.md` L333–L344 | GENERATED |
| `features/feature-008-siem-fundamentals.md` | W9 | M3 | Security events, detection, correlation, threat intel, incident lifecycle | `learning_plan.md` L351–L373; `init.md` L46–L102 | GENERATED |
| `features/feature-009-log-analytics.md` | W10 | M3 | Ingestion, normalization, parsing, indexing, pipelines, streaming/batch, syslog/CEF | `learning_plan.md` L377–L400; `init.md` L393–L418,L826–L841 | GENERATED |
| `features/feature-010-opentelemetry.md` | W11 | M3 | Logs/metrics/traces, semconv, OTLP, Collector, instrumentation | `learning_plan.md` L404–L427; `init.md` L457–L501,L861–L872 | GENERATED |
| `features/feature-011-observability-platforms.md` | W12 | M3 | Metrics, monitoring, alerting, dashboards, tracing, SLOs | `learning_plan.md` L431–L453; `init.md` L489–L501 | GENERATED |
| `features/feature-012-kafka.md` | W13 | M4 | Producers, consumers, topics, partitions, scaling, streaming, event-driven | `learning_plan.md` L460–L477; `init.md` L33,L93,L716 | GENERATED |
| `features/feature-013-data-pipelines.md` | W14 | M4 | Transformations, normalization, parsing, compression, chunking, streaming architectures | `learning_plan.md` L481–L498; `init.md` L746–L780 | GENERATED |
| `features/feature-014-siem-integrations.md` | W15 | M4 | Syslog, security/cloud/K8s/audit logs, OpenTelemetry integrations | `learning_plan.md` L502–L519; `init.md` L393–L418,L826–L841 | GENERATED |
| W16 revision | W16 | M4 | Monthly revision (`revisions/w16-monthly.md`) — halfway point | `learning_plan.md` L523–L533 | GENERATED |
| `features/feature-017-mcp-fundamentals.md` | W17 | M5 | MCP architecture, resources, tools, prompts, clients/servers, context mgmt, transports | `learning_plan.md` L540–L563; `init.md` L181–L262,L509–L544 | GENERATED |
| `features/feature-018-mcp-implementations.md` | W18 | M5 | stdio, Streamable HTTP, tool calling, authentication, security, server design | `learning_plan.md` L567–L588; `init.md` L546–L576 | GENERATED |
| `features/feature-019-ai-agents.md` | W19 | M5 | Agent architectures, planning, memory, workflows, multi-agent, evaluations, tool usage | `learning_plan.md` L592–L610; `init.md` L580–L624 | GENERATED |
| `features/feature-020-agentic-systems.md` | W20 | M5 | RAG, context management, structured outputs, agent orchestration, security | `learning_plan.md` L614–L630; `init.md` L33–L39,L586–L604 | GENERATED |
| `features/feature-021-security-engineering.md` | W21 | M6 | OWASP, API security, threat modelling, zero trust, secrets mgmt, platform security | `learning_plan.md` L638–L656; `init.md` L634–L687 | GENERATED |
| `features/feature-022-api-standardization.md` | W22 | M6 | Contracts, unified schemas, transformations, compatibility, versioning, integration patterns | `learning_plan.md` L659–L680; `init.md` L118–L177 | GENERATED |
| `features/feature-023-unified-platform-design.md` | W23 | M6 | Platform capabilities, API abstractions, security/MCP/SIEM/observability integrations | `learning_plan.md` L684–L705; `init.md` L12–L39,L690–L730 | GENERATED |
| `features/feature-024-architecture-design.md` | W24 | M6 | System design, scalability, reliability, performance, documentation, design patterns | `learning_plan.md` L709–L723; `init.md` L699–L728 | GENERATED |
| `features/feature-025-final-revision.md` | W25–W26 | Final | Revision + capstone consolidation | `learning_plan.md` L726–L738 | PENDING |

> Feature files are split at ≤2000 lines. If any week exceeds the limit it becomes `feature-00Xa`, `feature-00Xb`, and this table is updated.
> **Numbering note:** from M5 on, feature number = week number (017=W17 … 025=W25). Numbers **015–016 are intentionally unused** (W16 is a revision week, not a feature); this keeps the remaining feature IDs aligned to their weeks.

---

## 4. Milestone → deliverables map

| Milestone | Weeks | Features | Exercises | Quizzes | Project | Assessment |
| --------- | ----- | -------- | --------- | ------- | ------- | ---------- |
| M1 Foundations | W1–W4 | 001–004 | `exercises/m1-foundations.md` | `quizzes/m1-foundations.md` | `projects/m1-unified-api-client/` | `assessments/m1-foundations.md` |
| M2 Platform Engineering | W5–W8 | 005–007 (+W8 rev) | `exercises/m2-platform.md` | `quizzes/m2-platform.md` | `projects/m2-gateway-policy-lab/` | `assessments/m2-platform.md` |
| M3 SIEM & Observability | W9–W12 | 008–011 | `exercises/m3-siem-observability.md` | `quizzes/m3-siem-observability.md` | `projects/m3-log-pipeline-observability/` | `assessments/m3-siem-observability.md` |
| M4 Data Platforms | W13–W16 | 012–014 (+W16 rev) | `exercises/m4-data-platforms.md` | `quizzes/m4-data-platforms.md` | `projects/m4-streaming-normalization/` | `assessments/m4-data-platforms.md` |
| M5 MCP & AI Systems | W17–W20 | 017–020 | `exercises/m5-mcp-ai-systems.md` | `quizzes/m5-mcp-ai-systems.md` | `projects/m5-siem-mcp-agent/` | `assessments/m5-mcp-ai-systems.md` |
| M6 Security & Integration | W21–W24 | 021–024 | `exercises/m6-security-integration.md` | `quizzes/m6-security-integration.md` | `projects/m6-api-standardization-layer/` | `assessments/m6-security-integration.md` |
| Capstone | W24–W26 | 025 | PENDING | PENDING | `projects/capstone-unified-security-platform/` | `assessments/final.md` |

---

## 5. Dependency graph (milestones)

```mermaid
flowchart TD
    M1[M1 Foundations<br/>W1-W4] --> M2[M2 Platform Eng<br/>W5-W8]
    M2 --> M3[M3 SIEM & Observability<br/>W9-W12]
    M3 --> M4[M4 Data Platforms<br/>W13-W16]
    M4 --> M5[M5 MCP & AI Systems<br/>W17-W20]
    M5 --> M6[M6 Security & Integration<br/>W21-W24]
    M6 --> CAP[Capstone<br/>W24-W26]
```

---

## 6. Reference index (RFCs / specs — `init.md` L794–L872)

| Domain | Reference | Used in |
| ------ | --------- | ------- |
| HTTP | RFC 9110, RFC 7231 | feature-001, feature-002 |
| OAuth2 | RFC 6749 | feature-003 |
| Bearer tokens | RFC 6750 | feature-003 |
| JWT | RFC 7519 | feature-003 |
| DPoP | RFC 9449 | feature-003 |
| mTLS | RFC 8705 | feature-003, feature-004 |
| Syslog | RFC 5424 / 5425 / 5426 | M3/M4 (SIEM) |
| X.509 | RFC 5280 | feature-003, feature-004 |
| MCP / JSON-RPC / OpenAPI / AsyncAPI | official specs | feature-002, M5 |
| OpenTelemetry (OTEL / OTLP / semconv) | official specs | M3 |

Detailed link table maintained in `references/rfc-index.md` (generated with M1).

---

## 7. Status legend

- **DONE** — generated and complete.
- **GENERATED** — content produced for current milestone.
- **PENDING** — scheduled for a later milestone (per incremental strategy).
