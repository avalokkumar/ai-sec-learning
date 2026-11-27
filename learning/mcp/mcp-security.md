# MCP Security

> **Domain:** mcp
> **Target level:** Advanced
> **Source specs:** feature-018 (Week 18) — planning/ai-native-security-platform-engineer/features/feature-018-mcp-implementations.md
> **Prerequisites:** [[mcp-fundamentals]], [[mcp-primitives]], [[mcp-transports]], [[mcp-implementations]], [[oauth2-and-oidc]]
> **Feeds into:** [[ai-agents]], [[threat-modeling-and-platform-security]], [[siem-fundamentals]]

---

## 1. Introduction

The moment a model can invoke a tool that restarts a pod or queries all logs, the MCP server is a **security boundary, not a convenience**. A tool call is **untrusted input driving a privileged action**. This note covers **authentication** (OAuth 2.1 for the HTTP transport), **authorization** (per-tool scopes, server-side), and the MCP-specific threats — **tool poisoning, prompt injection → tool abuse, confused deputy** — plus how to expose a SIEM safely.

## 2. Learning objectives

- Secure the HTTP transport with **OAuth 2.1**: the server as a **resource server** validating bearer tokens.
- Enforce **authorization per tool** (scope/role) server-side; deny over-privileged calls.
- Recognize and defend against **tool poisoning**, **prompt injection → tool abuse**, and the **confused deputy**.
- **Audience-bind** tokens (RFC 8707) so a token for one server can't be replayed at another.
- Expose a SIEM/tools surface safely: bounded, read-first, audited, gated writes.

## 3. Why this topic exists

MCP puts an LLM — steerable by attacker-controllable text — in front of privileged actions. The threat is not hypothetical: a poisoned tool description or an injected instruction inside returned data can make the model call a destructive tool. Getting authn/authz/validation right is what makes *exposing SIEM capabilities to AI agents* safe rather than a liability.

## 4. Industry adoption

The MCP **authorization framework** (2025 spec) is OAuth 2.1-based for the HTTP transport, reusing RFC 6749/6750, PKCE (RFC 7636), Resource Indicators (RFC 8707), and Protected Resource Metadata (RFC 9728). Security researchers have catalogued MCP-specific issues — **tool poisoning**, **rug-pull** tool redefinition, **confused deputy** — driving spec guidance and gateway policy controls.

## 5. Architecture overview

```mermaid
flowchart TD
    AG[AI Agent / MCP Client] -->|Bearer token| TLS[TLS termination]
    TLS --> RS[OAuth resource-server check: audience, scope, expiry]
    RS -->|valid| AZ[Per-tool scope/role check]
    RS -. invalid .-> E401[401 Unauthorized]
    AZ -->|allowed| VAL[Validate + bound args]
    AZ -. denied .-> E403[403 / tool error]
    VAL --> H[Tool handler — least-privilege downstream creds]
    H --> API[Standardized API]
    API --> BK[(SIEM / K8s)]
    H --> AUD[(Audit log → SIEM)]
```

## 6. Core concepts

### 6.1 Authentication

- **stdio:** no network auth — trust derives from the local process/OS.
- **Streamable HTTP:** **OAuth 2.1**. The MCP server acts as an OAuth **resource server** that validates **bearer access tokens** (RFC 6750). Use PKCE, short-lived tokens, and TLS everywhere. The client obtains tokens from an authorization server; the MCP server only *validates* them ([[oauth2-and-oidc]]).

### 6.2 Authorization

Enforce **per-tool** scopes/roles (RBAC/ABAC). Map OAuth scopes → allowed tools: a read-only agent's token must not reach `restart_pod` or `create_ticket`. **Enforce server-side** — never trust the model to self-restrict. Fail closed on missing/insufficient scope.

### 6.3 Audience-binding (RFC 8707)

Tokens must be **audience-bound** to a specific MCP server (Resource Indicators, RFC 8707) so a token minted for the SIEM MCP cannot be **replayed** against the Kubernetes MCP. Without this, one compromised or over-broad token becomes a pass to every server.

### 6.4 MCP-specific threats

```mermaid
flowchart LR
    ATK[Attacker-controllable text] --> RES[Poisoned tool desc / resource content]
    RES --> MODEL[Model is steered]
    MODEL --> ABUSE[Calls a privileged tool]
    ABUSE --> DMG[Damage if server trusts the call]
    DEF[Server-side authz + validation + gating] -.blocks.-> DMG
```

