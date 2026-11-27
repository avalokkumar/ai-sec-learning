# foundations/ — the wire, the host, the laws

> **Domain:** foundations
> **Target level:** Intermediate → Advanced
> **Source specs:** feature-001 (Week 1), feature-004 (Week 4) — `planning/ai-native-security-platform-engineer/features/`
> **Prerequisites:** basic programming (Java/Python/TS), comfort in a terminal
> **Feeds into:** [[api-engineering]], [[oauth2-and-oidc]], [[kubernetes]], [[siem-fundamentals]], [[opentelemetry]], [[mcp-fundamentals]]

This domain is the substrate everything else stands on: how machines talk (HTTP/REST), how they carry data (JSON/YAML), what happens end-to-end when a client calls a server (request lifecycle), and the ground it all runs on — Linux processes, the network stack, and the unavoidable laws of distributed systems. Get these wrong and every downstream abstraction (gateways, SIEM ingest, OTLP, MCP) leaks.

## Notes

| Note | Covers | Level | Source |
| ---- | ------ | ----- | ------ |
| [[http-and-rest]] | HTTP methods, status codes, headers, REST constraints, idempotency, contracts | Advanced | feature-001 |
| [[json-and-yaml]] | JSON (RFC 8259) & YAML 1.2.2 — the two serialization formats of the role | Advanced | feature-001 |
| [[request-lifecycle]] | Client intent → DNS → TCP → TLS → HTTP → intermediaries → server → response; webhooks | Advanced | feature-001 |
| [[linux-and-processes]] | Processes, threads, signals, `/proc`, inspection tools, cgroups/namespaces | Intermediate | feature-004 |
| [[networking-tcp-tls-dns]] | Network stack, DNS, TCP & TLS handshakes, load balancers vs reverse proxies vs gateways | Intermediate | feature-004 |
| [[distributed-systems]] | 8 fallacies, partial failure, CAP/PACELC, consistency, time, delivery semantics | Intermediate | feature-004 |

## Intra-domain flow

```mermaid
flowchart TD
    HR[http-and-rest<br/>uniform interface + semantics] --> RL[request-lifecycle<br/>end-to-end trace]
    JY[json-and-yaml<br/>payloads + config] --> RL
    HR --> JY
    RL --> NET[networking-tcp-tls-dns<br/>DNS/TCP/TLS/proxies]
    LX[linux-and-processes<br/>host + process model] --> NET
    NET --> DS[distributed-systems<br/>failure/consistency/time]
    RL --> DS

    HR --> API[[api-engineering]]
    JY --> OAPI[[openapi-and-contracts]]
    NET --> K8S[[kubernetes]]
    DS --> KAFKA[[kafka]]
    RL --> MCP[[mcp-fundamentals]]
```

**Reading order (Week 1 then Week 4):** `http-and-rest` → `json-and-yaml` → `request-lifecycle` (W1), then `linux-and-processes` → `networking-tcp-tls-dns` → `distributed-systems` (W4). Networking and the request lifecycle overlap deliberately: W1 introduces the trace, W4 deepens the transport and failure story.
