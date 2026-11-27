# M5 MCP & AI Systems — Answer Key + Rationale

> For `m5-mcp-ai-systems.md`. Rationale cites `learning_plan.md` L540–L630 + `init.md` L181–L262,L509–L630.

## Week 17 — MCP Fundamentals

1. **(c) Tools.** Tools are model-controlled (the model decides to call them); Resources are app-controlled, Prompts user-controlled. This control model is the core security lens (feature-017 §5.4).
2. **(b) JSON-RPC 2.0.** MCP is built on JSON-RPC 2.0 (`init.md` L854): requests, responses, notifications.
3. **(b) Client.** A client maintains a 1:1 session with one server; a host coordinates multiple clients (feature-017 §5.1).
4. Each side declares supported capabilities at `initialize`; the server responds with its own. Both must use **only** the negotiated set for the session — this lets the protocol evolve without breaking peers, and prevents calling features a peer doesn't support.
5. Before: app → REST API → response. Now: AI Agent → MCP Client → MCP Server → Tools → APIs → response (`init.md` L202–L214). MCP standardizes model↔tool interaction so any client can use any tool (N+M, not N×M) — same benefit REST/OpenAPI gave services.
6. Log search = **Tool** (action, model-invoked); incident record read = **Resource** (app-controlled context); "summarize incident" = **Prompt** (user-invoked template); create ticket = **Tool** (write action, must be gated).
7. **Capability negotiation / `initialize`.** The client didn't (re)negotiate or isn't honoring the new capability; the lifecycle handshake must advertise + agree on capabilities before use.

## Week 18 — MCP Implementations

1. **(b) Streamable HTTP.** Remote, multi-client servers need the HTTP transport (with TLS + OAuth); stdio is local-only (feature-018 §5.1–5.2).
2. **(b) authorization.** Which token may call which tool = authorization (feature-003 RBAC/ABAC); authentication only proves identity.
3. **(b) HTTP+SSE.** The original SSE-based transport was superseded by Streamable HTTP (`init.md` L551; feature-018 §3).
4. The model is untrusted and steerable (prompt injection); it can be convinced to call anything. Only server-side checks (scope/role per tool) actually constrain actions. Never rely on the model to self-restrict.
5. Confused deputy = the server holds broad credentials and executes privileged actions on behalf of a possibly-manipulated model. Audience-binding tokens (RFC 8707) ties a token to one server so a token minted for server A can't be replayed against server B; combined with least-privilege downstream creds it limits blast radius.
6. Streamable HTTP + TLS; MCP server as OAuth resource server validating bearer tokens (audience, expiry, scope). Read tools require `siem:read`; the ServiceNow write tool requires `snow:write` + input validation + idempotency + audit + optional human approval. Deny anything unscoped (fail-closed).
7. Failure: destructive tool wasn't gated / authz not enforced server-side / no allow-list. Fixes (any two): require an elevated scope for `restart_pod`, namespace allow-list, human approval/elicitation, idempotency + audit, separate read vs write servers.

## Week 19 — AI Agents

1. **(b) workflow.** Fixed path with LLM at set points = workflow (predictable, testable); an autonomous agent decides the path dynamically (feature-019 §5.4).
2. **(b) a vector/DB store.** Long-term memory lives in an external store retrieved on demand (`init.md` L37); the prompt/context is short-term only.
3. Workflows are predictable, testable, cheaper, and auditable. If the path is known, autonomy adds cost, latency, and unpredictability for no benefit — reserve agents for genuinely dynamic tasks.
4. ReAct interleaves thought→action→observation each step (adaptive, more tokens); plan-and-execute plans up front then executes (cheaper reasoning, better for known multi-step tasks, brittle if the plan is wrong). Use ReAct for exploratory tasks, plan-and-execute for structured ones.
5. Supervisor routes to triage → enrichment → remediation-proposal sub-agents. Failure modes (two): error propagation/compounding across agents; coordination overhead + token blowup; also harder evaluation, deadlock/loops.
6. Any two: step/tool-call budget (max_steps), timeout, detect repeated identical calls, kill switch, require progress toward the goal.

## Week 20 — Agentic Systems

1. **(b) hallucination on private/fresh data.** RAG grounds the model on retrieved context instead of parametric memory (feature-020 §5.1).
2. **(b) structured output.** Schema-constrained JSON decoding (feature-020 §5.3).
3. Retrieved docs can contain adversarial text (indirect prompt injection) that hijacks the agent's plan or triggers tools. Treat as untrusted: delimit, never auto-authorize privileged actions from retrieved content.
4. Context management retrieves only what's needed (RAG top-k), summarizes history, and bounds tool results — keeping token cost down and avoiding "lost in the middle," where key facts buried in a huge context are ignored.
5. Orchestrator routes → RAG retrieves runbooks/prior incidents → agent reasons grounded → calls bounded SIEM MCP read tools → emits schema-validated finding `{severity, entities, action, confidence}` → gated remediation with approval → trajectory + sources logged to SIEM.
6. Any three: better chunking (size/overlap), stronger embeddings, add re-ranking, metadata filters, increase/tune top-k, hybrid (keyword + vector) search, clean/normalize the corpus.

## Grading

Count correct / 26. MCQ = exact letter; conceptual/scenario/debugging = key points present (see rubric in the quiz file).