| Threat | What it is | Defense |
| ------ | ---------- | ------- |
| **Tool poisoning** | Malicious instructions hidden in a tool's **description/metadata** the model reads | Pin/verify tool definitions; treat descriptions as untrusted; least-privilege authz so a poisoned call still can't exceed scope |
| **Rug pull** | A server silently **redefines** a tool after initial approval | Detect definition changes; re-consent; `list_changed` review |
| **Prompt injection → tool abuse** | Adversarial text in **returned data/resources** steers the model to call tools | Don't let tool/resource output **auto-authorize** further privileged calls; human/policy gate on high-impact tools |
| **Confused deputy** | Server uses **broad credentials** on the model's behalf | Scope downstream creds to the minimum; don't run the SIEM/K8s MCP as admin |
| **Token passthrough / replay** | Reusing a token across servers | **Audience-bind** (RFC 8707); short-lived tokens |

### 6.5 Input validation

Validate and **bound every** tool argument: length limits, allow-lists, no shell/query interpolation of model strings, enum checks. Combine with schema validation ([[mcp-implementations]]). Validation is the last line before a privileged action runs.

### 6.6 Safe SIEM / tool exposure

- **Read-first, write-gated:** `search_logs`, `get_incident` read-only by default; `create_ticket` / `restart_pod` require **elevated scope + confirmation (Elicitation) + idempotency**.
- **Bounded queries:** cap result size and query cost to prevent expensive model-issued queries and context blowout.
- **Audit everything:** log actor/agent, args, and outcome of every tool call → SIEM, so agent misuse is itself detectable.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| **Resource server** | The OAuth role the MCP HTTP server plays: it validates access tokens. |
| **Bearer token** | Access token presented in `Authorization: Bearer …` (RFC 6750). |
| **Scope** | OAuth permission mapped to allowed tools. |
| **Audience-binding** | Tying a token to one server (RFC 8707) to stop cross-server replay. |
| **Tool poisoning** | Malicious instructions embedded in a tool's description/metadata. |
| **Confused deputy** | A privileged intermediary tricked into misusing its authority. |
| **Prompt injection** | Adversarial text steering the model's behavior. |
| **Fail closed** | Deny by default when auth/validation is missing or fails. |

## 8. Dependencies

```mermaid
flowchart LR
    OAUTH[[oauth2-and-oidc]] --> SEC[mcp-security]
    I[[mcp-implementations]] --> SEC
    T[[mcp-transports]] --> SEC
    TM[[threat-modeling-and-platform-security]] --> SEC
    SEC --> AG[[ai-agents]]
    SEC --> SIEM[[siem-fundamentals]]
```

Builds on OAuth/OIDC/JWT ([[oauth2-and-oidc]]), the server implementation ([[mcp-implementations]]), transport choices ([[mcp-transports]]), and platform threat modeling ([[threat-modeling-and-platform-security]]). Feeds safe agent design and audited SIEM exposure.

## 9. Design principles

- **Least privilege** — narrow scopes, minimal downstream creds, read-first defaults.
- **Server-side authz** — never trust the model to restrict itself.
- **Fail closed** — deny on any auth/validation failure.
- **Audience-bind + short-lived tokens** — no cross-server replay.
- **Gate high-impact tools** — scope + confirmation + idempotency + audit.
- **Treat all model/tool/resource text as untrusted.**

## 10. Real-world examples

- **SIEM MCP:** `search_logs`, `get_incident` behind OAuth (read scope); `create_ticket` (ServiceNow) needs a write scope + confirmation; all calls audited to SIEM.
- **Kubernetes MCP:** `restart_pod` requires `k8s:write`, a namespace allow-list, confirmation, and an idempotency key — a read-only agent's token is rejected.

## 11. Best practices

- Never pass model-provided strings into shells/queries unescaped.
- Short-lived, audience-bound tokens; rotate; never log secrets.
- Keep destructive tools separate, explicitly scoped, and confirmable.
- Audit every tool call to SIEM; alert on anomalous agent behavior.
- Re-consent when tool definitions change (defeats rug-pull).
- Bind local HTTP servers to loopback + validate `Origin` ([[mcp-transports]]).

## 12. Security considerations

This entire note is the security treatment. Priority threats to always cover in review: untrusted tool inputs, **prompt injection → tool abuse**, **tool poisoning / rug pull**, **confused deputy**, token replay across servers, and unaudited privileged calls. Defense-in-depth: TLS + OAuth (authn) → per-tool scope (authz) → schema + bounds (validation) → gate + confirm (high-impact) → audit (detection).

