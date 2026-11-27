# Feature 017 — MCP Fundamentals: Architecture, Resources, Tools, Prompts, Clients, Servers, Context Management, Transport Mechanisms (Week 17)

> **Milestone:** M5 MCP & AI Systems · **Week:** 17 · **Source:** `docs/learning_plan.md` L540–L563; depth from `docs/init.md` L181–L262 (What are MCPs), L509–L544 (Level 5), L847–L859 (MCP specs to read).
> **Week level (source):** **Advanced** (`learning_plan.md` L546–L548).
> **Target (source):** *"Understand how MCP standardizes tool interactions."* (`learning_plan.md` L561–L563).

---

## Title & Objectives

**Title:** How MCP standardizes tool interactions — the AI equivalent of REST APIs.

**Objectives:**

- Explain the MCP client–host–server architecture and the JSON-RPC 2.0 message model.
- Distinguish the three **server** primitives (Resources, Prompts, Tools) and the **client** primitives (Sampling, Roots, Elicitation).
- Describe the connection lifecycle: `initialize` → capability negotiation → operation → shutdown.
- Explain context management and the two transport mechanisms (stdio, Streamable HTTP).
- Connect MCP to the platform: it is the standardized layer AI agents use to reach your M1–M4 SIEM/APIs (`init.md` L204–L214).

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Draw the AI-Agent → MCP Client → MCP Server → Tools → APIs flow and explain each hop (`init.md` L204–L214) |
| C2 | Explain why MCP is "the AI equivalent of REST APIs" and what problem it standardizes (`init.md` L190) |
| C3 | Name the 3 server primitives + 3 client primitives and who controls each |
| C4 | Trace an `initialize` handshake incl. capability negotiation |
| C5 | Contrast Resources vs Tools vs Prompts by control model (app / model / user) |
| C6 | Explain stdio vs Streamable HTTP and when each applies |
| C7 | Explain context management (what an MCP server contributes to the model's context window) |

## Dependencies

- **Prereq:** feature-001 (HTTP/JSON), feature-002 (OpenAPI/JSON-RPC vs REST, AsyncAPI), feature-003 (OAuth2/OIDC — used by MCP HTTP auth).
- **Feeds:** feature-018 (MCP implementations + SIEM MCP), feature-019/020 (agents that consume MCP), M6 W23 (MCP integrations in the unified platform, `learning_plan.md` L699).

```mermaid
flowchart LR
    F001 & F002 & F003 --> F017[MCP Fundamentals]
    F017 --> F018[MCP Implementations]
    F017 --> F019[AI Agents]
    F018 --> M6[M6 Unified Platform §MCP integrations]
```

## Concepts covered (from `learning_plan.md` L552–L559)

MCP architecture · Resources · Tools · Prompts · Clients · Servers · Context management · Transport mechanisms. (Plus `init.md` L522–L536 adds Sampling, Authentication, Authorization, Context handling, Transport layers — Auth is developed in feature-018.)

---

## 1. Introduction

The **Model Context Protocol (MCP)** is an open protocol that standardizes how AI applications connect to external data and tools. The source frames it as *"the AI equivalent of REST APIs"* (`init.md` L190): before, an application called a REST API and got a response; today an **AI Agent → MCP Client → MCP Server → Tools → APIs → Response** (`init.md` L202–L214). MCP is the standardized seam between the model and everything your platform already exposes (SIEM, APIs, K8s). Messages use **JSON-RPC 2.0** (`init.md` L854).

## 2. Why this topic exists

Without a standard, every AI app integrates every tool with a bespoke adapter — an N×M explosion. MCP collapses this to N+M: a tool is exposed once as an MCP **server**, and any MCP **client** can use it. This is the same standardization argument as REST/OpenAPI (feature-002) applied to LLM tool use, and it is the direct enabler of the role's goal: *"Build MCP servers that expose SIEM capabilities safely to AI agents"* (`init.md` L1025).

## 3. Historical background

- **Function/tool calling** (per-vendor) — models emit structured calls, but each app wires tools manually.
- **MCP (Nov 2024, Anthropic, open-sourced)** — a vendor-neutral protocol standardizing discovery + invocation + context sharing.
- **Transport evolution** — original **HTTP+SSE** transport was replaced by **Streamable HTTP** (2025-03-26 spec); `init.md` L549–L553 lists stdio, SSE, streamable HTTP, so SSE is covered as legacy.
- **Authorization** — OAuth 2.1-based authorization framework added for HTTP transport (2025 spec revisions; developed in feature-018).

## 4. Industry adoption

MCP servers ship for GitHub, filesystems, databases, Slack, Kubernetes, and SIEMs; the source explicitly requires building GitHub, Filesystem, SIEM, Splunk, ServiceNow, and Kubernetes MCPs (`init.md` L564–L575). Clients/hosts include Claude Desktop, IDEs, and agent frameworks (feature-019). The role sits where *"AI + APIs + MCPs + Security + Observability"* converge (`init.md` L260).

## 5. Core concepts

### 5.1 Architecture: host, client, server

- **Host** — the AI application (e.g., the agent runtime / chat app) that manages one or more clients.
- **Client** — a connector inside the host; maintains a **1:1** session with one server.
- **Server** — a program exposing capabilities (resources/tools/prompts) over a transport. Local process or remote service.

```mermaid
flowchart TD
    U[User] --> H[Host / AI Agent]
    H --> C1[MCP Client A] --> S1[MCP Server: SIEM]
    H --> C2[MCP Client B] --> S2[MCP Server: Kubernetes]
    S1 --> API1[SIEM APIs]
    S2 --> API2[K8s API]
```

### 5.2 Message model — JSON-RPC 2.0

Three message kinds (`init.md` L854):

- **Requests** — expect a response (have `id`).
- **Responses** — success `result` or `error` for a given `id`.
- **Notifications** — one-way, no `id` (e.g., `notifications/tools/list_changed`).

### 5.3 Lifecycle & capability negotiation

`initialize` (client→server) declares protocol version + client capabilities; server replies with its capabilities; client sends `notifications/initialized`. **Both sides must honor only the negotiated capabilities** for the session — this is how MCP stays extensible without breaking peers.

### 5.4 Server primitives (what a server offers)

| Primitive | What it is | Control model |
| --------- | ---------- | ------------- |
| **Resources** | Contextual data the client can read (files, records, query results) | **App/host-controlled** |
| **Prompts** | Templated messages/workflows the user can invoke | **User-controlled** |
| **Tools** | Functions the model can call to act (search logs, restart pod) | **Model-controlled** |

The control model is the key security lens: only **Tools** are model-invoked, so they carry the highest risk and need the tightest authorization (feature-018).

### 5.5 Client primitives (what a client offers back)

- **Sampling** — the server can ask the client's LLM for a completion (server-initiated reasoning); client declares `sampling` capability at init.
- **Roots** — the client tells the server which filesystem/URI boundaries it may operate within.
- **Elicitation** — the server can request additional input from the user mid-session.

### 5.6 Context management

An MCP server's job is to feed the **right** context into the model's limited context window: expose resources selectively, return concise tool results, and avoid dumping raw data. Poor context management (returning 10k log lines) wastes tokens and degrades reasoning — tie to chunking/compression from feature-013.

### 5.7 Transport mechanisms

- **stdio** — server runs as a subprocess; JSON-RPC over stdin/stdout. Local, simple, no network exposure.
- **Streamable HTTP** — single HTTP endpoint; supports request/response + server-streamed messages. For remote/multi-client servers; needs auth (feature-018).
- **HTTP+SSE** — legacy transport, superseded by Streamable HTTP (`init.md` L551).

## 6. Architecture — MCP inside the platform

```mermaid
flowchart TD
    AG[AI Security Agent] --> MC[MCP Client]
    MC -->|stdio| LS[Local MCP server: filesystem]
    MC -->|Streamable HTTP + OAuth| RS[Remote MCP server: SIEM]
    RS --> STD[Standardized APIs M6] --> SIEM[(SIEM / logs M3-M4)]
```

MCP does not replace your APIs — it is the standardized, model-facing front door to them (`init.md` L204–L214, L22–L24).

## 7. Components

Host runtime · MCP client(s) · MCP server(s) · transport (stdio / Streamable HTTP) · capability registry · resource providers · tool handlers · prompt templates · (for HTTP) an OAuth authorization server (feature-018).

## 8. Workflows

- **Connect:** client spawns/dials server → `initialize` → negotiate capabilities → `initialized`.
- **Discover:** client calls `tools/list`, `resources/list`, `prompts/list`.
- **Use a tool:** model selects a tool → client sends `tools/call` → server executes → returns structured result → model continues.
- **Read a resource:** host reads `resources/read` to inject context.
- **Sampling (optional):** server sends `sampling/createMessage` → client's LLM responds.

## 9. Design principles

- **Standardize the seam** — one protocol, many tools (N+M not N×M).
- **Least privilege by primitive** — model can only invoke Tools; scope them tightly.
- **Capability negotiation** — never assume a peer supports a feature; declare + check.
- **Composability** — small focused servers over one monolith (feature-018 §server design).

## 10. Best practices

- Keep tool results small + structured (context management; feature-013 chunking).
- Version your protocol handling; tolerate unknown capabilities gracefully.
- Name tools + resources with clear, stable identifiers; document schemas (like OpenAPI, feature-002).
- Prefer stdio for local/trusted; Streamable HTTP only with auth + transport security.

## 11. Security considerations

- **Tools are model-controlled** → treat tool inputs as untrusted; validate + authorize every call (feature-003, feature-018).
- **Prompt injection** via resource content can steer tool calls — sanitize/limit what resources return.
- **Transport:** stdio confines to the local process; HTTP must use TLS + OAuth + origin checks.
- **Confused-deputy risk:** an MCP server acting with broad credentials on behalf of the model — scope credentials narrowly (feature-018 §security).

## 12. Performance considerations

- Context window is the scarce resource — return summaries, not dumps.
- `list_changed` notifications avoid re-listing; subscribe to resource updates instead of polling.
- For remote servers, connection reuse + streaming reduce latency on multi-step agent loops.

## 13. Real-world examples

- **GitHub MCP:** Claude → MCP → GitHub MCP → GitHub APIs → repos/PRs/issues (`init.md` L222–L236).
- **Splunk/SIEM MCP:** OpenAI → MCP → Splunk MCP → search logs → find incidents → report → actions (`init.md` L240–L254).

## 14. Practical implementations

**Minimal MCP server (Python, conceptual — tool + resource):**

```python
# Conceptual shape using the official MCP Python SDK (FastMCP-style).
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("siem")

@mcp.tool()
def search_logs(query: str, limit: int = 100) -> list[dict]:
    """Model-controlled tool: run a bounded SIEM search. Validate + cap limit."""
    limit = min(limit, 1000)                 # bound blast radius (feature-018 security)
    return run_search(query, limit)          # -> standardized API (M6)

@mcp.resource("siem://detections/rules")
def detection_rules() -> str:
    """App-controlled resource: read-only context for the model."""
    return load_rules_summary()              # concise, not raw dumps (context mgmt)

# Transport chosen at run time: stdio (local) or streamable-http (remote+auth).
```

**JSON-RPC `tools/call` on the wire (conceptual):**

```json
{"jsonrpc":"2.0","id":7,"method":"tools/call",
 "params":{"name":"search_logs","arguments":{"query":"failed login","limit":50}}}
```

## 15. Interview questions

1. Why is MCP called "the AI equivalent of REST APIs"? What does it standardize?
2. Differentiate Resources, Prompts, and Tools by control model and risk.
3. Walk through the `initialize` handshake and capability negotiation.
4. stdio vs Streamable HTTP — trade-offs and when to use each?
5. What are Sampling, Roots, and Elicitation, and why are they client-side?
6. How does an MCP server manage context to protect the model's window?
7. Where does prompt injection enter an MCP system, and how do you defend?

## 16. Quiz questions (answers in `quizzes/m5-mcp-ai-systems-answers.md`)

- **(A · MCQ)** Which primitive is model-controlled? (a)Resources (b)Prompts (c)Tools (d)Roots
- **(A · MCQ)** MCP messages use: (a)gRPC (b)JSON-RPC 2.0 (c)GraphQL (d)SOAP
- **(A · Conceptual)** Explain capability negotiation and why both peers must honor it.
- **(A · Scenario)** Design the primitive breakdown for a SIEM MCP server (which data = resources, which actions = tools).
- **(A · Debugging)** An agent's tool calls fail after a server upgrade added a new capability. What lifecycle step is likely mishandled?

## 17. Exercises (see `exercises/m5-mcp-ai-systems.md` E1–E4)

1. Diagram the host/client/server architecture for a 2-server agent (SIEM + K8s).
2. Classify 10 SIEM operations into resources vs tools vs prompts with justification.
3. Write the `initialize` request/response pair with a chosen capability set.
4. Compare stdio vs Streamable HTTP for a local dev server vs a shared team server.

## 18. Milestone exercises (M5 project)

- Scaffold the SIEM MCP server skeleton (`projects/m5-siem-mcp-agent/`): declare capabilities, stub one resource + one tool, choose transport.

## 19. References (official)

- **MCP specification** — <https://modelcontextprotocol.io/specification/> (`init.md` L852)
- **MCP architecture** — <https://modelcontextprotocol.io/specification/2025-11-25/architecture>
- **JSON-RPC 2.0** — <https://www.jsonrpc.org/specification> (`init.md` L854)
- **MCP concepts (resources/tools/prompts)** — <https://modelcontextprotocol.io/docs/concepts>
- **AsyncAPI / OpenAPI** (contrast) — `init.md` L856–L858

## 20. Revision notes (also `revisions/m5.md`)

- MCP = AI equivalent of REST; standardizes model↔tool interactions over JSON-RPC 2.0.
- Roles: Host → Client (1:1) → Server → Tools/APIs.
- Server primitives: Resources (app), Prompts (user), Tools (model). Client: Sampling, Roots, Elicitation.
- Lifecycle: initialize → negotiate capabilities → operate; honor only negotiated features.
- Transports: stdio (local), Streamable HTTP (remote+auth); SSE is legacy.
- Context management = feed the right, concise context; tools are the risky, model-controlled surface.

---

## Recommended target level

**Advanced** (`learning_plan.md` L548). You should be able to reason about protocol design, primitive control models, and security seams — not just call an SDK.

## Completion criteria (Week 17)

- [ ] C1–C7 met.
- [ ] Exercises E1–E4 done.
- [ ] Week-17 quiz ≥ 80%.
- [ ] SIEM MCP server skeleton scaffolded in the M5 project.
- [ ] Target met: can explain how MCP standardizes tool interactions (`learning_plan.md` L563).
