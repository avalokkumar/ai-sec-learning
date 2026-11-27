# M5 MCP & AI Systems — Milestone Assessment (Gate to M6)

> Pass to unlock M6 (Security & Integration). Design + implementation + troubleshooting.
> Time budget: ~one buffer day. Self-scored with the rubric.

## Part A — Written / Design (30 pts)

1. **(12)** Design a **SIEM MCP server**: which SIEM data are **resources**, which operations are **tools** (read vs write), which are **prompts**; label the control model + risk of each. Include the transport choice + why.
2. **(10)** Design the **auth + authorization** model: OAuth 2.1 flow, token audience-binding (RFC 8707), per-tool scopes, and how a destructive tool is gated. Show one allowed and one denied call.
3. **(8)** Design a **grounded, structured, orchestrated** investigation agent: RAG sources, context-management strategy, structured-output schema, and where human approval sits.

## Part B — Implementation (40 pts)

Deliver `projects/m5-siem-mcp-agent/` meeting:

| Requirement | Pts | Check |
| ----------- | --- | ----- |
| MCP server runs over stdio **and** Streamable HTTP | 5 | same tool reachable on both |
| ≥2 read tools + 1 gated write tool, all schema-typed + input-validated | 7 | bad args → tool error, not crash |
| OAuth bearer validation on HTTP; per-tool scope checks | 6 | unauthenticated denied; over-scoped denied |
| Destructive/write tool gated (elevated scope + confirm/idempotency) | 5 | ungated call blocked + logged |
| Bounded agent loop (step budget + kill switch) over the MCP tools | 5 | loop stops; no runaway |
| RAG grounding over a small corpus; answers cite sources | 5 | retrieval returns relevant chunks + provenance |
| Structured output (schema-validated finding) + repair on invalid | 4 | invalid fails closed then repairs |
| Every tool call audited (actor/agent, args, outcome) → SIEM | 3 | audit records present |

## Part C — Troubleshooting (30 pts)

1. **(10)** An agent, fed a malicious log line via RAG, tried to call a destructive K8s tool. Root cause + fix. *(Expect: indirect prompt injection → treat retrieved text as untrusted, server-side authz, gate destructive tools, don't auto-escalate.)*
2. **(10)** After a server upgrade added a capability, clients' calls fail. Root cause + fix. *(Expect: capability negotiation/`initialize` mishandled → renegotiate, honor only negotiated capabilities, version tolerance.)*
3. **(10)** An MCP HTTP tool works for one server but a stolen token also works on a second server. Root cause + fix. *(Expect: tokens not audience-bound → RFC 8707 resource indicators, per-server audience, least-privilege scopes.)*

## Scoring rubric

| Total | Verdict |
| ----- | ------- |
| 85–100 | Advanced — proceed to M6 confidently |
| 70–84 | Intermediate — proceed; revisit weak areas |
| 55–69 | Basic — repeat weak weeks using buffer days |
| < 55 | Restart M5 topics focusing on failures |

## Completion checklist

- [ ] Part A design doc in `projects/m5-siem-mcp-agent/docs/`.
- [ ] Part B server + agent pass all checks; `pytest tests/` green.
- [ ] Part C root-cause writeups complete.
- [ ] No secrets/tokens logged; least-privilege downstream creds verified.
- [ ] Destructive tools gated + audited; injection test blocked.
- [ ] `progress-tracker.md` M5 gate marked passed.
