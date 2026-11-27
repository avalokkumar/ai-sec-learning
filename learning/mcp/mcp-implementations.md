# MCP Implementations

> **Domain:** mcp
> **Target level:** Advanced
> **Source specs:** feature-018 (Week 18) — planning/ai-native-security-platform-engineer/features/feature-018-mcp-implementations.md
> **Prerequisites:** [[mcp-fundamentals]], [[mcp-primitives]], [[mcp-transports]], [[openapi-and-contracts]]
> **Feeds into:** [[mcp-security]], [[ai-agents]], [[siem-fundamentals]]

---

## 1. Introduction

Feature-017 covered *what* MCP is; this note is *how you build it well*. You implement servers over both transports, expose **Tools** the model can call, wire **tool calling** end to end (discovery → invocation → structured result → error handling), and apply **server design principles** so the result is focused, safe, and composable. The concrete goal: *build MCP servers that expose SIEM capabilities safely to AI agents*.

## 2. Learning objectives

- Build a server with the official **SDK** and run it over stdio and Streamable HTTP.
- Implement **tool calling** end to end with a **typed JSON Schema** input contract.
- Distinguish **protocol errors** (JSON-RPC `error`) from **tool errors** (`isError` result).
- Apply **server design principles**: focused scope, safe defaults, schema-first, bounded results, observable.
- Explain the design of the six must-build servers (GitHub, Filesystem, SIEM, Splunk, ServiceNow, Kubernetes).

## 3. Why this topic exists

An MCP tool call is **untrusted input driving a privileged action**. Getting the SDK wiring, schemas, result bounds, and error model right is the difference between a useful integration and a remote-code-exec-by-LLM. Building six servers forces reusable patterns: schema-first tools, scoped credentials, bounded results. (Auth/authz is deepened in [[mcp-security]].)

## 4. Industry adoption

Official SDKs (Python, TypeScript, and others) implement both transports plus auth scaffolding. Managed MCP **gateways and registries** are emerging for discovery + policy, tying into the M6 API gateway and tool-discovery work.

## 5. Architecture overview

```mermaid
flowchart TD
    AG[AI Agent / MCP Client] --> TR[Transport: stdio / Streamable HTTP]
    TR --> DISP[JSON-RPC dispatcher]
    DISP --> REG[Tool registry + JSON Schemas]
    REG --> VAL[Validate args against schema]
    VAL --> AUTHZ[Authorize + bound]
    AUTHZ --> H[Tool handler]
    H --> API[Standardized API]
    API --> BK[(SIEM / K8s / GitHub ...)]
    H --> AUD[(Audit log → SIEM)]
```

## 6. Core concepts

### 6.1 Tool calling end to end

```mermaid
sequenceDiagram
    participant M as Model
    participant C as Client
    participant S as Server
    C->>S: tools/list
    S-->>C: tools[] with JSON Schema inputs
    M->>C: choose tool + arguments
    C->>S: tools/call {name, arguments}
    S->>S: validate schema → authorize → execute (bounded)
    S-->>C: result (structured)  OR  result {isError:true, content}
    C->>M: result for continued reasoning
```

1. Client `tools/list` → server returns tools each with a **JSON Schema** for inputs.
2. Model chooses a tool and arguments.
3. Client `tools/call` → server **validates against the schema**, authorizes, executes.
4. Server returns a structured `result` — or a **tool error** the model can reason about.

### 6.2 Error model — protocol vs tool errors

| Error type | Wire form | Meaning | Who handles |
| ---------- | --------- | ------- | ----------- |
| **Protocol error** | JSON-RPC `error` object (`code`, `message`) | malformed request, unknown method, unauthorized, invalid params | the **client/host** |
| **Tool error** | successful `result` with `isError: true` + content | the tool ran but failed logically (e.g. query returned an API error) | the **model** reasons about it |

The distinction matters: a tool error is fed back to the model so it can adjust; a protocol error is a client-level fault. (Confirm the exact `isError` result shape against the current tools spec.)

