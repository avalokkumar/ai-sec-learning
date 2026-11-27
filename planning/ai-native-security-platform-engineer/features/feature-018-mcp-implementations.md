# Feature 018 — MCP Implementations: stdio, Streamable HTTP, Tool Calling, Authentication, Security, Server Design Principles (Week 18)

> **Milestone:** M5 MCP & AI Systems · **Week:** 18 · **Source:** `docs/learning_plan.md` L567–L588; depth from `docs/init.md` L509–L576 (Level 5: transports, auth, must-build servers), L847–L859 (MCP specs), L634–L687 (auth foundations reused).
> **Week level (source):** **Advanced** (`learning_plan.md` L573–L575).
> **Target (source):** *"Build MCP integrations confidently."* (`learning_plan.md` L586–L588).

---

## Title & Objectives

**Title:** Building real MCP servers — transports, tool calling, authentication, security, and server design.

**Objectives:**

- Implement both transports: **stdio** (local subprocess) and **Streamable HTTP** (remote/multi-client); understand legacy SSE.
- Implement **tool calling** end to end: discovery → invocation → structured result → error handling.
- Secure an MCP server: **authentication** (OAuth 2.1 for HTTP), authorization, input validation, least privilege.
- Apply **server design principles** to build a **SIEM MCP** (and understand GitHub/Filesystem/Splunk/ServiceNow/Kubernetes MCPs — `init.md` L564–L575).

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Run one server over stdio and the same server over Streamable HTTP |
| C2 | Implement a tool with a typed input schema + validation + structured errors |
| C3 | Add OAuth 2.1 auth to the HTTP transport; reject unauthenticated calls |
| C4 | Enforce authorization (scope/role) per tool; deny an over-privileged call |
| C5 | Apply server design principles: focused scope, safe defaults, bounded results |
| C6 | Explain the design of GitHub / Filesystem / SIEM / Splunk / ServiceNow / K8s MCPs (`init.md` L564–L575) |
| C7 | Demonstrate a defense against prompt-injection-driven tool abuse |

## Dependencies

- **Prereq:** feature-017 (MCP fundamentals), feature-003 (OAuth2/OIDC/JWT/mTLS), feature-002 (schemas/contracts), feature-014 (SIEM data to expose).
- **Feeds:** feature-019/020 (agents call these servers), M5 project (SIEM MCP + agent), M6 W23 (MCP integrations in unified platform).

```mermaid
flowchart LR
    F017 & F003 & F014 --> F018[MCP Implementations]
    F018 --> PRJ[M5 SIEM MCP + agent]
    F018 --> M6[M6 §MCP integrations]
```

## Concepts covered (from `learning_plan.md` L579–L584)

stdio · Streamable HTTP · Tool calling · Authentication · Security · Server design principles. (Plus `init.md` L549–L557 SSE + agent architectures; L528–L534 sampling/authn/authz/context; L564–L575 must-build servers.)

---

## 1. Introduction

Feature-017 covered *what* MCP is; this week is *how you build it well*. You implement servers over both transports, expose **tools** the model can call safely, and put real **authentication + authorization + security** around them — because the moment a model can invoke a tool that restarts a pod or queries all logs, the server is a security boundary, not a convenience. The concrete goal from the source: *"Build MCP servers that expose SIEM capabilities safely to AI agents"* (`init.md` L1025).

## 2. Why this topic exists

An MCP tool call is *untrusted input driving a privileged action*. Getting transport, auth, and validation right is the difference between a useful integration and a remote-code-exec-by-LLM. The source lists six servers to build (`init.md` L564–L575), which forces the reusable patterns: schema-first tools, scoped credentials, bounded results.

## 3. Historical background

- **stdio first** — earliest MCP servers ran as local subprocesses.
- **HTTP+SSE → Streamable HTTP** — remote transport consolidated onto a single endpoint (2025-03-26); SSE retained as legacy (`init.md` L551).
- **Authorization framework** — OAuth 2.1-based auth standardized for HTTP transport (2025 spec), building on feature-003 (RFC 6749/6750, PKCE, resource indicators RFC 8707).

## 4. Industry adoption

Official SDKs (Python, TypeScript, others) implement both transports + auth scaffolding. Managed MCP gateways and registries are emerging for discovery + policy (ties to M6 API gateway + tool discovery, `init.md` L1030).

## 5. Core concepts

### 5.1 stdio transport

Server = subprocess; client writes JSON-RPC to stdin, reads from stdout; stderr for logs. No network surface → strong isolation. Ideal for local, trusted tools (filesystem MCP).

### 5.2 Streamable HTTP transport

Single HTTP endpoint handles POSTed JSON-RPC and can stream server→client messages. Enables remote, multi-client, horizontally scaled servers — but now needs TLS, auth, origin validation, and session handling.

### 5.3 Tool calling (end to end)

1. Client `tools/list` → server returns tools + JSON Schema for inputs.
2. Model chooses a tool + arguments.
3. Client `tools/call` → server **validates against schema**, authorizes, executes.
4. Server returns structured `result` (or a tool error the model can reason about).

