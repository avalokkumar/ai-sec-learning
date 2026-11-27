# MCP Transports

> **Domain:** mcp
> **Target level:** Advanced
> **Source specs:** feature-017 (Week 17), feature-018 (Week 18) — planning/ai-native-security-platform-engineer/features/
> **Prerequisites:** [[mcp-fundamentals]]
> **Feeds into:** [[mcp-implementations]], [[mcp-security]]

---

## 1. Introduction

The **transport** is how JSON-RPC 2.0 bytes move between an MCP client and server. MCP defines two standard transports — **stdio** (local subprocess) and **Streamable HTTP** (remote/multi-client) — plus a legacy **HTTP+SSE** transport that Streamable HTTP superseded. The transport is decoupled from the message layer: the same server logic can run over either, chosen at start-up.

## 2. Learning objectives

- Describe **stdio** and when to use it (local, trusted, isolated).
- Describe **Streamable HTTP**: single endpoint, POST + optional server streaming, sessions.
- Explain why **HTTP+SSE** is legacy and what replaced it.
- Choose the right transport for a given deployment and state its security obligations.

## 3. Why this topic exists

Transport choice determines the **attack surface**. stdio has no network surface and inherits local-process trust; HTTP is remotely reachable and therefore *must* carry TLS, authentication, origin validation, and session handling ([[mcp-security]]). Choosing wrong — e.g. exposing an unauthenticated HTTP server — turns a convenience into a remote-code-exec-by-LLM.

## 4. Industry adoption

Local tools (filesystem, dev utilities) ship as **stdio** servers launched by hosts like Claude Desktop or IDEs. Remote, shared, multi-client servers (a team SIEM MCP) use **Streamable HTTP** behind TLS + OAuth. Official SDKs (Python, TypeScript) implement both transports and the auth scaffolding for HTTP.

## 5. Architecture overview

```mermaid
flowchart TD
    subgraph Local
      HOST1[Host / Agent] -->|stdin/stdout JSON-RPC| SUB[Server subprocess]
      SUB -.stderr.-> LOG[(logs)]
    end
    subgraph Remote
      HOST2[Host / Agent] -->|HTTPS POST JSON-RPC| EP[Single /mcp endpoint]
      EP -->|optional stream| HOST2
      EP --> AUTHZ[TLS + OAuth + origin + session]
    end
```

- **stdio:** the host **spawns the server as a child process**; requests go to **stdin**, responses/notifications come from **stdout**, and **stderr** is for logging. No sockets, no ports.
- **Streamable HTTP:** a **single HTTP endpoint** accepts POSTed JSON-RPC and can **stream** server→client messages back on the same connection when needed.

## 6. Core concepts

### 6.1 stdio transport

- Server = subprocess of the host; JSON-RPC messages are newline-delimited over stdin/stdout.
- **stderr** carries logs (never mix logs into stdout — it corrupts the message stream).
- No network surface → strong isolation; trust derives from the local OS/process.
- Ideal for **local, single-client, trusted** tools (filesystem MCP, dev tools).

### 6.2 Streamable HTTP transport

