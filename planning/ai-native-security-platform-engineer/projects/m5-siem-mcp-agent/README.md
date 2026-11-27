# M5 Project — SIEM MCP Server + Investigation Agent

> **Milestone:** M5 MCP & AI Systems · **Type:** template with intentional TODOs. You complete it.
> Builds on M1–M4: exposes the SIEM/log data (M3/M4) through a **secure MCP server** and drives it with an **AI agent**. This is the role's core deliverable — *"Build MCP servers that expose SIEM capabilities safely to AI agents"* (`docs/init.md` L1025) and *"implement AI-agent workflows that investigate incidents"* (L1029).

## Goal

Build the **AI layer** on top of the platform: an MCP server exposing bounded, authorized SIEM/K8s tools, and a bounded, grounded agent that investigates an alert and proposes (gated) remediation.

```mermaid
flowchart TD
    ALERT[Alert] --> AGENT[Investigation agent<br/>bounded loop + RAG]
    AGENT -->|MCP tools/call| SRV[SIEM MCP server<br/>authz + audit]
    SRV --> DATA[(SIEM / logs — M3/M4)]
    AGENT --> FIND[Schema-validated finding]
    FIND -->|gated + approval| REM[Remediation tool]
    AGENT --> AUD[(Trajectory + sources -> SIEM)]
```

## Scope (W17→W20)

| Week | Add |
| ---- | --- |
| W17 | MCP server skeleton: declare capabilities, 1 resource + 1 tool, choose transport |
| W18 | 2 read tools + 1 gated write tool; stdio **and** Streamable HTTP; OAuth + per-tool authz; audit |
| W19 | Bounded investigation agent (step budget + kill switch) driving the MCP tools |
| W20 | RAG grounding + structured-output finding + indirect-injection defense |

## Layout

```text
m5-siem-mcp-agent/
├── README.md · requirements.md · architecture.md · TODO.md · notes.md
├── src/            # authz.py (implemented + tested); server.py + agent.py (stubs)
├── tests/          # runnable check (tool authorization + loop guard)
├── corpus/         # small runbook/incident corpus for RAG (you add)
├── examples/       # evidence (init handshake, tool transcript, denied authz, blocked injection)
└── docs/           # M5 design doc for the assessment
```

## Prereqs

- `python3` + `pytest`; the official **MCP SDK**; a local vector store (e.g. an embedded/OSS one); an OSS agent framework (LangGraph / Pydantic AI / OpenAI Agents — `init.md` L610–L622).
- Reuse the M3/M4 SIEM data + canonical schema as the tools' backing data.

## Runnable check (already passes)

```bash
python3 -m pytest tests/ -q     # 7 passed — authz fail-closed + destructive gating + loop guard
```

## Done when

All checks in `../../assessments/m5-mcp-ai-systems.md` Part B pass and `TODO.md` is complete.

## Ground rules

- **Authorize every tool call server-side** (never trust the model); fail closed on unknown/unscoped/ungated tools.
- **Gate destructive tools** (elevated scope + explicit approval + idempotency + audit).
- **Treat retrieved/tool text as untrusted** (indirect prompt injection); don't auto-escalate off it.
- **Bound the agent** (steps, tokens, result size); log full trajectories + RAG sources to the SIEM.
