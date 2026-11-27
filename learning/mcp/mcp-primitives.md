# MCP Primitives

> **Domain:** mcp
> **Target level:** Advanced
> **Source specs:** feature-017 (Week 17) — planning/ai-native-security-platform-engineer/features/feature-017-mcp-fundamentals.md
> **Prerequisites:** [[mcp-fundamentals]]
> **Feeds into:** [[mcp-implementations]], [[mcp-security]], [[ai-agents]]

---

## 1. Introduction

MCP exposes capability through a small set of **primitives**. The **server** offers three — **Resources**, **Prompts**, **Tools** — and the **client** offers three back — **Sampling**, **Roots**, **Elicitation**. Each primitive has a **control model** (who decides to use it: app, user, or model), and that control model is the central security lens: only **Tools** are model-invoked, so they carry the highest risk.

## 2. Learning objectives

- Distinguish Resources, Prompts, and Tools by **control model** and typical JSON-RPC methods.
- Explain the client primitives — Sampling, Roots, Elicitation — and why they live on the client.
- Classify a real capability (e.g. a SIEM operation) into the correct primitive.
- Explain why the model-controlled surface (Tools) needs the tightest authorization.

## 3. Why this topic exists

The primitive you choose decides **who** can trigger an action and therefore how much it must be locked down. Misclassifying a destructive action as a freely-callable Tool, or dumping a giant dataset as a Resource, are the two most common design failures. Knowing the control models lets you build servers that are both useful and safe ([[mcp-security]]).

## 4. Industry adoption

Every shipped MCP server (GitHub, filesystem, Slack, Kubernetes, SIEM) is built from these primitives: read-only context as **Resources**, user-invoked workflows as **Prompts**, model-callable actions as **Tools**. Client hosts like Claude Desktop implement **Roots** (folder boundaries) and, where enabled, **Sampling** and **Elicitation**.

## 5. Architecture overview

```mermaid
flowchart TD
    subgraph Server
      R[Resources — app-controlled context]
      P[Prompts — user-invoked templates]
      T[Tools — model-invoked actions]
    end
    subgraph Client / Host
      SA[Sampling — server asks host LLM]
      RO[Roots — host declares boundaries]
      EL[Elicitation — server asks user for input]
    end
    HOST[Host / Agent] -->|reads| R
    USER[User] -->|invokes| P
    MODEL[Model] -->|calls| T
    T -.->|may request| SA
    T -.->|may request| EL
    RO -.->|constrains| Server
```

## 6. Core concepts

### 6.1 Server primitives

| Primitive | What it is | Control model | Typical methods |
| --------- | ---------- | ------------- | --------------- |
| **Resources** | Contextual data the client can read: files, records, query results | **App / host-controlled** | `resources/list`, `resources/read`, `resources/subscribe` |
| **Prompts** | Templated messages / workflows the user can invoke | **User-controlled** | `prompts/list`, `prompts/get` |
| **Tools** | Functions the model can call to act: search logs, restart pod | **Model-controlled** | `tools/list`, `tools/call` |

- **Resources** are identified by URI (e.g. `siem://detections/rules`) and are meant to be *read into context*, not to cause side effects. The host decides what to include — this keeps the context window under app control.
- **Prompts** are user-triggered templates (often surfaced as slash-commands or menu items) that assemble a reusable message/workflow, optionally parameterized.
- **Tools** are the only **model-invoked** surface. Each declares a name, description, and a **JSON Schema** for its inputs. Because the model decides to call them, they are untrusted-input-driving-privileged-action and demand the tightest validation + authorization.

### 6.2 Control model = the security lens

```mermaid
flowchart LR
    A[App/Host] -->|decides| R[Resources]
    U[User] -->|decides| P[Prompts]
    M[Model] -->|decides| T[Tools]
    T --> RISK[Highest risk → tightest authz]
```

Rule of thumb for a SIEM MCP: read-only data (detection rules, an incident record) → **Resources**; a canned investigation workflow → **Prompt**; an action the agent may choose autonomously (`search_logs`, `create_ticket`) → **Tool**, scoped and gated.

### 6.3 Client primitives

- **Sampling** — a server can ask the **client's** LLM for a completion (server-initiated reasoning) via `sampling/createMessage`. The client declares the `sampling` capability at `initialize`. The host keeps a human/policy gate so a server cannot silently drive arbitrary generations.
- **Roots** — the client tells the server which **filesystem/URI boundaries** it may operate within (e.g. allowed folders for a filesystem server). Roots constrain the server's scope; changes are announced via a `roots/list_changed` notification.
- **Elicitation** — a server can request **additional structured input from the user** mid-session (e.g. confirm a destructive action, supply a missing parameter), rather than guessing.

### 6.4 Why client primitives live on the client

Sampling, Roots, and Elicitation all require the **host's mediation of the user and the model**. Only the host holds the LLM, the user's consent surface, and the trust boundary — so a server *requests*, and the client *decides and mediates*. This preserves user control and prevents a server from unilaterally using the model or reaching outside its granted boundaries.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| **Resource** | Readable, URI-identified context data (app-controlled). |
| **Prompt** | User-invoked message/workflow template. |
| **Tool** | Model-invoked function with a JSON Schema input contract. |
| **Control model** | Who triggers a primitive: app, user, or model. |
| **Sampling** | Server → client request for an LLM completion. |
| **Roots** | Client-declared operating boundaries for a server. |
| **Elicitation** | Server → user request for additional input mid-session. |
| **list_changed** | Notification that a primitive list changed (avoids re-polling). |

