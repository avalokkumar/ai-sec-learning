# Roadmap — 26-Week Ordered Path

> The sequence to learn the domains in. Source: `docs/learning_plan.md`. Domains are the reference library;
> this is the order to walk them. 5 learning days/week, 2 buffer days; monthly revision at W8/W16/W25–26.

```mermaid
flowchart TD
    subgraph M1["M1 Foundations · W1–W4"]
        W1[W1 HTTP/REST/JSON/YAML/Net] --> W2[W2 API Engineering]
        W2 --> W3[W3 AuthN/AuthZ]
        W3 --> W4[W4 Linux/Net/DistSys]
    end
    subgraph M2["M2 Platform Eng · W5–W8"]
        W5[W5 Kubernetes] --> W6[W6 Platform Engineering]
        W6 --> W7[W7 API Gateways] --> W8[W8 Revision]
    end
    subgraph M3["M3 SIEM & Observability · W9–W12"]
        W9[W9 SIEM Fundamentals] --> W10[W10 Log Analytics]
        W10 --> W11[W11 OpenTelemetry] --> W12[W12 Observability Platforms]
    end
    subgraph M4["M4 Data Platforms · W13–W16"]
        W13[W13 Kafka] --> W14[W14 Data Pipelines]
        W14 --> W15[W15 SIEM Integrations] --> W16[W16 Revision]
    end
    subgraph M5["M5 MCP & AI · W17–W20"]
        W17[W17 MCP Fundamentals] --> W18[W18 MCP Implementations]
        W18 --> W19[W19 AI Agents] --> W20[W20 Agentic Systems]
    end
    subgraph M6["M6 Security & Integration · W21–W24"]
        W21[W21 Security Engineering] --> W22[W22 API Standardization]
        W22 --> W23[W23 Unified Platform Design] --> W24[W24 Architecture Design]
    end
    M1 --> M2 --> M3 --> M4 --> M5 --> M6 --> CAP[W25–26 Revision + Capstone]
```

## Week → domain note map

| Week | Topic | Domain | Primary note(s) | Level |
| ---- | ----- | ------ | --------------- | ----- |
| W1 | HTTP, REST, JSON, YAML, networking, request lifecycle | foundations | `http-and-rest`, `json-and-yaml`, `request-lifecycle` | Intermediate |
| W2 | API engineering (OpenAPI, gRPC, GraphQL, versioning…) | apis | `api-engineering`, `openapi-and-contracts`, `grpc-and-graphql` | Advanced |
| W3 | AuthN/AuthZ (OAuth2, OIDC, JWT, mTLS, RBAC/ABAC) | security | `oauth2-and-oidc`, `jwt-and-tokens`, `mtls`, `rbac-abac-zerotrust` | Advanced |
| W4 | Linux, networking, distributed systems | foundations | `linux-and-processes`, `networking-tcp-tls-dns`, `distributed-systems` | Intermediate |
| W5 | Kubernetes | platform | `kubernetes` | Intermediate |
| W6 | Platform engineering | platform | `platform-engineering`, `service-mesh` | Advanced |
| W7 | API gateways | platform | `api-gateways` | Advanced |
| W9 | SIEM fundamentals | siem | `siem-fundamentals`, `detection-and-correlation` | Advanced |
| W10 | Log analytics | siem | `log-analytics` | Advanced |
| W11 | OpenTelemetry | observability | `opentelemetry` | Advanced |
| W12 | Observability platforms | observability | `observability-platforms` | Intermediate |
| W13 | Kafka | data | `kafka` | Intermediate |
| W14 | Data pipelines | data | `data-pipelines` | Intermediate |
| W15 | SIEM integrations | siem | `siem-integrations` | Intermediate |
| W17 | MCP fundamentals | mcp | `mcp-fundamentals`, `mcp-primitives`, `mcp-transports` | Advanced |
| W18 | MCP implementations | mcp | `mcp-implementations`, `mcp-security` | Advanced |
| W19 | AI agents | agents | `ai-agents` | Intermediate |
| W20 | Agentic systems | agents | `agentic-systems`, `rag` | Intermediate |
| W21 | Security engineering | security | `owasp-and-api-security`, `threat-modeling`, `platform-security` | Advanced |
| W22 | API standardization | apis | `api-standardization` | Advanced |
| W23 | Unified platform design | platform | `unified-platform-design` | Advanced |
| W24 | Architecture design | architecture | `system-design`, `scalability-reliability`, `design-patterns` | Advanced |

## Time budget

| Phase | Weeks | Domains |
| ----- | ----- | ------- |
| Foundation | 6 (W1–W6 incl. K8s) | foundations, apis, security |
| Platform | (W5–W7) | platform |
| SIEM & Observability | W9–W12 | siem, observability |
| Data | W13–W15 | data, siem |
| MCP & AI | W17–W20 | mcp, agents |
| Security & Integration | W21–W24 | security, apis, platform, architecture |
| Revision + Capstone | W25–W26 | all |