### 6.3 Schema-first tools

Each tool declares a name, a description (the model reads it to decide when to call), and a **JSON Schema** input contract — the same discipline as OpenAPI for REST ([[openapi-and-contracts]]). Validate inputs against the schema **server-side** before executing; never rely on the model to conform.

### 6.4 Server design principles

- **Focused scope** — one domain per server (SIEM, K8s), composable, not a monolith.
- **Safe defaults** — read-only unless explicitly granted; **bounded** result sizes (context management).
- **Schema-first** — typed inputs/outputs, stable tool names.
- **Idempotent + observable** — instrument with OpenTelemetry; make destructive tools idempotent/confirmable.
- **Fail closed** — on validation or auth failure, deny.

### 6.5 The six must-build servers

| Server | Backing APIs | Example tools | Risk focus |
| ------ | ------------ | ------------- | ---------- |
| **GitHub** | GitHub REST/GraphQL | list PRs, read issue, comment | scope tokens to repo |
| **Filesystem** | local FS + Roots | read/list within roots | path traversal, roots boundary |
| **SIEM** | search/detection APIs | `search_logs`, `get_incident` | bounded queries, read-first |
| **Splunk** | Splunk REST/SPL | `run_search`, `list_alerts` | query cost, injection |
| **ServiceNow** | ITSM API | `create_ticket`, `update_incident` | write authz, audit |
| **Kubernetes** | K8s API | `get_pods`, `logs`, (`restart`) | destructive-tool gating |

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| **SDK** | Official MCP library (Python/TS) implementing transports, dispatch, primitives. |
| **Tool registry** | Server's set of declared tools + input schemas. |
| **JSON Schema** | Typed input contract for a tool's arguments. |
| **Protocol error** | JSON-RPC `error` — a client/transport-level fault. |
| **Tool error** | `result` with `isError:true` — a logical failure the model reasons about. |
| **Bounded result** | Size/cost-capped output protecting the context window. |
| **Idempotent tool** | Safe to retry; repeated calls don't multiply effects. |

## 8. Dependencies

```mermaid
flowchart LR
    F[[mcp-fundamentals]] --> I[mcp-implementations]
    P[[mcp-primitives]] --> I
    T[[mcp-transports]] --> I
    OA[[openapi-and-contracts]] --> I
    I --> SEC[[mcp-security]]
    I --> AG[[ai-agents]]
    I --> SIEM[[siem-fundamentals]]
```

Builds on the primitives, transports, and schema/contract discipline. Feeds the security hardening ([[mcp-security]]), the consuming agents ([[ai-agents]]), and the exposed SIEM data ([[siem-fundamentals]]).

## 9. Design principles

Focused scope · safe/read-only defaults · schema-first · bounded results · idempotent + observable · fail-closed on validation/auth errors · separate protocol errors from tool errors.

## 10. Real-world examples

- **SIEM MCP (M5 project):** `search_logs`, `get_incident` as read tools; `create_ticket` (ServiceNow) as a **gated write**; all behind OAuth + audit + OTel spans.
- **Kubernetes MCP:** `get_pods` / `logs` read-only by default; `restart_pod` requires elevated scope + confirmation.

## 11. Best practices

- Never pass model-provided strings into shells/queries unescaped ([[mcp-security]]).
- Cap result size and query cost; paginate and summarize.
- Give tools stable names + clear descriptions (the model relies on them).
- Test tools like APIs: schema validation, authz denials, and error paths in CI.
- Keep destructive tools separate, explicitly scoped, and confirmable.

## 12. Security considerations

- Validate/allow-list **every** tool argument; treat all inputs as untrusted.
- Enforce authorization **server-side** per tool — never trust the model to self-restrict.
- Audit-log every tool call (actor/agent, args, outcome) → SIEM.
- Full authn/authz, prompt-injection, and confused-deputy treatment in [[mcp-security]].

## 13. Performance considerations

- Stream long searches; bound + paginate to protect context and latency.
- Reuse connections across multi-step agent loops; cache immutable resources.
- Add **query-cost guards** on SIEM/Splunk tools to stop expensive model-issued queries.

