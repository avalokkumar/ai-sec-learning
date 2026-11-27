# mcp/ — Model Context Protocol

> **Domain:** mcp
> **Weeks:** W17 (MCP Fundamentals) · W18 (MCP Implementations)
> **Level:** Advanced throughout
> **Source specs:** feature-017 (Week 17), feature-018 (Week 18) — planning/ai-native-security-platform-engineer/features/

The `mcp/` domain is the **standardized seam between an LLM and everything your platform already exposes** — SIEM, APIs, Kubernetes. MCP is framed by the source as *"the AI equivalent of REST APIs"*: instead of every AI app wiring every tool with a bespoke adapter (an N×M explosion), a capability is exposed **once** as an MCP server and **any** MCP client can use it (N+M). Messages ride **JSON-RPC 2.0**.

This domain is the load-bearing one for the role's headline deliverable: *build MCP servers that expose SIEM capabilities safely to AI agents*. It builds on [[api-standardization]] (the APIs you front), [[oauth2-and-oidc]] + [[jwt-and-tokens]] (how you secure the HTTP transport), and [[siem-fundamentals]] (what you expose). It feeds [[ai-agents]] (the consumers) and the M6 unified platform.

---

## Notes in this domain

| Note | Covers | Level | Source |
| ---- | ------ | ----- | ------ |
| [[mcp-fundamentals]] | Why MCP; host/client/server architecture; JSON-RPC 2.0 message model; lifecycle + capability negotiation; context management | Advanced | feature-017 |
| [[mcp-primitives]] | Server primitives (Resources, Prompts, Tools) + client primitives (Sampling, Roots, Elicitation); control models | Advanced | feature-017 |
| [[mcp-transports]] | stdio, Streamable HTTP, legacy HTTP+SSE; sessions, streaming, when to use each | Advanced | feature-017, feature-018 |
| [[mcp-implementations]] | Building a server, tool calling end-to-end, error model, server design principles, SDK usage | Advanced | feature-018 |
| [[mcp-security]] | Authentication (OAuth 2.1), authorization, tool poisoning / prompt injection / confused deputy, safe SIEM exposure | Advanced | feature-018 |

---

## Intra-domain topic flow

```mermaid
flowchart TD
    STD[[api-standardization]] --> F
    OAUTH[[oauth2-and-oidc]] --> SEC

    F[mcp-fundamentals<br/>host/client/server · JSON-RPC · lifecycle · context] --> P
    F --> T
    P[mcp-primitives<br/>Resources · Prompts · Tools · Sampling · Roots · Elicitation] --> I
    T[mcp-transports<br/>stdio · Streamable HTTP · SSE legacy] --> I
    I[mcp-implementations<br/>tool calling · error model · server design · SDKs] --> SEC
    SEC[mcp-security<br/>OAuth 2.1 · authz · tool poisoning · confused deputy]

    SEC --> AG[[ai-agents]]
    I --> SIEMX[[siem-integrations]]
```

## Suggested reading order

1. [[mcp-fundamentals]] — the mental model: who talks to whom, over what, in what order.
2. [[mcp-primitives]] — the three server primitives and their control models (the security lens).
3. [[mcp-transports]] — how bytes actually move; local vs remote.
4. [[mcp-implementations]] — build a real server: tool calling, errors, design principles.
5. [[mcp-security]] — the hard part: a model-invoked tool is untrusted input driving a privileged action.

## What "done" looks like for this domain

- Draw the AI-Agent → MCP Client → MCP Server → Tools → APIs flow and explain each hop.
- Classify SIEM operations into Resources vs Tools vs Prompts by control model.
- Run one server over stdio and the same server over Streamable HTTP.
- Implement a tool with a typed input schema, validation, and structured tool errors.
- Add OAuth 2.1 to the HTTP transport, enforce per-tool scopes server-side, and defend against tool-poisoning / confused-deputy.

## References (domain-wide, official)

- **MCP specification** — <https://modelcontextprotocol.io/specification/>
- **JSON-RPC 2.0** — <https://www.jsonrpc.org/specification>
- **OAuth 2.1 draft** — <https://datatracker.ietf.org/doc/html/draft-ietf-oauth-v2-1>
- **RFC 8707 Resource Indicators** · **RFC 9728 Protected Resource Metadata** · **RFC 7636 PKCE**
</content>
</invoke>