Distinguish **protocol errors** (JSON-RPC `error`) from **tool errors** (successful call, `isError` result) — the model handles them differently.

### 5.4 Authentication

- **stdio:** trust derives from the local process/OS; no network auth.
- **Streamable HTTP:** OAuth 2.1 — bearer access tokens (RFC 6750), PKCE, short-lived tokens; the MCP server is an OAuth **resource server** validating tokens; audience-bind tokens (RFC 8707) to prevent token reuse across servers (feature-003).

### 5.5 Authorization

Per-tool scopes/roles (RBAC/ABAC — feature-003). Map OAuth scopes → allowed tools. A read-only agent must not reach a `restart_pod` tool. Enforce **server-side**; never trust the model to self-restrict.

### 5.6 Security

- Validate + bound every tool argument (limits, allow-lists, no shell interpolation).
- **Prompt-injection defense:** resource/tool outputs can contain adversarial text; don't let tool results auto-authorize further privileged calls; keep a human/policy gate on high-impact tools.
- **Confused deputy:** scope the server's downstream credentials to the minimum; don't run the SIEM MCP as admin.
- Audit-log every tool call (who/agent, args, outcome) — feeds M3 SIEM.

### 5.7 Server design principles

- **Focused scope** — one domain per server (SIEM, K8s), composable (feature-006 platform thinking).
- **Safe defaults** — read-only unless explicitly granted; bounded result sizes (context mgmt).
- **Schema-first** — typed inputs/outputs (like OpenAPI, feature-002); stable tool names.
- **Idempotent + observable** — instrument with OTel (feature-010); make destructive tools idempotent/confirmable.

### 5.8 The six must-build servers (`init.md` L564–L575)

| Server | Backing APIs | Notable tools (examples) | Risk focus |
| ------ | ------------ | ------------------------ | ---------- |
| **GitHub** | GitHub REST/GraphQL | list PRs, read issue, comment | scope tokens to repo |
| **Filesystem** | local FS + Roots | read/list within roots | path traversal, roots boundary |
| **SIEM** | search/detection APIs | search_logs, get_incident | bounded queries, read-first |
| **Splunk** | Splunk REST/SPL | run_search, list_alerts | query cost, injection |
| **ServiceNow** | ITSM API | create_ticket, update_incident | write authz, audit |
| **Kubernetes** | K8s API | get_pods, logs, (restart) | destructive-tool gating |

## 6. Architecture — a secured remote MCP server

```mermaid
flowchart TD
    AG[AI Agent / MCP Client] -->|Bearer token| GW[TLS + OAuth resource-server check]
    GW --> AUTHZ[Per-tool scope/role check]
    AUTHZ --> H[Tool handler: validate args + bound]
    H --> API[Standardized API M6] --> SIEM[(SIEM / K8s)]
    H --> AUD[(Audit log -> M3 SIEM)]
    AUTHZ -.deny.-> ERR[403 / tool error]
```

## 7. Components

Transport layer (stdio / Streamable HTTP) · JSON-RPC dispatcher · tool registry + schemas · OAuth resource-server validator · authz policy · input validators · downstream API clients (scoped creds) · audit logging · OTel instrumentation.

## 8. Workflows

- **Expose a new tool:** define schema → implement handler w/ validation + authz → bound results → add audit + tests → register.
- **Add auth to HTTP server:** register OAuth client → validate bearer tokens (audience, scope, expiry) → map scopes to tools.
- **Gate a destructive tool:** require elevated scope + confirmation/elicitation + idempotency key + audit.

## 9. Design principles

Focused scope · safe/read-only defaults · schema-first · least-privilege downstream creds · server-side authz · observable + audited · fail-closed on validation/auth errors.

## 10. Best practices

- Never pass model-provided strings into shells/queries unescaped (injection).
- Cap result size + query cost; paginate (feature-002) and summarize (feature-013).
- Short-lived, audience-bound tokens; rotate + never log secrets (feature-003).
- Test tools like APIs: schema validation, authz denials, error paths in CI.
- Keep destructive tools separate + explicitly scoped + confirmable.

## 11. Security considerations

- **Untrusted tool inputs** — validate/allow-list everything.
- **Prompt injection → tool abuse** — high-impact tools need policy/human gate; don't chain privileged calls off attacker-controllable text.
- **Token/credential scope** — audience-bind (RFC 8707); least privilege downstream; no confused deputy.
- **Transport** — TLS everywhere for HTTP; origin/session validation; stdio stays local.
- **Auditability** — every call logged to SIEM; enables detection of agent misuse.

## 12. Performance considerations

- Streaming results for long searches; bound + paginate to protect context + latency.
- Connection reuse for multi-step agent loops; cache immutable resources.
- Query-cost guards on SIEM/Splunk tools to prevent expensive model-issued queries.

## 13. Real-world examples