## 14. Common mistakes

- No input schema / no server-side validation ("the model will send valid args").
- Conflating protocol errors and tool errors, so the model can't recover.
- Unbounded results that blow the context window.
- One monolithic server instead of focused, composable ones.
- Destructive tools with no scope gate, confirmation, or idempotency.

## 15. Practical implementations

**Same server, two transports, with bounds + audit (Python, FastMCP-style):**

```python
from mcp.server.fastmcp import FastMCP
import sys

mcp = FastMCP("siem")

@mcp.tool()
def search_logs(query: str, limit: int = 100) -> dict:
    """Run a bounded SIEM search. Args validated by schema from the type hints."""
    if len(query) > 2000:                       # bound input
        raise ValueError("query too long")      # -> protocol/tool error path
    limit = min(limit, 1000)                    # bound blast radius
    rows = siem_api.search(query, limit)        # scoped, least-privilege creds
    audit("search_logs", query=query, n=len(rows))   # -> SIEM audit
    return {"count": len(rows), "rows": rows[:limit]}

if __name__ == "__main__":
    mcp.run(transport="streamable-http" if "--http" in sys.argv else "stdio")
```

**Gated destructive tool (conceptual — authz detailed in [[mcp-security]]):**

```python
@mcp.tool()
def restart_pod(namespace: str, pod: str, ctx) -> dict:
    require_scope(ctx.token, "k8s:write")       # server-side authz
    assert_allowed_namespace(namespace)          # allow-list, no wildcards
    idem = idempotency_key(namespace, pod)       # idempotent destructive action
    audit("restart_pod", ns=namespace, pod=pod, actor=ctx.token.sub)
    return k8s_api.restart(namespace, pod, idem)
```

## 16. Hands-on exercises

Source exercises: `planning/.../exercises/m5-mcp-ai-systems.md` E5–E8.

- Run a server over stdio, then Streamable HTTP; document differences.
- Add a typed tool schema + input validation + structured tool errors.
- Design (on paper) the tool/resource + risk model for 3 of the six must-build servers.
- Milestone: build the SIEM MCP server — 2 read tools + 1 gated write tool, input validation, audit, OTel spans.

## 17. Revision notes

- Tool calling: `tools/list` → model picks → `tools/call` → **validate + authorize + execute** → structured result.
- Separate **protocol errors** (JSON-RPC `error`) from **tool errors** (`isError` result the model reasons about).
- Schema-first tools (JSON Schema), stable names, server-side validation.
- Server design: focused scope, read-only defaults, bounded results, idempotent/observable, fail closed.
- Six servers: GitHub, Filesystem, SIEM, Splunk, ServiceNow, Kubernetes.

## 18. Interview questions

1. Walk through tool calling end to end, from `tools/list` to a structured result.
2. Protocol error vs tool error — how is each represented and handled?
3. What are the server design principles that keep a SIEM MCP safe and composable?
4. Why validate tool inputs server-side against a schema even though the model produced them?
5. How would you design the Kubernetes MCP's `restart_pod` tool?
6. What makes a tool idempotent and why does it matter for destructive actions?
7. Contrast the risk focus of the GitHub, Filesystem, and SIEM servers.

## 19. References

- MCP specification — <https://modelcontextprotocol.io/specification/>
- MCP tools — <https://modelcontextprotocol.io/specification/2025-06-18/server/tools>
- MCP SDKs — <https://modelcontextprotocol.io/docs/sdk>
- JSON Schema — <https://json-schema.org/specification>
- JSON-RPC 2.0 — <https://www.jsonrpc.org/specification>

## 20. Completion criteria

- [ ] Run one server over stdio and the same server over Streamable HTTP.
- [ ] Implement a tool with a typed JSON Schema input + validation + structured tool errors.
- [ ] Explain protocol vs tool errors.
- [ ] State the server design principles and apply them.
- [ ] Describe the design of at least three of the six must-build servers.
