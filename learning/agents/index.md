# agents/ — LLMs in a loop with tools and memory

> **Domain:** agents
> **Weeks:** W19 (AI Agents) · W20 (Agentic Systems)
> **Level:** Intermediate throughout
> **Source specs:** feature-019 (Week 19), feature-020 (Week 20) — planning/ai-native-security-platform-engineer/features/

The `agents/` domain is the **decision layer at the top of the platform stack** — *Users → AI Agents → MCP → Standardized APIs → SIEM/Tools*. An agent is an LLM running in a loop with **tools** and **memory**, pursuing a goal: it observes, reasons, calls a tool (via [[mcp-implementations]]), observes the result, and repeats until done or a budget is spent. The payoff for this role is agents that **investigate incidents, query security data, and automate remediation** against the SIEM.

This domain builds directly on [[mcp-implementations]] (how agents get tools) and [[mcp-security]] (how those tools are exposed safely), and on [[siem-fundamentals]] (what the agents query). It moves from the raw agent loop ([[ai-agents]]) to grounding facts with retrieval ([[rag]]) to making the whole thing reliable and safe for production ([[agentic-systems]]).

---

## Notes in this domain

| Note | Covers | Level | Source |
| ---- | ------ | ----- | ------ |
| [[ai-agents]] | Agent loop; architectures (ReAct, plan-and-execute, reflection, supervisor); planning; memory; workflows vs agents; multi-agent; tool usage via MCP; evaluations | Intermediate | feature-019 |
| [[rag]] | Retrieval-augmented generation; chunking; embeddings; vector stores; similarity + re-ranking; grounding discipline; when to use RAG | Intermediate | feature-020 |
| [[agentic-systems]] | Context management; structured outputs; agent orchestration (routing, hand-off, state); agentic security (prompt injection, excessive agency, exfiltration) | Intermediate | feature-020 |

---

## Intra-domain topic flow

```mermaid
flowchart TD
    MCP[[mcp-implementations]] --> AG
    SEC[[mcp-security]] --> AGS
    SIEM[[siem-fundamentals]] --> AG

    AG[ai-agents<br/>loop · architectures · memory · workflows vs agents · multi-agent · evals]
    AG --> RAG[rag<br/>chunk · embed · vector store · retrieve · ground]
    AG --> AGS[agentic-systems<br/>context mgmt · structured outputs · orchestration · security]
    RAG --> AGS

    AGS --> PRJ[M5: SIEM MCP + grounded, gated agent]
    AGS --> M6[[security]]
```

## Suggested reading order

1. [[ai-agents]] — the mental model: the perceive→reason→act→observe loop, architectures, memory, and the key judgment of workflow vs autonomous agent.
2. [[rag]] — how the agent's long-term memory works: retrieve private/fresh facts and ground answers with citations.
3. [[agentic-systems]] — turn the raw agent into something production-safe: context discipline, structured outputs, explicit orchestration, and the agentic threat model.

## What "done" looks like for this domain

- Draw the agent loop and bound it (step/tool/token budgets, kill switch).
- Justify workflow vs autonomous agent for a given task.
- Build a RAG pipeline (chunk → embed → vector store → retrieve → ground) and measure retrieval precision.
- Enforce a structured-output schema; validate and repair.
- Orchestrate a routed, multi-step flow explicitly, with hand-off.
- Defend a RAG + tool agent against indirect prompt injection; gate destructive actions; log trajectories + sources.
- Build the M5 investigation agent: bounded loop, RAG-grounded findings, schema-validated output, gated remediation over the SIEM MCP.

## References (domain-wide, official)

- **MCP specification** — https://modelcontextprotocol.io/specification/
- **OWASP Top 10 for LLM Applications** — https://owasp.org/www-project-top-10-for-large-language-model-applications/
- **JSON Schema** — https://json-schema.org/specification
- **LangGraph** — https://langchain-ai.github.io/langgraph/ · **Pydantic AI** — https://ai.pydantic.dev/ · **CrewAI** — https://docs.crewai.com/