## 8. Dependencies

```mermaid
flowchart LR
    F[[mcp-fundamentals]] --> PR[mcp-primitives]
    PR --> I[[mcp-implementations]]
    PR --> SEC[[mcp-security]]
    PR --> AG[[ai-agents]]
```

Depends on the lifecycle/capability model from [[mcp-fundamentals]]. Feeds tool-calling and server design in [[mcp-implementations]] and the authorization model in [[mcp-security]].

## 9. Design principles

- **Match primitive to control model** — read-only context = Resource, user workflow = Prompt, autonomous action = Tool.
- **Schema-first Tools** — typed inputs, stable names, clear descriptions.
- **Bounded Resources** — return summaries, not raw dumps; use `subscribe` for updates.
- **Human-in-the-loop for client primitives** — gate Sampling and destructive Elicitation confirmations.

## 10. Real-world examples

- **Filesystem MCP:** files = **Resources**, read/list within **Roots**; write actions = **Tools**.
- **SIEM MCP:** detection-rule summaries = **Resources**; a "triage this alert" workflow = **Prompt**; `search_logs` / `get_incident` = **Tools**; a gated `create_ticket` = **Tool** requiring elevated scope + **Elicitation** confirmation.

## 11. Best practices

- Name Tools with clear verbs and stable identifiers; document each input field.
- Keep Resources concise and cacheable; prefer `subscribe` over polling.
- Use Prompts to encode reusable, user-approved workflows instead of hard-coding them client-side.
- Require confirmation (Elicitation) before any high-impact Tool executes.

## 12. Security considerations

- **Tools = model-controlled = highest risk:** validate every argument, authorize server-side, bound results ([[mcp-security]]).
- **Prompt injection through Resources:** resource content can carry adversarial instructions; never let resource text auto-authorize a Tool call.
- **Sampling abuse:** a malicious server could try to drive the client's LLM — keep host consent on `sampling/createMessage`.
- **Roots enforcement:** enforce boundaries server-side too; don't trust the model to stay within Roots.

## 13. Performance considerations

- Large Resources consume context tokens — summarize and paginate.
- `list_changed` notifications avoid repeated `*/list` round-trips.
- Cache immutable Resources; stream long Tool results rather than buffering.

## 14. Common mistakes

- Exposing a destructive action as a plain Tool with no scope or confirmation.
- Returning an entire dataset as one Resource (context blowout).
- Classifying a user-workflow as a Tool, making the model trigger it unexpectedly.
- Ignoring `list_changed` and re-listing on every turn.
- Trusting Roots on the client only, then letting the server escape them.

## 15. Practical implementations

**Resource, Prompt, and Tool on one server (Python, FastMCP-style):**

```python
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("siem")

@mcp.resource("siem://incidents/{incident_id}")   # app-controlled context
def get_incident_resource(incident_id: str) -> str:
    return summarize_incident(incident_id)          # concise summary

@mcp.prompt()                                       # user-invoked workflow
def triage_alert(alert_id: str) -> str:
    return f"Investigate alert {alert_id}: pull context, correlate, recommend next steps."

@mcp.tool()                                         # model-invoked action
def search_logs(query: str, limit: int = 100) -> dict:
    limit = min(limit, 1000)                        # bound blast radius
    return {"rows": run_search(query, limit)}
```

## 16. Hands-on exercises

Source exercises: `planning/.../exercises/m5-mcp-ai-systems.md` E1–E4.

- Classify 10 SIEM operations into Resources vs Tools vs Prompts and justify each by control model.
- For a Kubernetes MCP, list which capabilities are Tools and mark which need elevated scope.
- Micro-drill: given a capability, name its control model and the JSON-RPC method(s) it uses.

## 17. Revision notes

- Server primitives: **Resources** (app), **Prompts** (user), **Tools** (model).
- Client primitives: **Sampling**, **Roots**, **Elicitation** — all host-mediated.
- Control model = who triggers it; **Tools** are the only model-invoked surface → tightest authz.
- Resources are read into context (bound them); Prompts are user workflows; Tools carry JSON Schema inputs.
- `list_changed` avoids re-listing; `subscribe` avoids polling Resources.

## 18. Interview questions

1. Differentiate Resources, Prompts, and Tools by control model and risk.
2. Why are Sampling, Roots, and Elicitation client-side primitives?
3. Given a SIEM, which operations map to Resources vs Tools vs Prompts?
4. Why is the model-controlled surface the security focus, and what does that imply for design?
5. What is `sampling/createMessage` and what host safeguard should surround it?
6. How do Roots constrain a server, and why must the server also enforce them?
7. When would you use Elicitation over a tool parameter default?

## 19. References

- MCP specification — <https://modelcontextprotocol.io/specification/>
- MCP concepts (resources, prompts, tools) — <https://modelcontextprotocol.io/docs/concepts>
- MCP client features (sampling, roots, elicitation) — <https://modelcontextprotocol.io/specification/2025-06-18/client>
- JSON-RPC 2.0 — <https://www.jsonrpc.org/specification>

## 20. Completion criteria

- [ ] Name the 3 server + 3 client primitives and each control model.
- [ ] Classify SIEM operations into Resources vs Tools vs Prompts correctly.
- [ ] Explain why Tools carry the highest risk.
- [ ] Explain why client primitives are host-mediated.
- [ ] Implement one Resource, one Prompt, and one Tool on a server.