## 13. Performance considerations

- Token validation should be cheap (cache JWKS / introspection results within TTL).
- Query-cost guards protect both latency and the model's context window.
- Streaming + pagination keep bounded results responsive without buffering.

## 14. Common mistakes

- Exposing an HTTP MCP server with no auth (or auth the model can bypass).
- Enforcing authz "in the prompt" instead of server-side.
- Letting tool/resource output auto-trigger further privileged tool calls.
- Running the server with broad admin credentials (confused deputy).
- Reusing one token across multiple servers (no audience-binding).
- Not auditing tool calls — misuse becomes invisible.

## 15. Practical implementations

**OAuth resource-server check + per-tool scope (conceptual):**

```python
@mcp.tool()
def create_ticket(summary: str, severity: str, ctx) -> dict:
    tok = validate_bearer(ctx.request)          # RFC 6750: signature, expiry
    require_audience(tok, "siem-mcp")            # RFC 8707: no cross-server replay
    require_scope(tok, "ticket:write")           # server-side authz; fail closed
    if severity not in {"low", "medium", "high"}:   # bound/allow-list input
        raise ValueError("bad severity")
    confirm = elicit_confirmation(ctx, f"Create {severity} ticket?")  # gate write
    if not confirm:
        return {"isError": True, "content": "user declined"}
    tid = servicenow_api.create(summary, severity)   # least-privilege creds
    audit("create_ticket", actor=tok.sub, tid=tid)   # -> SIEM
    return {"ticket_id": tid}
```

**Prompt-injection-resistant pattern:** returned log lines are **data**, never authorization. A high-impact tool still requires its own scope + confirmation regardless of what any resource/tool output "instructs."

## 16. Hands-on exercises

Source exercises: `planning/.../exercises/m5-mcp-ai-systems.md` E5–E8.

- Add OAuth bearer validation + per-tool scope checks; prove a denial for an over-privileged token.
- Demonstrate a defense against prompt-injection-driven tool abuse (gate + no auto-authorize).
- Design auth + validation for a SIEM MCP with read tools and one ServiceNow write tool.
- Debugging drill: an agent restarted a prod pod it shouldn't touch — locate the design failure and fix it.

## 17. Revision notes

- MCP HTTP server = OAuth **resource server**; validate bearer tokens; TLS everywhere; stdio = local trust.
- Authorize **per tool, server-side**; fail closed; map scopes → tools.
- **Audience-bind** tokens (RFC 8707); short-lived; never log secrets.
- Threats: **tool poisoning**, **rug pull**, **prompt injection → tool abuse**, **confused deputy**, token replay.
- Defenses: least privilege, validate/bound inputs, gate high-impact tools (scope + confirm + idempotency), audit every call to SIEM.
- Never let tool/resource output auto-authorize further privileged calls.

## 18. Interview questions

1. What OAuth role does an MCP HTTP server play, and what does it validate?
2. Why must authorization be enforced server-side, not by the model?
3. Explain tool poisoning and the rug-pull attack, and how you defend against each.
4. How does prompt injection lead to tool abuse, and what breaks the chain?
5. What is the confused-deputy problem for an MCP server, and how do you avoid it?
6. Why audience-bind tokens (RFC 8707) across multiple MCP servers?
7. Walk through securing a destructive tool like `restart_pod` end to end.

## 19. References

- MCP authorization — <https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization>
- MCP security best practices — <https://modelcontextprotocol.io/specification/2025-06-18/basic/security_best_practices>
- OAuth 2.1 draft — <https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1>
- RFC 6750 Bearer Token Usage — <https://www.rfc-editor.org/rfc/rfc6750>
- RFC 8707 Resource Indicators — <https://www.rfc-editor.org/rfc/rfc8707>
- RFC 9728 Protected Resource Metadata — <https://www.rfc-editor.org/rfc/rfc9728>
- RFC 7636 PKCE — <https://www.rfc-editor.org/rfc/rfc7636>

## 20. Completion criteria

- [ ] Add OAuth 2.1 to the HTTP transport; reject unauthenticated calls.
- [ ] Enforce per-tool authorization server-side; deny an over-privileged call.
- [ ] Explain and defend against tool poisoning, prompt injection → tool abuse, and confused deputy.
- [ ] Audience-bind tokens and explain why.
- [ ] Expose a SIEM safely: read-first, bounded, gated writes, fully audited.
