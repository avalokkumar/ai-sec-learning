# M5 Project — Requirements

> Traceable to `learning_plan.md` L540–L630 + `assessments/m5-mcp-ai-systems.md` Part B.

## Functional

| # | Requirement | Source |
| - | ----------- | ------ |
| FR1 | MCP server declares capabilities via `initialize`; ≥1 resource + tools | feature-017 §5.3–5.4 |
| FR2 | Runs over **stdio** and **Streamable HTTP** (same tools) | feature-018 §5.1–5.2 |
| FR3 | ≥2 read tools (`search_logs`, `get_incident`), schema-typed + input-validated | feature-018 §5.3 |
| FR4 | ≥1 gated write tool (`create_ticket`/`restart_pod`) | feature-018 §5.7 |
| FR5 | OAuth 2.1 bearer validation on HTTP; per-tool scope authz | feature-018 §5.4–5.5 |
| FR6 | Bounded investigation agent (step budget + kill switch) over the tools | feature-019 §5.1 |
| FR7 | RAG grounding over a runbook/incident corpus with citations | feature-020 §5.1 |
| FR8 | Structured-output finding (schema-validated + repair) | feature-020 §5.3 |
| FR9 | Every tool call audited (actor/agent, args, outcome) → SIEM | feature-018 §5.6 |

## Non-functional / security

| # | Requirement |
| - | ----------- |
| NFR1 | Fail closed: unknown/unscoped/ungated tool = deny (see `authz.py`). |
| NFR2 | Destructive tools require elevated scope **+** explicit approval **+** idempotency. |
| NFR3 | Retrieved/tool content treated as untrusted (indirect prompt-injection defense). |
| NFR4 | Least-privilege downstream credentials; audience-bound tokens (RFC 8707). |
| NFR5 | Tool results bounded/summarized (context-window discipline). |
| NFR6 | No secrets/tokens logged; TLS on HTTP transport. |

## Out of scope (per source level)

- Frontier multi-agent research; production LLM hosting. (W19/W20 are **Intermediate** — `learning_plan.md` L600,L622.)
- Full deep security-engineering treatment → M6 W21 (`learning_plan.md` L648–L655).
