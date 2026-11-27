# M5 MCP & AI Systems — Quiz (Weeks 17–20)

> Answers + rationale in `m5-mcp-ai-systems-answers.md`. Tags: (F)/(B)/(I)/(A). Pass ≥ 80% per week.
> Scope strictly from `learning_plan.md` L540–L630 + `init.md` L181–L262,L509–L630,L847–L859.

## Week 17 — MCP Fundamentals (Advanced)

1. **(A · MCQ)** Which MCP primitive is *model-controlled*? (a) Resources (b) Prompts (c) Tools (d) Roots
2. **(A · MCQ)** MCP messages are encoded as: (a) gRPC (b) JSON-RPC 2.0 (c) GraphQL (d) SOAP
3. **(A · MCQ)** A 1:1 session is maintained between a server and a: (a) Host (b) Client (c) Tool (d) Resource
4. **(A · Conceptual)** Explain capability negotiation and why both peers must honor only negotiated capabilities.
5. **(A · Conceptual)** Why is MCP described as "the AI equivalent of REST APIs"? What does it standardize?
6. **(A · Scenario)** For a SIEM MCP server, classify: log search, incident record read, "summarize incident" template, create ticket — into resource/tool/prompt.
7. **(A · Debugging)** After a server adds a new capability, an agent's calls fail. Which lifecycle step is likely mishandled?

## Week 18 — MCP Implementations (Advanced)

1. **(A · MCQ)** For a remote, multi-client MCP server, choose: (a) stdio (b) Streamable HTTP (c) raw TCP (d) email
2. **(A · MCQ)** Deciding *which* tool a token may call is: (a) authentication (b) authorization (c) sampling (d) serialization
3. **(A · MCQ)** The legacy transport superseded by Streamable HTTP is: (a) stdio (b) HTTP+SSE (c) WebSocket (d) gRPC
4. **(A · Conceptual)** Why must tool authorization be enforced server-side, not by the model?
5. **(A · Conceptual)** What is a confused-deputy risk for an MCP server, and how do audience-bound tokens (RFC 8707) help?
6. **(A · Scenario)** Design auth + validation for a SIEM MCP: 2 read tools + 1 ServiceNow write tool.
7. **(A · Debugging)** An agent restarted a prod pod it shouldn't touch. Where did the design fail; give two fixes.

## Week 19 — AI Agents (Intermediate)

1. **(I · MCQ)** A predefined, branch-fixed sequence using an LLM at set points is a: (a) autonomous agent (b) workflow (c) swarm (d) RAG store
2. **(I · MCQ)** Long-term agent memory is typically backed by: (a) the prompt only (b) a vector/DB store (c) stdout (d) page cache
3. **(I · Conceptual)** Why prefer a workflow over an autonomous agent when the path is known?
4. **(I · Conceptual)** Contrast ReAct vs plan-and-execute; when does each fit?
5. **(I · Scenario)** Design a multi-agent SOC triage system and name two failure modes.
6. **(I · Debugging)** An agent loops forever calling the same tool. Give two mechanisms to stop it.

## Week 20 — Agentic Systems (Intermediate)

1. **(I · MCQ)** RAG primarily reduces: (a) latency (b) hallucination on private/fresh data (c) token cost (d) network hops
2. **(I · MCQ)** Schema-constrained JSON from a model is called: (a) sampling (b) structured output (c) a resource (d) a root
3. **(I · Conceptual)** Why treat retrieved documents (RAG context) as untrusted input?
4. **(I · Conceptual)** How does context management prevent both cost blowup and "lost in the middle"?
5. **(I · Scenario)** Design a grounded, structured, gated incident-investigation agent over the SIEM MCP.
6. **(I · Debugging)** RAG returns irrelevant chunks. List three levers to improve retrieval quality.

## Scoring

| Correct / 26 | Verdict |
| ------------ | ------- |
| ≥ 21 | Strong — proceed |
| 17–20 | Adequate — review weak weeks |
| < 17 | Repeat weak weeks before the M5 assessment |