- **One endpoint** handles all traffic. The client POSTs JSON-RPC requests; the server responds either with a single JSON response or by **streaming** multiple messages (Server-Sent Events framing) when it needs to push notifications/partial results.
- Supports **sessions** (a session identifier lets the server correlate a client's messages across requests) and resumability of a stream.
- Enables **remote, multi-client, horizontally scaled** servers — but now requires **TLS, authentication (OAuth 2.1), origin validation, and session handling**. (Verify exact header/session-id mechanics against the current transports spec.)

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server (/mcp)
    C->>S: POST initialize
    S-->>C: 200 result (+ session id)
    C->>S: POST notifications/initialized (session id)
    C->>S: POST tools/call (session id)
    S-->>C: stream: partial results ... final result
    Note over C,S: Server may also open a stream to push notifications
```

### 6.3 Legacy HTTP+SSE

The original remote transport used **two** channels: a POST endpoint for client→server requests and a separate **SSE** endpoint for server→client messages. It was **replaced by Streamable HTTP** (which consolidates onto one endpoint) in the 2025-03-26 spec revision. Treat SSE as **legacy** — understand it for backward compatibility, but build new servers on Streamable HTTP.

### 6.4 Choosing a transport

| Factor | stdio | Streamable HTTP |
| ------ | ----- | --------------- |
| Location | local subprocess | remote / networked |
| Clients | single (the spawning host) | many, concurrent |
| Network surface | none | yes → needs TLS + auth |
| Auth | local process/OS trust | OAuth 2.1 bearer tokens |
| Scaling | one process | horizontal |
| Use when | local, trusted dev tool | shared team/prod server |

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| **stdio** | JSON-RPC over a subprocess's stdin/stdout; stderr for logs. |
| **Streamable HTTP** | Single HTTP endpoint; POST requests + optional server streaming. |
| **SSE (Server-Sent Events)** | One-way server→client streaming framing; basis of the legacy transport. |
| **Session id** | Identifier correlating a client's messages on the HTTP transport. |
| **Origin validation** | Checking the `Origin` header to block cross-site abuse of a local HTTP server. |

## 8. Dependencies

```mermaid
flowchart LR
    F[[mcp-fundamentals]] --> T[mcp-transports]
    OAUTH[[oauth2-and-oidc]] --> T
    T --> I[[mcp-implementations]]
    T --> SEC[[mcp-security]]
```

Depends on the JSON-RPC message model ([[mcp-fundamentals]]); the HTTP transport depends on OAuth ([[oauth2-and-oidc]]). Feeds server building ([[mcp-implementations]]) and its security ([[mcp-security]]).

## 9. Design principles

- **Decouple transport from logic** — same handlers, transport chosen at run time.
- **stdio for local/trusted; HTTP only with auth + TLS.**
- **Never write logs to stdout** on stdio — use stderr.
- **Validate origin and session** on HTTP; fail closed on missing auth.

## 10. Real-world examples

- **Filesystem MCP over stdio:** launched as a child process by the IDE/host; no ports opened.
- **Team SIEM MCP over Streamable HTTP:** one HTTPS endpoint, OAuth bearer tokens, per-session correlation, multiple analysts' agents connected.

## 11. Best practices

- Prefer stdio for anything local and single-user.
- For HTTP: terminate TLS, require OAuth bearer tokens, validate `Origin`, bind to loopback for local-only HTTP servers.
- Stream long-running results instead of buffering.
- Keep the same server codebase runnable over both transports for dev (stdio) → prod (HTTP).

## 12. Security considerations

- **stdio** confines to the local process — strong isolation, but anything that can spawn the process inherits its trust.
- **HTTP** is remotely reachable → **must** use TLS + OAuth 2.1 + origin/session validation; unauthenticated HTTP MCP is a critical exposure.
- **DNS-rebinding / local HTTP:** validate `Origin` and bind local servers to `127.0.0.1` to stop browsers from reaching them.
- Detailed authn/authz in [[mcp-security]].

## 13. Performance considerations

- **Connection reuse** and streaming cut latency across multi-step agent loops.
- Streaming lets long searches return incrementally instead of one large blocking response.
- Horizontal scaling of HTTP servers requires session affinity or externalized session state.

## 14. Common mistakes

- Writing debug logs to stdout on stdio → corrupts the JSON-RPC stream.
- Exposing an HTTP server without auth/TLS because it worked locally.
- Building new servers on legacy HTTP+SSE instead of Streamable HTTP.
- Forgetting `Origin` validation on a local HTTP server (DNS-rebinding risk).
- Buffering huge results instead of streaming them.

## 15. Practical implementations

**One server, transport chosen at run time (Python, FastMCP-style):**

```python
from mcp.server.fastmcp import FastMCP
import sys

mcp = FastMCP("siem")

@mcp.tool()
def search_logs(query: str, limit: int = 100) -> dict:
    limit = min(limit, 1000)
    return {"rows": run_search(query, limit)}

if __name__ == "__main__":
    # stdio for local/trusted; streamable-http (remote) requires TLS + OAuth (see mcp-security)
    mcp.run(transport="streamable-http" if "--http" in sys.argv else "stdio")
```

**Running it:**

```bash
python server.py            # stdio — spawned by the host
python server.py --http     # Streamable HTTP — front with TLS + OAuth
```

## 16. Hands-on exercises

Source exercises: `planning/.../exercises/m5-mcp-ai-systems.md` E5–E8.

- Run one server over stdio, then over Streamable HTTP; document the differences and the added security obligations.
- Compare stdio vs Streamable HTTP for a local dev server vs a shared team server.
- Micro-drill: for three deployment scenarios, pick the transport and list its required protections.

## 17. Revision notes

- Two transports: **stdio** (local, no network, local trust) and **Streamable HTTP** (remote, one endpoint, POST + streaming, needs TLS + OAuth).
- **HTTP+SSE is legacy**, replaced by Streamable HTTP (2025-03-26).
- stdio: stdin=requests, stdout=responses, **stderr=logs**.
- HTTP must add: TLS, OAuth 2.1, origin validation, session handling.
- Transport is decoupled from logic — choose at run time.

## 18. Interview questions

1. Contrast stdio and Streamable HTTP: implementation and security differences.
2. Why was HTTP+SSE replaced, and what does Streamable HTTP consolidate?
3. What security controls become mandatory the moment you move to the HTTP transport?
4. Why must logs go to stderr (not stdout) on stdio?
5. What is `Origin` validation protecting against for a local HTTP server?
6. When would you choose stdio over HTTP, and vice versa?
7. How does streaming help a multi-step agent loop?

## 19. References

- MCP specification — <https://modelcontextprotocol.io/specification/>
- MCP transports — <https://modelcontextprotocol.io/specification/2025-06-18/basic/transports>
- JSON-RPC 2.0 — <https://www.jsonrpc.org/specification>
- Server-Sent Events (WHATWG HTML) — <https://html.spec.whatwg.org/multipage/server-sent-events.html>

## 20. Completion criteria

- [ ] Explain stdio and Streamable HTTP and when each applies.
- [ ] State why HTTP+SSE is legacy and what replaced it.
- [ ] List the security obligations the HTTP transport adds.
- [ ] Run the same server over both transports.
- [ ] Choose the correct transport for local-dev vs shared-team deployments.
