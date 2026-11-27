# Dependencies — Topic Prerequisite Graph

> Know what a topic builds on before you start it. Edges = "requires understanding of".

```mermaid
flowchart TD
    HTTP[http-and-rest] --> APIE[api-engineering]
    HTTP --> AUTH[oauth2-and-oidc]
    JSON[json-and-yaml] --> APIE
    HTTP --> LC[request-lifecycle]
    NET[networking-tcp-tls-dns] --> AUTH
    NET --> DS[distributed-systems]
    LINUX[linux-and-processes] --> DS

    APIE --> OAPI[openapi-and-contracts]
    APIE --> GRPC[grpc-and-graphql]
    OAPI --> STD[api-standardization]
    GRPC --> STD

    AUTH --> JWT[jwt-and-tokens]
    AUTH --> MTLS[mtls]
    JWT --> RBAC[rbac-abac-zerotrust]
    RBAC --> OWASP[owasp-and-api-security]
    OWASP --> TM[threat-modeling]

    DS --> K8S[kubernetes]
    K8S --> PE[platform-engineering]
    PE --> GW[api-gateways]
    PE --> MESH[service-mesh]
    GW --> STD
    PE --> UPD[unified-platform-design]

    K8S --> SIEMF[siem-fundamentals]
    SIEMF --> DET[detection-and-correlation]
    DET --> LOGA[log-analytics]
    LOGA --> OTEL[opentelemetry]
    OTEL --> OBSP[observability-platforms]
    LOGA --> SINT[siem-integrations]

    OTEL --> KAFKA[kafka]
    KAFKA --> PIPE[data-pipelines]
    PIPE --> SINT
    PIPE --> STD

    STD --> MCPF[mcp-fundamentals]
    SINT --> MCPF
    MCPF --> MCPP[mcp-primitives]
    MCPP --> MCPT[mcp-transports]
    MCPT --> MCPI[mcp-implementations]
    AUTH --> MCPSEC[mcp-security]
    MCPI --> MCPSEC

    MCPI --> AGENTS[ai-agents]
    AGENTS --> AGSYS[agentic-systems]
    AGSYS --> RAG[rag]

    UPD --> SD[system-design]
    STD --> SD
    MCPSEC --> UPD
    TM --> UPD
    SD --> SCALE[scalability-reliability]
    SD --> PAT[design-patterns]
```

## Reading order guarantees

- Nothing in `apis/` before `foundations/http-and-rest` + `json-and-yaml`.
- Nothing in `security/` deep before `foundations/networking-tcp-tls-dns`.
- `platform/` needs `foundations/distributed-systems`.
- `siem/` and `observability/` need `platform/kubernetes` (log sources) + `apis/`.
- `data/` needs `observability/opentelemetry` (OTLP as a pipeline source).
- `mcp/` needs `apis/api-standardization` + `security/oauth2-and-oidc` + `siem/data` (things to expose as tools).
- `agents/` needs `mcp/`.
- `architecture/` composes everything.
