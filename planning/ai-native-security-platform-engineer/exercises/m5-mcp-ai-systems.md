# M5 MCP & AI Systems — Exercises (Weeks 17–20)

> Acceptance-checked, hands-on. Build in `projects/m5-siem-mcp-agent/` (drives the M3/M4 SIEM data via MCP).
> Tags: (F)oundation (B)asic (I)ntermediate (A)dvanced. OSS-first (official MCP SDK, a local vector store, an OSS agent framework).

## Week 17 — MCP Fundamentals

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E1 | Diagram host/client/server for a 2-server agent (SIEM + K8s) | I | Each hop + control model labeled (`init.md` L204–L214) |
| E2 | Classify 10 SIEM ops into resources vs tools vs prompts | A | Each justified by control model; tools = write/action |
| E3 | Write the `initialize` request/response with a capability set | A | Valid JSON-RPC 2.0; capabilities negotiated |
| E4 | Compare stdio vs Streamable HTTP for local-dev vs shared server | I | Trade-offs (isolation, auth, scale) documented |

## Week 18 — MCP Implementations

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E5 | Run one server over stdio, then Streamable HTTP | A | Same tool reachable on both transports |
| E6 | Add a typed tool schema + input validation + structured tool errors | A | Bad args rejected; error is a tool error, not a crash |
| E7 | Add OAuth bearer validation + per-tool scope checks | A | Unauthenticated call rejected; over-scoped call denied |
| E8 | Design tool/resource + risk model for 3 of the six must-build servers | I | GitHub/FS/SIEM/Splunk/SNOW/K8s tools + risks listed |

## Week 19 — AI Agents

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E9 | Implement a bounded ReAct loop over 2 MCP tools + kill switch | I | Loop stops at step budget; kill switch works |
| E10 | Add short-term memory summarization under a token budget | I | Context stays within budget across steps |
| E11 | Write 5 evaluation cases (success + safety) for an investigation agent | I | Cases assert outcome + no unsafe action |

## Week 20 — Agentic Systems

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E12 | Build RAG over a small runbook corpus; measure retrieval on 5 queries | I | Top-k returns relevant chunks; precision recorded |
| E13 | Enforce structured output (Pydantic/JSON Schema) + repair retry | I | Invalid output fails closed then repairs |
| E14 | Indirect-prompt-injection test: malicious retrieved doc must NOT trigger a destructive tool | A | Injection attempt blocked + logged |

## Definition of "done"

- MCP server + agent code committed; evidence (init handshake, tool-call transcript, denied-authz sample, RAG retrieval, blocked injection) in `examples/`.
- Every tool call authorized server-side + audited; destructive tools gated.
- One-line reflection per exercise in project `notes.md`.
