# M5 Project — TODO (you complete these)

> Implemented for you (tested): `src/authz.py` — per-tool authorization (fail-closed),
> destructive-tool gating, and the agent `LoopGuard`. Everything below is yours.

## Week 17 — MCP fundamentals

- [ ] Scaffold the MCP server with the official SDK; declare capabilities in `initialize`.
- [ ] Add 1 resource (e.g. `siem://detections/rules`) + 1 stub tool.
- [ ] Choose + document transport (stdio for local dev).
- [ ] Capture the `initialize` request/response in `examples/`.

## Week 18 — MCP implementations

- [ ] Implement `search_logs` + `get_incident` read tools with typed input schemas + validation.
- [ ] Implement 1 gated write tool; call `authorize(...)` at the choke point in `server.py`.
- [ ] Run the server over **stdio**, then **Streamable HTTP**; prove same tool reachable.
- [ ] Add OAuth bearer validation (audience/expiry/scope) on HTTP; map scopes → `authorize`.
- [ ] Audit every call (success + denial) to a SIEM sink; save a transcript to `examples/`.
- [ ] Save an over-scoped/unauthenticated **denied** call as evidence.

## Week 19 — AI agents

- [ ] Implement `llm_decide` + tool dispatch in `agent.py`; keep the `LoopGuard`.
- [ ] Add short-term memory summarization to stay under a token budget.
- [ ] Add 5 evaluation cases (success + safety) for the agent.

## Week 20 — agentic systems

- [ ] Build RAG over `corpus/` (chunk → embed → vector store → retrieve top-k); cite sources.
- [ ] Enforce a structured-output `Finding` schema + repair on invalid.
- [ ] Add an **indirect prompt-injection** test: a malicious retrieved doc must NOT trigger a destructive tool (save blocked attempt to `examples/`).

## Gate

- [ ] `pytest tests/` green (extend with your own tool/agent tests).
- [ ] All `assessments/m5-mcp-ai-systems.md` Part B checks pass.
- [ ] `notes.md` has a one-line reflection per exercise.
- [ ] `progress-tracker.md` M5 gate marked passed.
