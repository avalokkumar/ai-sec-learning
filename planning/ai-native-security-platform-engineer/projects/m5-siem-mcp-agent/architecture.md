# M5 Project — Architecture

> How the SIEM MCP server + investigation agent fit the platform. Depth: feature-017..020.

## Layered view (agent → data)

```mermaid
flowchart TD
    U[Analyst / trigger] --> AG[Investigation agent<br/>bounded loop + RAG + structured output]
    AG --> MC[MCP client]
    MC -->|stdio local| SRV
    MC -->|Streamable HTTP + OAuth| GW[TLS + OAuth resource-server check]
    GW --> SRV[SIEM MCP server]
    SRV --> AZ[authz.py: per-tool scope + destructive gate — FAIL CLOSED]
    AZ --> H[Validated tool handlers: bound results]
    H --> API[Standardized APIs — M6]
    API --> SIEM[(SIEM / logs — M3/M4)]
    H --> AUD[(Audit log -> SIEM)]
    AG --> VDB[(Vector store: runbooks/incidents — RAG)]
```

## Control-model boundaries (the security lens)

| Primitive | Example | Controlled by | Guard |
| --------- | ------- | ------------- | ----- |
| Resource | detection rules, incident record | app/host | read-only, concise |
| Prompt | "summarize incident" template | user | — |
| Tool (read) | `search_logs`, `get_incident` | model | scope `siem:read`, bounded |
| Tool (write) | `create_ticket`, `restart_pod` | model | scope + approval + idempotency + audit |

## Request path for a tool call

1. Agent decides a tool + args (LoopGuard bounds the loop).
2. MCP client sends `tools/call`.
3. Server validates args against schema; on HTTP validates OAuth token (audience/expiry/scope).
4. `authorize(tool, scopes, approvals)` — deny unknown/unscoped/ungated (`authz.py`).
5. Handler executes against a least-privilege downstream API; result is bounded.
6. Success + denials audited to the SIEM.

## Trust boundaries

- **Model output + retrieved docs = untrusted** → never auto-authorize privileged actions from them.
- **MCP server = security boundary** → server-side authz, not model self-restriction.
- **Downstream creds** scoped minimally; tokens audience-bound (RFC 8707) to prevent cross-server replay.

## Where M5 sits in the 26-week arc

`Foundations (M1) → Platform (M2) → SIEM/Obs (M3) → Data platform (M4) → **MCP + Agents (M5)** → Security + Unified platform (M6)`. M5 is the AI-facing front door; M6 hardens + standardizes + unifies it.
