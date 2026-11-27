# MCP Fundamentals

> **Domain:** mcp
> **Target level:** Advanced
> **Source specs:** feature-017 (Week 17) — planning/ai-native-security-platform-engineer/features/feature-017-mcp-fundamentals.md
> **Prerequisites:** [[api-standardization]], [[oauth2-and-oidc]]
> **Feeds into:** [[mcp-primitives]], [[mcp-transports]], [[mcp-implementations]], [[mcp-security]], [[ai-agents]]

---

## 1. Introduction

The **Model Context Protocol (MCP)** is an open protocol that standardizes how AI applications connect to external data and tools. The source frames it as *"the AI equivalent of REST APIs"*: where an app once called a REST API and got a response, today the path is **AI Agent → MCP Client → MCP Server → Tools → APIs → Response**. MCP is the standardized seam between a model and everything your platform already exposes — SIEM, APIs, Kubernetes. All messages ride **JSON-RPC 2.0**.

## 2. Learning objectives

- Explain the **host / client / server** architecture and the 1:1 client↔server session model.
- Describe the **JSON-RPC 2.0** message model: requests, responses, notifications.
- Trace the connection **lifecycle**: `initialize` → capability negotiation → `initialized` → operation → shutdown.
- State why MCP collapses an **N×M** integration problem to **N+M**.
- Explain **context management**: what an MCP server contributes to the model's limited context window.

## 3. Why this topic exists

Without a standard, every AI app integrates every tool with a bespoke adapter — an **N×M** explosion. MCP collapses this to **N+M**: a capability is exposed **once** as an MCP server, and **any** MCP client can use it. This is the same standardization argument as REST/OpenAPI ([[api-standardization]]) applied to LLM tool use, and it is the direct enabler of the role's headline goal: *build MCP servers that expose SIEM capabilities safely to AI agents*.

## 4. Industry adoption

MCP was introduced and open-sourced by Anthropic (Nov 2024) and adopted broadly. Servers ship for **GitHub, filesystems, databases, Slack, Kubernetes, and SIEMs**; this curriculum requires building GitHub, Filesystem, SIEM, Splunk, ServiceNow, and Kubernetes MCPs. Hosts/clients include Claude Desktop, IDEs, and agent frameworks ([[ai-agents]]). The role sits where *AI + APIs + MCPs + Security + Observability* converge.

## 5. Architecture overview

Three roles. A **host** is the AI application; it runs one or more **clients**; each client keeps a **1:1** session with one **server**; a server exposes capabilities over a transport and fronts real APIs.

```mermaid
flowchart TD
    U[User] --> H[Host / AI Agent runtime]
    H --> C1[MCP Client A]
    H --> C2[MCP Client B]
    C1 -->|1:1 session| S1[MCP Server: SIEM]
    C2 -->|1:1 session| S2[MCP Server: Kubernetes]
    S1 --> API1[SIEM APIs]
    S2 --> API2[K8s API]
```

- **Host** — the AI application (agent runtime / chat app) that manages clients, aggregates capabilities, and enforces user consent.
- **Client** — a connector inside the host maintaining a **stateful 1:1** session with exactly one server.
- **Server** — a program exposing resources/tools/prompts over a transport; a local process or a remote service. MCP does **not** replace your APIs — it is the standardized, model-facing front door to them.

## 6. Core concepts

### 6.1 JSON-RPC 2.0 message model

MCP uses JSON-RPC 2.0 as its wire format. Three message kinds:

| Kind | Has `id`? | Direction | Meaning |
| ---- | --------- | --------- | ------- |
| **Request** | yes | either peer | expects a matching response |
| **Response** | yes (matches request) | either peer | carries `result` **or** `error` |
| **Notification** | no | either peer | one-way, no reply (e.g. `notifications/tools/list_changed`) |

Every request `id` must be unique within the session and non-null; the responder echoes it. An `error` object carries a numeric `code`, a `message`, and optional `data`. (Verify exact codes against the JSON-RPC 2.0 spec.)

### 6.2 Connection lifecycle & capability negotiation

The session is **stateful** and begins with a mandatory handshake:

```mermaid
sequenceDiagram
    participant C as Client (host)
    participant S as Server
    C->>S: initialize (protocolVersion, client capabilities, clientInfo)
    S-->>C: result (protocolVersion, server capabilities, serverInfo)
    C->>S: notifications/initialized
    Note over C,S: Operation phase — only negotiated capabilities are used
    C->>S: tools/list, resources/list, prompts/list, tools/call ...
    S-->>C: results / notifications
    Note over C,S: Shutdown — transport-level close
```

- `initialize` (client→server) declares the **protocol version** and the **client's** capabilities.
- The server replies with **its** capabilities and its chosen protocol version.
- The client sends `notifications/initialized`; normal operation begins.
- **Both peers must honor only the negotiated capabilities.** This is how MCP stays extensible without breaking peers: never assume a feature a peer did not declare.

### 6.3 Capabilities

Capabilities declared at `initialize` gate which features are usable. Server-side examples: `tools`, `resources`, `prompts` (each may advertise sub-features like `listChanged` or resource `subscribe`). Client-side examples: `sampling`, `roots`, `elicitation`. (Confirm exact capability keys against the current spec revision.)

### 6.4 Primitives (overview — detailed in [[mcp-primitives]])

- **Server primitives:** **Resources** (app-controlled context data), **Prompts** (user-controlled templates), **Tools** (model-controlled actions).
- **Client primitives:** **Sampling** (server asks the client's LLM to complete), **Roots** (client declares URI/filesystem boundaries), **Elicitation** (server requests more user input mid-session).

### 6.5 Context management

An MCP server's job is to feed the **right**, concise context into the model's limited context window: expose resources selectively, return small structured tool results, and never dump raw data (e.g. 10k log lines). Poor context management wastes tokens and degrades reasoning. Tie to chunking/compression practices from the data domain.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| **Host** | The AI application managing clients and user consent. |
| **Client** | In-host connector with a 1:1 stateful session to one server. |
| **Server** | Program exposing resources/tools/prompts over a transport. |
| **JSON-RPC 2.0** | The request/response/notification wire format MCP uses. |
| **Capability** | A feature a peer declares support for at `initialize`. |
| **Primitive** | A first-class MCP concept: resource, prompt, tool (server) / sampling, roots, elicitation (client). |
| **Transport** | How JSON-RPC bytes move: stdio or Streamable HTTP. |
| **Context window** | The model's finite token budget an MCP server helps populate. |

## 8. Dependencies

```mermaid
flowchart LR
    STD[[api-standardization]] --> F[mcp-fundamentals]
    OAUTH[[oauth2-and-oidc]] --> F
    JR[JSON-RPC 2.0] --> F
    F --> P[[mcp-primitives]]
    F --> T[[mcp-transports]]
    F --> I[[mcp-implementations]]
    F --> AG[[ai-agents]]
```

Builds on HTTP/JSON, JSON-RPC vs REST ([[api-standardization]]), and OAuth ([[oauth2-and-oidc]], used by the HTTP transport). Feeds primitives, transports, implementations, security, and the agents that consume MCP servers.

## 9. Design principles

- **Standardize the seam** — one protocol, many tools (N+M not N×M).
- **Capability negotiation** — declare and check; never assume a peer supports a feature.
- **Least privilege by primitive** — the model can only invoke **Tools**; scope them tightly ([[mcp-security]]).
- **Composability** — small focused servers over one monolith.
- **Concise context** — the context window is the scarce resource.

## 10. Real-world examples

- **GitHub MCP:** Claude → MCP Client → GitHub MCP Server → GitHub REST/GraphQL → repos/PRs/issues.
- **Splunk/SIEM MCP:** an agent → MCP → Splunk MCP → search logs → find incidents → report → (gated) actions. This is the M5 project.

## 11. Best practices

- Keep tool results small and structured; summarize, don't dump.
- Version your protocol handling; tolerate unknown capabilities gracefully.
- Give tools and resources clear, stable identifiers; document their schemas like OpenAPI ([[openapi-and-contracts]]).
- Prefer **stdio** for local/trusted servers; use **Streamable HTTP** only with auth + TLS ([[mcp-transports]]).

## 12. Security considerations

- **Tools are model-controlled** → treat tool inputs as untrusted; validate and authorize every call ([[mcp-security]]).
- **Prompt injection** via resource/tool content can steer tool calls — limit and sanitize what resources return.
- **Transport:** stdio confines to the local process; HTTP must use TLS + OAuth + origin checks.
- **Confused deputy:** a server acting with broad credentials on the model's behalf — scope credentials narrowly.

## 13. Performance considerations

- Context window is the scarce resource — return summaries, not dumps.
- Use `list_changed` notifications and resource `subscribe` instead of polling.
- For remote servers, reuse connections and stream results to cut latency across multi-step agent loops.

## 14. Common mistakes

- Assuming a capability a peer never declared (skipping negotiation) → runtime failures after an upgrade.
- Returning raw, unbounded data and blowing the context window.
- Treating tool arguments as trusted because "the model produced them."
- Running one giant server instead of focused, composable ones.
- Exposing an HTTP server without auth because "it worked over stdio."

## 15. Practical implementations

**Minimal server (Python, official SDK, FastMCP-style) — one tool + one resource:**

```python
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("siem")

@mcp.tool()
def search_logs(query: str, limit: int = 100) -> dict:
    """Model-controlled: run a bounded SIEM search."""
    limit = min(limit, 1000)                  # bound blast radius
    rows = run_search(query, limit)           # -> standardized API
    return {"count": len(rows), "rows": rows}

@mcp.resource("siem://detections/rules")
def detection_rules() -> str:
    """App-controlled: read-only context for the model."""
    return load_rules_summary()               # concise, not raw dumps

# Transport chosen at run time: stdio (local) or streamable-http (remote+auth).
```

**`tools/call` on the wire (conceptual JSON-RPC):**

```json
{"jsonrpc":"2.0","id":7,"method":"tools/call",
 "params":{"name":"search_logs","arguments":{"query":"failed login","limit":50}}}
```

## 16. Hands-on exercises

Source exercises: `planning/.../exercises/m5-mcp-ai-systems.md` E1–E4.

- Diagram the host/client/server architecture for a 2-server agent (SIEM + K8s).
- Classify 10 SIEM operations into resources vs tools vs prompts with justification.
- Write the `initialize` request/response pair with a chosen capability set.
- Micro-drill: mark each of `tools/call`, `notifications/initialized`, a `result` object as request / notification / response.

## 17. Revision notes

- MCP = AI equivalent of REST; standardizes model↔tool interaction over **JSON-RPC 2.0**; collapses N×M → N+M.
- Roles: **Host → Client (1:1) → Server → Tools/APIs**.
- Messages: request (has id) / response (result|error) / notification (no id).
- Lifecycle: `initialize` → negotiate capabilities → `initialized` → operate; honor only negotiated features.
- Server primitives: Resources (app), Prompts (user), Tools (model). Client: Sampling, Roots, Elicitation.
- Context management = feed the right, concise context; Tools are the risky, model-controlled surface.

## 18. Interview questions

1. Why is MCP called "the AI equivalent of REST APIs"? What does it standardize?
2. Explain the host / client / server roles and the 1:1 session model.
3. Walk through the `initialize` handshake and capability negotiation. Why must both peers honor negotiated capabilities only?
4. Name the three JSON-RPC message kinds and how MCP uses each.
5. What does "context management" mean for an MCP server, and why does it matter?
6. How does MCP turn an N×M integration problem into N+M?
7. Which primitive is model-controlled, and why does that make it the security focus?

## 19. References

- MCP specification — <https://modelcontextprotocol.io/specification/>
- MCP architecture — <https://modelcontextprotocol.io/specification/2025-06-18/architecture>
- JSON-RPC 2.0 — <https://www.jsonrpc.org/specification>
- MCP concepts (resources/tools/prompts) — <https://modelcontextprotocol.io/docs/concepts>

## 20. Completion criteria

- [ ] Draw and explain the AI-Agent → MCP Client → MCP Server → Tools → APIs flow.
- [ ] Explain why MCP is "the AI equivalent of REST APIs" and the N+M argument.
- [ ] Name the 3 server + 3 client primitives and who controls each.
- [ ] Trace an `initialize` handshake including capability negotiation.
- [ ] Explain what an MCP server contributes to the model's context window.
