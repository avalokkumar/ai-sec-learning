# Directory Structure — Purpose, Dependencies, Completion Criteria

> Each directory in the learning ecosystem, its purpose, what it depends on, and how you know it's complete.

| Directory | Purpose | Depends on | Completion criteria | Expected outcome |
| --------- | ------- | ---------- | ------------------- | ---------------- |
| `features/` | One deep learning spec per week (20-section structure). The core knowledge. | `learning-roadmap.md`, source docs | All 26 weeks have a feature file; each cites source lines | Learner can study any week end-to-end |
| `learning/` | Topic knowledge tree grouped by domain (foundations, apis, security, siem, mcp, agents, observability). Cross-links to feature files. | `features/` | Every roadmap topic mapped to a `learning/<domain>/` note | Reference-able concept library |
| `exercises/` | Hands-on coding exercises per milestone. | `features/` | Each milestone has an exercise set with acceptance checks | Applied skills, muscle memory |
| `quizzes/` | Foundation→Advanced quizzes: MCQ, debugging, conceptual, scenario, architecture. | `features/` | Each milestone + week has a quiz; answer keys separated | Self-assessment of recall & reasoning |
| `projects/` | Milestone projects + template repos with intentional TODOs. | `features/`, `exercises/` | Each milestone has a project; capstone present | Portfolio-grade builds |
| `references/` | Curated official-source index (RFCs, specs, official docs) per topic. | source docs L794–L872 | Every RFC/spec in `init.md` is linked & mapped to a week | One-stop authoritative reference |
| `revisions/` | Condensed revision notes per milestone (for W8/W16/W25–26). | `features/` | Each milestone has revision notes | Fast recall before assessments |
| `assessments/` | Milestone gate assessments + final design/implementation/troubleshooting assessment. | all of the above | Each milestone has a pass/fail gate; final assessment present | Objective proof of readiness |

## Domain sub-tree inside `learning/`

```text
learning/
├── foundations/     # HTTP, REST, JSON, YAML, networking basics (W1, W4)
├── apis/            # API engineering, OpenAPI, gRPC, GraphQL, standardization (W2, W22)
├── security/        # OAuth2/OIDC/JWT/mTLS/RBAC/ABAC/ZeroTrust/OWASP (W3, W21)
├── platform/        # Kubernetes, gateways, service mesh, platform eng (W5-W7, W23)
├── siem/            # SIEM internals, log analytics, integrations (W9-W10, W15)
├── observability/   # OpenTelemetry, metrics/logs/traces, dashboards (W11-W12)
├── data/            # Kafka, pipelines, streaming (W13-W14)
├── mcp/             # MCP architecture, servers, clients, transports (W17-W18)
├── agents/          # AI agents, RAG, memory, orchestration (W19-W20)
└── architecture/    # system design, scalability, patterns (W24)
```

## Naming & splitting rules

- Feature files: `feature-00N-<slug>.md`, numbered by week.
- Split at ≤2000 lines → `feature-00Na`, `feature-00Nb`; update `index.md` §3.
- Quizzes keep answer keys in a sibling `*-answers.md` to allow honest self-testing.
- Projects are template repos: intentional `TODO`/missing implementations for the learner to complete (per request).