- **SIEM MCP (this milestone's project):** `search_logs`, `get_incident` as read tools; `create_ticket` (ServiceNow) as a gated write; all behind OAuth + audit.
- **Kubernetes MCP:** `get_pods`/`logs` read-only by default; `restart_pod` requires elevated scope + confirmation.

## 14. Practical implementations

**Same server, two transports (Python, conceptual):**

```python
from mcp.server.fastmcp import FastMCP
mcp = FastMCP("siem")

@mcp.tool()
def search_logs(query: str, limit: int = 100) -> dict:
    if len(query) > 2000:                 # bound input
        raise ValueError("query too long")
    limit = min(limit, 1000)              # bound blast radius
    rows = siem_api.search(query, limit)  # scoped, least-privilege creds
    audit("search_logs", query=query, n=len(rows))   # -> M3 SIEM
    return {"count": len(rows), "rows": rows[:limit]}

if __name__ == "__main__":
    import sys
    mcp.run(transport="streamable-http" if "--http" in sys.argv else "stdio")
```

**Authorization gate for a destructive tool (conceptual):**

```python
@mcp.tool()
def restart_pod(namespace: str, pod: str, ctx) -> dict:
    require_scope(ctx.token, "k8s:write")     # server-side authz (feature-003)
    assert_allowed_namespace(namespace)        # allow-list, no wildcards
    idem = idempotency_key(namespace, pod)     # idempotent destructive action
    audit("restart_pod", ns=namespace, pod=pod, actor=ctx.token.sub)
    return k8s_api.restart(namespace, pod, idem)
```

## 15. Interview questions

1. stdio vs Streamable HTTP — implementation + security differences?
2. How does OAuth 2.1 secure an MCP HTTP server? What is the server's OAuth role?
3. Protocol error vs tool error — how should each be represented and handled?
4. How do you stop a prompt-injected model from abusing a destructive tool?
5. Why audience-bind tokens (RFC 8707) across multiple MCP servers?
6. What server design principles keep a SIEM MCP safe and composable?
7. Walk through securing the Kubernetes MCP's `restart_pod`.

## 16. Quiz questions (answers in `quizzes/m5-mcp-ai-systems-answers.md`)

- **(A · MCQ)** For a remote, multi-client MCP server you choose: (a)stdio (b)Streamable HTTP (c)raw TCP (d)email
- **(A · MCQ)** Enforcing which tool a token may call is: (a)authentication (b)authorization (c)serialization (d)sampling
- **(A · Conceptual)** Why must authorization be enforced server-side, not by the model?
- **(A · Scenario)** Design auth + validation for a SIEM MCP with read tools and one ServiceNow write tool.
- **(A · Debugging)** An agent restarted a prod pod it shouldn't touch. Where did the design fail and how do you fix it?

## 17. Exercises (see `exercises/m5-mcp-ai-systems.md` E5–E8)

1. Run a server over stdio, then Streamable HTTP; document differences.
2. Add a typed tool schema + input validation + structured tool errors.
3. Add OAuth bearer validation + per-tool scope checks; prove a denial.
4. Design (on paper) the tool/resource + risk model for 3 of the six must-build servers.

## 18. Milestone exercises (M5 project)

- Build the **SIEM MCP server**: 2 read tools + 1 gated write tool, OAuth on HTTP, input validation, audit logging, OTel spans.

## 19. References (official)

- **MCP specification** — <https://modelcontextprotocol.io/specification/> (`init.md` L852)
- **MCP transports** — <https://modelcontextprotocol.io/specification/2025-11-25/basic/transports>
- **MCP authorization** — <https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization>
- **OAuth 2.1 draft** — <https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1>
- **RFC 8707 Resource Indicators** — <https://www.rfc-editor.org/rfc/rfc8707>
- **JSON-RPC 2.0** — <https://www.jsonrpc.org/specification>

## 20. Revision notes (also `revisions/m5.md`)

- Two transports: stdio (local, no net) + Streamable HTTP (remote, needs TLS+OAuth); SSE legacy.
- Tool calling: list → model picks → call → validate + authz + execute → structured result; separate protocol vs tool errors.
- Auth: MCP HTTP server is an OAuth resource server; audience-bind + least privilege; authz per tool server-side.
- Security: untrusted inputs, prompt-injection → tool-abuse defense, confused-deputy avoidance, audit every call to SIEM.
- Server design: focused scope, read-only defaults, schema-first, bounded results, gated destructive tools.
- Six servers to build: GitHub, Filesystem, SIEM, Splunk, ServiceNow, Kubernetes (`init.md` L564–L575).

---

## Recommended target level

**Advanced** (`learning_plan.md` L575). You should build a secure, well-designed MCP server, not just wire an SDK example.

## Completion criteria (Week 18)

- [ ] C1–C7 met.
- [ ] Exercises E5–E8 done.
- [ ] Week-18 quiz ≥ 80%.
- [ ] SIEM MCP server (2 read + 1 gated write, OAuth, validation, audit) working in the M5 project.
- [ ] Target met: can build MCP integrations confidently (`learning_plan.md` L588).
