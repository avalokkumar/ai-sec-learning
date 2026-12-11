# MCP Fundamentals

> **Domain:** mcp
> **Target level:** Advanced
> **Source specs:** feature-017 (Week 17) — planning/ai-native-security-platform-engineer/features/feature-017-mcp-fundamentals.md
> **Prerequisites:** [[api-standardization]], [[oauth2-and-oidc]]
> **Feeds into:** [[mcp-primitives]], [[mcp-transports]], [[mcp-implementations]], [[mcp-security]], [[ai-agents]]

---

## 1. Survey

> **Survey:** The **Model Context Protocol (MCP)** is an open protocol that standardizes how AI applications connect to external data and tools. The source frames it as *"the AI equivalent of REST APIs"*: where an app once called a REST API and got a response, today the path is **AI Agent → MCP Client → MCP Server → Tools → APIs → Response**. MCP is the standardized seam between a model and everything your platform already exposes: SIEM, APIs, Kubernetes. Every message rides **JSON-RPC 2.0**, every session starts with an **`initialize` handshake** that negotiates **capabilities**, and servers offer three primitives (**tools, resources, prompts**) while clients can offer **sampling, roots and elicitation** back.

This is an Advanced topic. By the end you should be able to read MCP traffic on the wire, explain why each message is there, and reason about where capability negotiation, context budget and trust boundaries sit in an agent you build.

**Why it exists.** Without a standard, every AI app integrates every tool with a bespoke adapter: an **N×M** explosion. MCP collapses this to **N+M**: a capability is exposed **once** as an MCP server, and **any** MCP client can use it. This is the same standardization argument as REST/OpenAPI ([[api-standardization]]) applied to LLM tool use, and it is the direct enabler of the role's headline goal: *build MCP servers that expose SIEM capabilities safely to AI agents*.

**Industry adoption.** MCP was introduced and open-sourced by Anthropic (Nov 2024) and adopted broadly. Servers ship for **GitHub, filesystems, databases, Slack, Kubernetes, and SIEMs**; this curriculum requires building GitHub, Filesystem, SIEM, Splunk, ServiceNow, and Kubernetes MCPs. Hosts/clients include Claude Desktop, IDEs, and agent frameworks ([[ai-agents]]). The role sits where *AI + APIs + MCPs + Security + Observability* converge.

### The big picture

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

The host owns the model and the user. Clients are plumbing: one per server. Servers never see each other or the full conversation; they see only the requests their own client sends. That isolation is a security property you will lean on in [[mcp-security]].

### Learning objectives

- Explain the **host / client / server** architecture and the 1:1 client↔server session model.
- Describe the **JSON-RPC 2.0** message model: requests, responses, notifications.
- Trace the connection **lifecycle**: `initialize` → capability negotiation → `initialized` → operation → shutdown.
- State why MCP collapses an **N×M** integration problem to **N+M**.
- Explain **context management**: what an MCP server contributes to the model's limited context window.

### Questions this lesson answers

1. What problem does MCP solve, and what does it standardize?
2. Who are the host, the client and the server, and what does each own?
3. What does an MCP message look like on the wire?
4. How does a session start, run and end?
5. What are capabilities and primitives, and who controls each primitive?
6. How should an MCP server manage the model's context window?

## 2. What problem does MCP solve, and what does it standardize?

Before MCP, connecting an AI app to a tool meant writing glue specific to that app and that tool. Five AI apps and twenty tools meant up to 100 adapters, each with its own auth, schema format and error handling.

### N×M becomes N+M

| Without MCP | With MCP |
| ----------- | -------- |
| Each app writes an adapter per tool: N×M | Each tool ships one MCP server, each app ships one MCP client: N+M |
| Tool schemas described differently per app | Tools described once with JSON Schema in `tools/list` |
| Every app reinvents discovery | Discovery is standard: `tools/list`, `resources/list`, `prompts/list` |
| Changes break each adapter separately | Capability negotiation lets peers evolve independently |

With 5 apps and 20 tools: 100 adapters versus 25 implementations.

### What MCP standardizes, and what it doesn't

MCP standardizes:

- the **wire format** (JSON-RPC 2.0),
- the **session lifecycle** (`initialize` handshake, capability negotiation),
- the **primitives** a server can offer (tools, resources, prompts) and the features a client can offer (sampling, roots, elicitation),
- the **transports** (stdio and Streamable HTTP) and, for HTTP, an **OAuth 2.1-based authorization** model ([[mcp-transports]], [[mcp-security]]).

MCP does **not** replace your APIs. The SIEM still has its REST API; the MCP server is the standardized, model-facing front door that calls it. It also doesn't decide *which* tool the model picks; that is the host and model's job.

### Why "the AI equivalent of REST"

REST gave any HTTP client a uniform way to talk to any server (methods, status codes, URLs). MCP gives any AI host a uniform way to discover and invoke capabilities. The analogy is about **uniformity**, not mechanics: MCP is RPC (named methods like `tools/call`) over JSON-RPC, not resource-oriented REST.

> **Analogy:** MCP is USB-C for AI tools. Before it, every device needed its own cable. Now any laptop (host) plugs into any device (server) through the same port, and the port negotiates what both ends support.

> **Watch out:** "MCP is like REST" does not mean MCP uses HTTP verbs or resource URLs for tool calls. All MCP operations are JSON-RPC methods, even over HTTP, where every message is a `POST` to one endpoint.

> **Explain it simply:** Instead of every AI app learning to talk to every tool separately, each tool learns one language (MCP) and each AI app learns the same language. Then anything can talk to anything.

```quiz
- q: Five AI apps each need to use the same twenty tools. With MCP, roughly how many integration implementations are needed?
  options: ["25 (20 servers + 5 clients)", "100 (one per app-tool pair)", "20 (servers only)", "5 (clients only)"]
  answer: 0
  explain: MCP turns N×M into N+M. Each tool ships one server and each app ships one client. 100 is the pre-MCP N×M count.
- q: An MCP server replaces the underlying REST API of the system it fronts.
  answer: false
  explain: The MCP server is a model-facing front door that calls the existing API. The SIEM's REST API still exists and still enforces its own auth.
- q: Which of these does MCP standardize? (Select all that apply)
  options: [The JSON-RPC wire format, The session handshake and capability negotiation, Which tool the model should pick for a task, Discovery methods such as tools/list]
  answer: [0, 1, 3]
  difficulty: medium
  explain: MCP standardizes how capabilities are described, discovered and invoked. Tool selection is a host and model decision, not part of the protocol.
```

## 3. Who are the host, the client and the server?

### The three roles

- **Host** — the AI application (agent runtime / chat app / IDE) that manages clients, aggregates capabilities, runs the LLM, and enforces user consent and security policy.
- **Client** — a connector inside the host maintaining a **stateful 1:1** session with exactly one server. It handles protocol negotiation and routes messages for that one server.
- **Server** — a program exposing resources/tools/prompts over a transport; a local process or a remote service. MCP does **not** replace your APIs — it is the standardized, model-facing front door to them.

| Role | Owns | Sees | Example |
| ---- | ---- | ---- | ------- |
| Host | The LLM, the conversation, user consent, policy | Everything | Claude Desktop, an IDE, your M5 agent runtime |
| Client | One session's protocol state | Only its server's messages | The SIEM connector object inside the host |
| Server | Capabilities and the credentials to call real APIs | Only requests from its client | `siem-mcp`, `k8s-mcp` |

### Why 1:1 matters

Each client talks to one server, so:

- **Isolation:** the SIEM server can't read the Kubernetes server's results or the full chat history. The host decides what context, if any, crosses between servers.
- **Independent negotiation:** each session negotiates its own capabilities and protocol version.
- **Failure containment:** one server crashing ends one session, not the host.

A host connecting to three servers runs three clients. "Client" in MCP means this connector, not the end-user application; the application is the host.

> **Analogy:** The host is a hotel concierge; each client is a phone line to one supplier (taxi firm, restaurant, theatre). Suppliers talk only on their own line and never hear each other. The concierge decides what to tell whom.

> **Watch out:** Don't design a server that assumes it sees the whole conversation or can call another server. Cross-server workflows belong in the host or agent, where policy and consent live.

> **Explain it simply:** The host is the AI app. It opens one private line (a client) to each tool server. Each server only hears what is said on its own line.

```quiz
- q: A host connects to a SIEM server, a GitHub server and a Kubernetes server. How many MCP clients does it run?
  options: [Three, One, Two, Depends on the transport]
  answer: 0
  explain: Each client maintains a 1:1 session with one server, so three servers means three clients regardless of transport.
- q: Which role enforces user consent before a tool runs?
  options: [The host, The server, The client library only, The underlying REST API]
  answer: 0
  explain: The host owns the user, the model and the policy. The server should still authorize calls, but consent is a host responsibility.
- q: An MCP server can, by default, read the results that another MCP server returned to the same host.
  answer: false
  difficulty: medium
  explain: Sessions are isolated 1:1. A server only sees what its own client sends it. The host decides whether to pass data between servers.
```

## 4. What does an MCP message look like on the wire?

### JSON-RPC 2.0 message model

MCP uses JSON-RPC 2.0 as its wire format, UTF-8 encoded. Three message kinds:

| Kind | Has `id`? | Direction | Meaning |
| ---- | --------- | --------- | ------- |
| **Request** | yes | either peer | expects a matching response |
| **Response** | yes (matches request) | either peer | carries `result` **or** `error` |
| **Notification** | no | either peer | one-way, no reply (e.g. `notifications/tools/list_changed`) |

"Either peer" is literal: the server can send requests to the client too (e.g. `sampling/createMessage`, `roots/list`, `elicitation/create`), so both ends must be ready to receive requests.

### Rules for ids

Every request `id` is a **string or integer**, must be **non-null**, and must not be reused by the same sender within the session. The responder echoes it so the requester can match concurrent replies. Notifications carry no `id` and must never be answered.

### Worked example

A request, its success response, and a notification:

```json
{"jsonrpc":"2.0","id":7,"method":"tools/call",
 "params":{"name":"search_logs","arguments":{"query":"failed login","limit":50}}}
```

```json
{"jsonrpc":"2.0","id":7,
 "result":{"content":[{"type":"text","text":"42 failed logins for host web-01 in the last hour"}],
           "isError":false}}
```

```json
{"jsonrpc":"2.0","method":"notifications/tools/list_changed"}
```

### Errors

An `error` object carries a numeric `code`, a `message`, and optional `data`. The standard JSON-RPC 2.0 codes:

| Code | Meaning | Typical MCP cause |
| ---- | ------- | ----------------- |
| -32700 | Parse error | Invalid JSON on the wire |
| -32600 | Invalid Request | Missing `jsonrpc` / `method` |
| -32601 | Method not found | Calling a method for a capability the peer didn't declare |
| -32602 | Invalid params | Unknown tool name, bad arguments, unsupported protocol version |
| -32603 | Internal error | Unhandled server exception |
| -32000 to -32099 | Server-defined | Implementation-specific errors |

MCP also distinguishes **protocol errors** from **tool execution errors**. If a tool runs and fails (the SIEM returns 503, the query is rejected), the server returns a normal `result` with `isError: true` and a readable message, so the model can see what went wrong and adapt. JSON-RPC `error` is for problems with the request itself.

### Batching

JSON-RPC 2.0 allows batches (an array of messages). MCP revision 2025-03-26 allowed them; revision **2025-06-18 removed batching**. Send one message per JSON-RPC payload.

> **Watch out:** Returning a JSON-RPC `error` for a failed SIEM query hides the failure from the model; most hosts surface protocol errors to the user or drop them. Use `isError: true` in the tool result for failures the model should reason about.

> **In practice:** When debugging, log raw JSON-RPC lines with their `id`. Mismatched or reused ids are a classic cause of "the response went to the wrong call" in concurrent agents.

> **Explain it simply:** Every MCP message is a small JSON envelope. If it has an id, it's a question that needs an answer with the same id. If it has no id, it's an announcement nobody replies to.

```quiz
- q: Which JSON-RPC message kind has no id and must never be answered?
  options: [Notification, Request, Response, Error response]
  answer: 0
  explain: Notifications are one-way. Requests carry an id; responses echo it with result or error.
- q: Only the client can send JSON-RPC requests in MCP; the server only answers.
  answer: false
  explain: Either peer can send requests. Servers send sampling/createMessage, roots/list and elicitation/create to clients that declared those capabilities.
- type: scenario
  difficulty: medium
  scenario: Your search_logs tool calls the SIEM, which returns HTTP 503. You want the model to notice and try a narrower time range.
  q: How should the server report this?
  options: [A normal tool result with isError true and a clear message, A JSON-RPC error with code -32601, Close the transport, Return an empty success result]
  answer: 0
  explain: Tool execution failures belong in the result with isError so the model can read and react. -32601 means method not found, which is false here; an empty success hides the failure.
```

## 5. How does a session start, run and end?

### Connection lifecycle & capability negotiation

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

```animation
title: initialize handshake and first tool call
nodes:
  - { id: host, label: "Host (LLM + policy)", x: 8, y: 50 }
  - { id: client, label: "MCP client", x: 36, y: 50 }
  - { id: server, label: "MCP server", x: 66, y: 50 }
  - { id: api, label: "SIEM API", x: 92, y: 50 }
steps:
  - { from: host, to: client, label: "Start session", narration: "The host creates one client per configured server and opens the transport (spawns the process for stdio, or connects to the URL for Streamable HTTP)." }
  - { from: client, to: server, label: "initialize", narration: "The client sends its latest supported protocolVersion, its capabilities (for example sampling, roots, elicitation) and clientInfo. This must be the first request." }
  - { from: server, to: client, label: "result: version + capabilities", narration: "The server answers with the version it will speak and its own capabilities, such as tools with listChanged. If the client can't speak that version, it disconnects." }
  - { from: client, to: server, label: "notifications/initialized", narration: "A one-way notification: the client is ready. Only now does normal operation begin. Before this, only pings and logging are allowed." }
  - { from: client, to: server, label: "tools/list", narration: "The client discovers tools because the server declared the tools capability. It would never call resources/list if resources had not been declared." }
  - { from: server, to: api, label: "tools/call -> search", narration: "When the model picks a tool and the host approves, the server validates arguments and calls the real API with its own scoped credentials." }
  - { from: server, to: host, label: "result (via client)", narration: "A small structured result flows back through the client into the model's context. The session stays open until the transport closes." }
```

### Version negotiation in detail

1. The client sends the **latest** protocol version it supports (a date string such as `2025-06-18`).
2. If the server supports it, it replies with the same version. Otherwise it replies with another version it supports, usually its latest.
3. If the client doesn't support the server's choice, it should disconnect.

Over Streamable HTTP, after initialization the client also sends the negotiated version on every request in the `MCP-Protocol-Version` header ([[mcp-transports]]).

### The `initialize` pair

```json
{"jsonrpc":"2.0","id":1,"method":"initialize",
 "params":{"protocolVersion":"2025-06-18",
           "capabilities":{"roots":{"listChanged":true},"sampling":{},"elicitation":{}},
           "clientInfo":{"name":"soc-agent","version":"1.4.0"}}}
```

```json
{"jsonrpc":"2.0","id":1,
 "result":{"protocolVersion":"2025-06-18",
           "capabilities":{"tools":{"listChanged":true},"resources":{"subscribe":true,"listChanged":true},"logging":{}},
           "serverInfo":{"name":"siem-mcp","version":"0.3.0"},
           "instructions":"Read-only SIEM search. Prefer time-bounded queries."}}
```

### Ordering rules

- `initialize` must be the first interaction and must not be cancelled.
- Before the server's `initialize` response, the client should send nothing but pings.
- Before `notifications/initialized`, the server should send nothing but pings and logging.

### Operation and utilities

During operation, either side may send `ping` (liveness), `notifications/cancelled` (abandon an in-flight request by id) and `notifications/progress` (for requests that carried a `progressToken`). Set **timeouts** on every request you send; a hung tool call must not hang the agent loop.

### Shutdown

There is no shutdown message; the transport closes the session. For stdio, the client closes the server's stdin, waits, then sends SIGTERM and finally SIGKILL if needed. For HTTP, the client closes connections and may send `DELETE` with the session id.

> **Analogy:** The handshake is two engineers meeting before a joint project: "I speak version X and can do A and B." "I'll speak X; I can do C and D." From then on, neither asks the other for something not on the list.

> **Watch out:** Sending `tools/list` immediately after the `initialize` response, before `notifications/initialized`, works against lenient servers and fails against strict ones. Follow the order.

> **Explain it simply:** The client says "here's my version and what I can do", the server says "here's the version we'll use and what I can do", the client says "ready", and then they only use what both said.

```quiz
- q: What is the first request a client must send on a new MCP session?
  options: [initialize, tools/list, ping, notifications/initialized]
  answer: 0
  explain: initialize must come first. notifications/initialized is a notification sent after the initialize response, not a request.
- q: The server's initialize response names a protocol version the client does not support. What should the client do?
  options: [Disconnect, Proceed using its own version, Retry initialize forever, Send notifications/initialized anyway]
  answer: 0
  difficulty: medium
  explain: Version negotiation ends with the server's choice. If the client can't speak it, the spec says it should disconnect rather than guess.
- q: MCP defines an explicit shutdown request that both peers must exchange before closing.
  answer: false
  explain: Shutdown is transport-level. stdio closes stdin then escalates to signals; HTTP closes connections and may DELETE the session.
```

## 6. What are capabilities and primitives, and who controls each?

### Capabilities

Capabilities declared at `initialize` gate which features are usable.

| Side | Capability | Sub-features | Unlocks |
| ---- | ---------- | ------------ | ------- |
| Server | `tools` | `listChanged` | `tools/list`, `tools/call` |
| Server | `resources` | `subscribe`, `listChanged` | `resources/list`, `resources/read`, templates, subscriptions |
| Server | `prompts` | `listChanged` | `prompts/list`, `prompts/get` |
| Server | `logging` | | `logging/setLevel`, log notifications |
| Server | `completions` | | `completion/complete` (argument autocompletion) |
| Client | `sampling` | | server may send `sampling/createMessage` |
| Client | `roots` | `listChanged` | server may send `roots/list` |
| Client | `elicitation` | | server may send `elicitation/create` |
| Both | `experimental` | | non-standard features |

`listChanged: true` promises that the peer will send a `notifications/.../list_changed` when the list changes, so the other side can re-list instead of polling.

### Primitives (overview — detailed in [[mcp-primitives]])

- **Server primitives:** **Resources** (app-controlled context data), **Prompts** (user-controlled templates), **Tools** (model-controlled actions).
- **Client primitives:** **Sampling** (server asks the client's LLM to complete), **Roots** (client declares URI/filesystem boundaries), **Elicitation** (server requests more user input mid-session).

| Primitive | Offered by | Controlled by | Typical use |
| --------- | ---------- | ------------- | ----------- |
| Tools | Server | **Model** | `search_logs`, `isolate_host` |
| Resources | Server | **Application** (host) | detection rules, runbooks as context |
| Prompts | Server | **User** | `/triage-alert` slash command |
| Sampling | Client | Host + user approval | server asks for a summary from the host's LLM |
| Roots | Client | Host / user | "you may work in `file:///repo`" |
| Elicitation | Client | User | "Which tenant?" form mid-call |

"Controlled by" is the core security idea: **tools are the only primitive the model decides to invoke**, so they are where an injected instruction turns into an action.

> **Analogy:** Capabilities are the menu each side hands the other at the start. Primitives are the kinds of dishes: tools are dishes the model orders itself, resources are dishes the waiter brings to the table, prompts are dishes the diner picks off the specials board.

> **Watch out:** A server that sends `sampling/createMessage` to a client that didn't declare `sampling` is broken. A client that calls `resources/subscribe` when the server's `resources` capability lacks `subscribe: true` is equally broken. Check, don't assume.

> **Explain it simply:** At the start, each side lists what it can do. Servers can offer tools (the model uses them), resources (the app reads them) and prompts (the user picks them). Clients can offer to run the model, share folder boundaries, or ask the user a question.

```quiz
- q: Which server primitive is model-controlled?
  options: [Tools, Resources, Prompts, Roots]
  answer: 0
  explain: The model decides when to call tools. Resources are application-controlled, prompts are user-controlled, and roots is a client feature.
- q: Which are client features a server can use only if the client declared them? (Select all that apply)
  options: [sampling, roots, elicitation, tools]
  answer: [0, 1, 2]
  explain: Sampling, roots and elicitation are client-side capabilities. Tools is a server capability.
- q: What does listChanged true on the server's tools capability promise?
  options: [The server will notify the client when its tool list changes, The client must poll tools/list every minute, Tools never change during a session, The client may add tools to the server]
  answer: 0
  difficulty: medium
  explain: listChanged means the server sends notifications/tools/list_changed, so the client re-lists on demand instead of polling.
```

## 7. How should an MCP server manage the model's context window?

### Context management

An MCP server's job is to feed the **right**, concise context into the model's limited context window: expose resources selectively, return small structured tool results, and never dump raw data (e.g. 10k log lines). Poor context management wastes tokens and degrades reasoning. Tie to chunking/compression practices from the data domain.

### Where tokens go

Everything an MCP server returns can end up in the prompt:

| Source | Token cost | Control |
| ------ | ---------- | ------- |
| Tool definitions (`tools/list`) | Paid on every model turn | Fewer, well-named tools; short descriptions |
| Tool results | Paid once, then carried in history | Summaries, counts, top-N, pagination |
| Resources | Paid when the host attaches them | Expose summaries; let the host pick |
| Server `instructions` | Paid every turn if the host includes them | Keep to a few lines |

### Worked example

A naive `search_logs` returns 10,000 raw events (~2M tokens): it overflows the window or crowds out the task. A context-aware version returns:

```json
{"count": 10000, "window": "1h", "top_hosts": [{"host": "web-01", "events": 6200}, {"host": "web-02", "events": 1900}],
 "sample": ["2025-01-10T09:01Z web-01 sshd failed password for root from 203.0.113.9"],
 "next_cursor": "c2"}
```

The model gets the shape of the data, a sample, and a way to ask for more.

### Techniques

- **Bound** every result: hard limit and default limit (the model will ask for 100000 if allowed).
- **Aggregate** before returning: counts, top-N, time buckets.
- **Paginate** with cursors instead of returning everything.
- **Structure** results (JSON with stable keys, or `structuredContent` with an `outputSchema`) so the model parses rather than guesses.
- **Link** instead of embed: return a resource link for large artefacts the host can fetch if needed.

> **Analogy:** The context window is a whiteboard in a small meeting room. A good server writes the three facts that matter; a bad one tapes a phone book to it.

> **In practice:** Measure token size of your top tool results in tests. A regression from 2 KB to 200 KB per call is a real outage for an agent, even though the API "works".

> **Explain it simply:** The model can only hold so much at once. A good server hands it a short, useful summary and a way to ask for more, not a pile of raw data.

```quiz
- q: A tool returns 10,000 raw log lines per call. What is the main problem?
  options: [It floods the model's context window and degrades reasoning, JSON-RPC cannot carry that many lines, The client must declare a capability for large results, It violates the 1:1 session model]
  answer: 0
  explain: The context window is the scarce resource. JSON-RPC can carry it; the model just can't use it well.
- q: Tool definitions returned by tools/list cost context tokens on every model turn where they are included.
  answer: true
  difficulty: medium
  explain: Hosts typically include available tool schemas in each model call, so a server with 80 verbose tools taxes every turn.
- q: Which techniques keep tool results context-friendly? (Select all that apply)
  options: [Aggregate into counts and top-N, Paginate with a cursor, Enforce a server-side maximum limit, Return the full raw dataset so the model has everything]
  answer: [0, 1, 2]
  difficulty: medium
  explain: Aggregation, pagination and hard limits all bound context use. Returning everything is the failure mode, not a technique.
```

## 8. Connect

### Mind map

```mermaid
mindmap
  root((MCP Fundamentals))
    Why
      N x M to N plus M
      AI equivalent of REST
      Front door to existing APIs
    Roles
      Host owns LLM and consent
      Client one per server
      Server exposes capabilities
      1 to 1 isolation
    Wire format
      JSON-RPC 2.0
      Request with id
      Response result or error
      Notification no id
      isError for tool failures
      No batching since 2025-06-18
    Lifecycle
      initialize
      Version negotiation
      Capability negotiation
      notifications initialized
      Operation with ping cancel progress
      Transport level shutdown
    Primitives
      Server
        Tools model controlled
        Resources app controlled
        Prompts user controlled
      Client
        Sampling
        Roots
        Elicitation
    Context management
      Bound results
      Aggregate and paginate
      Lean tool definitions
```

### Important terminologies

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
| **Protocol version** | Date-stamped spec revision (e.g. `2025-06-18`) agreed at `initialize`. |
| **`isError`** | Flag in a tool result marking a tool execution failure the model should see. |
| **`listChanged`** | Capability sub-feature promising change notifications instead of polling. |

### Dependencies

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

## 9. Apply in real work

### Real-world examples

- **GitHub MCP:** Claude → MCP Client → GitHub MCP Server → GitHub REST/GraphQL → repos/PRs/issues.
- **Splunk/SIEM MCP:** an agent → MCP → Splunk MCP → search logs → find incidents → report → (gated) actions. This is the M5 project.

### Scenarios you will hit

- **"It worked in Claude Desktop but not in our agent."** Compare the `initialize` exchange: your agent probably declared different client capabilities or a different protocol version, and the server's behaviour differs.
- **"The agent got slower after we added a server."** Count tool definitions and their description length; every turn now carries them.
- **"Tool failures look like success."** The server returns an empty result instead of `isError: true`, so the model confidently reports "no incidents".

### Design principles

- **Standardize the seam** — one protocol, many tools (N+M not N×M).
- **Capability negotiation** — declare and check; never assume a peer supports a feature.
- **Least privilege by primitive** — the model can only invoke **Tools**; scope them tightly ([[mcp-security]]).
- **Composability** — small focused servers over one monolith.
- **Concise context** — the context window is the scarce resource.

### Best practices

- Keep tool results small and structured; summarize, don't dump.
- Version your protocol handling; tolerate unknown capabilities gracefully.
- Give tools and resources clear, stable identifiers; document their schemas like OpenAPI ([[openapi-and-contracts]]).
- Prefer **stdio** for local/trusted servers; use **Streamable HTTP** only with auth + TLS ([[mcp-transports]]).
- Set a timeout on every outbound request and send `notifications/cancelled` when you give up.

### Security considerations

- **Tools are model-controlled** → treat tool inputs as untrusted; validate and authorize every call ([[mcp-security]]).
- **Prompt injection** via resource/tool content can steer tool calls — limit and sanitize what resources return.
- **Transport:** stdio confines to the local process; HTTP must use TLS + OAuth + origin checks.
- **Confused deputy:** a server acting with broad credentials on the model's behalf — scope credentials narrowly.

### Performance considerations

- Context window is the scarce resource — return summaries, not dumps.
- Use `list_changed` notifications and resource `subscribe` instead of polling.
- For remote servers, reuse connections and stream results to cut latency across multi-step agent loops.

### Common mistakes

- Assuming a capability a peer never declared (skipping negotiation) → runtime failures after an upgrade.
- Returning raw, unbounded data and blowing the context window.
- Treating tool arguments as trusted because "the model produced them."
- Running one giant server instead of focused, composable ones.
- Exposing an HTTP server without auth because "it worked over stdio."
- Reporting tool failures as JSON-RPC errors (or empty success) instead of `isError: true` results.
- Sending JSON-RPC batches to a server on a revision that removed them.

### Practical implementation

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

The SDK handles the `initialize` handshake and declares the `tools` and `resources` capabilities for you because you registered a tool and a resource.

**`tools/call` on the wire (JSON-RPC):**

```json
{"jsonrpc":"2.0","id":7,"method":"tools/call",
 "params":{"name":"search_logs","arguments":{"query":"failed login","limit":50}}}
```

**Watching a real handshake:** run the official MCP Inspector against your server and read the `initialize` exchange.

```bash
npx @modelcontextprotocol/inspector python server.py
```

### Hands-on exercises

Source exercises: `planning/.../exercises/m5-mcp-ai-systems.md` E1–E4.

- Diagram the host/client/server architecture for a 2-server agent (SIEM + K8s).
- Classify 10 SIEM operations into resources vs tools vs prompts with justification.
- Write the `initialize` request/response pair with a chosen capability set.
- Micro-drill: mark each of `tools/call`, `notifications/initialized`, a `result` object as request / notification / response.
- Run the Inspector against the minimal server and identify each lifecycle message in its log.

## 10. Recall

### Revision notes

- MCP = AI equivalent of REST; standardizes model↔tool interaction over **JSON-RPC 2.0**; collapses N×M → N+M.
- Roles: **Host → Client (1:1) → Server → Tools/APIs**.
- Messages: request (has id) / response (result|error) / notification (no id). Either peer can send requests. No batching since 2025-06-18.
- Tool execution failures → `result` with `isError: true`; protocol problems → JSON-RPC `error`.
- Lifecycle: `initialize` → negotiate version and capabilities → `initialized` → operate; honor only negotiated features. Shutdown is transport-level.
- Server primitives: Resources (app), Prompts (user), Tools (model). Client: Sampling, Roots, Elicitation.
- Context management = feed the right, concise context; Tools are the risky, model-controlled surface.

### Flashcards

```flashcards
- front: What problem does MCP solve, in one formula?
  back: It turns **N×M** bespoke app-tool integrations into **N+M**: one server per tool, one client per app.
- front: The three MCP roles?
  back: **Host** (AI app, owns LLM and consent), **Client** (one per server, 1:1 session), **Server** (exposes capabilities, fronts APIs).
- front: MCP wire format?
  back: **JSON-RPC 2.0**, UTF-8, one message per payload (batching removed in 2025-06-18).
- front: Three JSON-RPC message kinds?
  back: Request (has id), Response (echoes id, result or error), Notification (no id, no reply).
- front: Rules for a request id?
  back: String or integer, never null, not reused by the same sender in a session.
- front: The lifecycle in order?
  back: `initialize` request → `initialize` result → `notifications/initialized` → operation → transport-level shutdown.
- front: How is the protocol version negotiated?
  back: Client sends its latest; server echoes it if supported, else offers another it supports; client disconnects if it can't speak that.
- front: Server primitives and who controls each?
  back: Tools (model), Resources (application), Prompts (user).
- front: Client features?
  back: Sampling (server asks host's LLM), Roots (boundaries), Elicitation (ask the user mid-session).
- front: Tool failed at the backend. JSON-RPC error or isError?
  back: Result with **`isError: true`** so the model sees it. JSON-RPC errors are for bad requests (unknown method, bad params).
- front: What does `listChanged` buy you?
  back: Change notifications instead of polling the list.
- front: Why is context management a server concern?
  back: Everything the server returns lands in the model's finite window. Bound, aggregate, paginate.
```

### Interview Q&A

<details>
<summary>Why is MCP called "the AI equivalent of REST APIs"? What does it standardize?</summary>

REST gave any HTTP client a uniform way to talk to any server. MCP gives any AI host a uniform way to **discover and invoke** external capabilities. It standardizes the wire format (JSON-RPC 2.0), the session lifecycle and capability negotiation, the primitives (tools, resources, prompts; sampling, roots, elicitation), the transports (stdio, Streamable HTTP) and HTTP authorization (OAuth 2.1-based). It doesn't replace the underlying APIs, and mechanically it is RPC, not resource-oriented REST.

</details>

<details>
<summary>Explain the host / client / server roles and the 1:1 session model.</summary>

The host is the AI application: it runs the model, owns the conversation, and enforces consent and policy. Inside it, one client per server maintains a stateful session with exactly one server. Servers expose capabilities and call real APIs. Because each session is 1:1, servers are isolated from each other and from the full conversation, negotiate independently, and fail independently. Cross-server workflows live in the host.

</details>

<details>
<summary>Walk through the initialize handshake and capability negotiation. Why must both peers honor negotiated capabilities only?</summary>

The client sends `initialize` with its latest protocol version, its capabilities and `clientInfo`. The server replies with the version it will use, its capabilities and `serverInfo` (and optional `instructions`). The client sends `notifications/initialized`, and operation begins. Honoring only negotiated capabilities is what lets peers on different versions or feature sets interoperate: a client that never declared `sampling` won't get sampling requests, and a client won't call `resources/subscribe` on a server that didn't offer it. Assuming undeclared features causes `-32601` errors or undefined behaviour after upgrades.

</details>

<details>
<summary>Name the three JSON-RPC message kinds and how MCP uses each.</summary>

**Requests** (with id) for operations that need an answer: `initialize`, `tools/call`, `resources/read`, and server-to-client `sampling/createMessage`. **Responses** echo the id with `result` or `error`. **Notifications** (no id) are one-way signals: `notifications/initialized`, `notifications/tools/list_changed`, `notifications/progress`, `notifications/cancelled`.

</details>

<details>
<summary>What does "context management" mean for an MCP server, and why does it matter?</summary>

The server decides what lands in the model's finite context window: tool definitions on every turn, tool results, and resources the host attaches. Good context management means bounded, aggregated, paginated, structured results and lean tool definitions. It matters because flooding the window costs tokens and latency and measurably degrades the model's reasoning.

</details>

<details>
<summary>How does MCP turn an N×M integration problem into N+M?</summary>

Without a standard, each of N apps writes a custom adapter for each of M tools: N×M adapters. With MCP, each tool is exposed once as a server and each app implements one client; any client talks to any server through the same protocol. Five apps and twenty tools go from 100 adapters to 25 implementations.

</details>

<details>
<summary>Which primitive is model-controlled, and why does that make it the security focus?</summary>

Tools. The model decides when to call them and with what arguments, so any instruction that reaches the model (including injected text in a resource or tool result) can become a tool call. Tools are where text turns into action, so they need strict input validation, server-side authorization, least privilege, and human approval for destructive operations.

</details>

## 11. Final quiz

```quiz final
- q: What wire format do all MCP messages use?
  options: [JSON-RPC 2.0, gRPC with protobuf, REST with HTTP verbs, GraphQL]
  answer: 0
  difficulty: easy
  explain: MCP is JSON-RPC 2.0 over stdio or Streamable HTTP. It is not REST even when carried over HTTP.
- q: Which message does the client send to signal it is ready for normal operation?
  options: [notifications/initialized, initialize, ping, tools/list]
  answer: 0
  difficulty: easy
  explain: After the initialize response, the client sends the notifications/initialized notification. initialize is the opening request.
- q: Prompts are user-controlled templates.
  answer: true
  difficulty: easy
  explain: Prompts are surfaced to users (e.g. slash commands) who choose to run them. Tools are model-controlled; resources are application-controlled.
- q: A response to a request with id "abc" carries both result and error fields. Is this valid?
  options: [No - a response carries result or error but never both, Yes - error adds detail to result, Yes - if isError is true, Only over stdio]
  answer: 0
  explain: JSON-RPC responses carry exactly one of result or error. isError lives inside a tool result and is unrelated.
- q: Which values are valid JSON-RPC request ids in MCP? (Select all that apply)
  options: ["\"req-42\"", "42", "null", "{\"n\": 1}"]
  answer: [0, 1]
  explain: Ids are strings or integers and must not be null. Objects are not valid ids.
- q: A server's capabilities object contains tools and logging but no resources. The client calls resources/list. What is the most likely result?
  options: [A -32601 method not found error, An empty list, The server silently ignores it, The session upgrades to add resources]
  answer: 0
  explain: Resources were not negotiated, so the method is unsupported. Clients should check capabilities first instead of probing.
- q: Which statements about server-to-client requests are true? (Select all that apply)
  options: [A server may send sampling/createMessage if the client declared sampling, A server may send roots/list if the client declared roots, A server may send them before notifications/initialized, The client must answer them with the same id]
  answer: [0, 1, 3]
  explain: Server requests are gated by client capabilities and answered like any JSON-RPC request. Before initialized, the server may only send pings and logging.
- q: JSON-RPC batching is part of the current MCP protocol and should be used to reduce round trips.
  answer: false
  explain: Batching was added in 2025-03-26 and removed in 2025-06-18. Send individual messages; use concurrency with distinct ids instead.
- type: scenario
  difficulty: hard
  scenario: After upgrading your agent's SDK, a third-party SIEM server stops working. Logs show your client now sends protocolVersion 2025-06-18, the server replies 2025-03-26, and your client keeps going and calls tools that return malformed results.
  q: What is the correct diagnosis and fix?
  options: [The client must either support the server's version and behave per that revision or disconnect, The server is wrong to reply with an older version and must be patched, Remove the protocolVersion field from initialize, Retry initialize until the server agrees]
  answer: 0
  explain: Replying with an older supported version is correct server behaviour. The client must honor the negotiated version or disconnect. Ignoring the result causes exactly this mismatch.
- type: scenario
  difficulty: hard
  scenario: Analysts report the triage agent says "no failed logins found" during an outage of the SIEM API. Your server catches the 503 and returns {"content": [], "isError": false}.
  q: What should change?
  options: [Return isError true with a message like 'SIEM unavailable (503), retry later', Return a JSON-RPC -32603 error so the host crashes, Retry the SIEM call forever inside the tool, Keep it; empty results are safe]
  answer: 0
  explain: An empty success result is a lie the model will repeat. isError lets the model report or retry. A protocol error often never reaches the model, and infinite retries hang the agent.
- type: scenario
  difficulty: hard
  scenario: A team proposes one 'platform-mcp' server holding SIEM, Kubernetes and ServiceNow tools with a single admin credential, to reduce the number of processes.
  q: What is the strongest argument against it?
  options: [It defeats per-server isolation and least privilege - one compromise or injected call reaches all systems with admin rights, JSON-RPC limits a server to one backend, MCP clients can only list 10 tools, Hosts cannot run more than one server]
  answer: 0
  explain: Focused servers with scoped credentials contain blast radius and let the host gate each separately. The other options are not real protocol limits.
- type: scenario
  difficulty: hard
  scenario: An agent loop takes 40 s per step. Tracing shows 30 tool definitions with 400-word descriptions are sent on every model call, and one tool returns 5 MB of JSON.
  q: Which changes address the root causes? (Select all that apply)
  options: [Trim tool descriptions and split rarely used tools into a separate server, Aggregate and paginate the 5 MB result, Enforce a maximum limit server-side, Switch from stdio to HTTP]
  answer: [0, 1, 2]
  explain: Both costs are context costs. Leaner definitions and bounded results fix them. The transport is not the bottleneck here.
- type: scenario
  difficulty: hard
  scenario: Your server sends a sampling/createMessage request right after replying to initialize, before receiving notifications/initialized. Some hosts reject it.
  q: Why?
  options: [Before initialized the server may only send pings and logging, and sampling also requires the client to have declared it, Sampling is a server capability, Sampling must be sent as a notification, Hosts never support sampling]
  answer: 0
  explain: Ordering rules restrict pre-initialized traffic, and sampling is a client capability the server can only use if declared. Sampling is a request, not a notification.
- q: Which belong to the host rather than the server? (Select all that apply)
  options: [Running the LLM, Enforcing user consent for tool calls, Deciding which context crosses between servers, Holding the SIEM API credential]
  answer: [0, 1, 2]
  difficulty: hard
  explain: The host owns the model, consent and cross-server context. The backend credential belongs to the server that calls the SIEM, scoped narrowly.
- q: Which mechanism should a client use to abandon a slow tools/call it no longer needs?
  options: [Send notifications/cancelled with the request id, Send a second tools/call with the same id, Close and reopen the whole session, Send ping]
  answer: 0
  difficulty: medium
  explain: Cancellation is a notification naming the request id. Reusing an id violates JSON-RPC rules; restarting the session is heavy-handed; ping only checks liveness.
- q: MCP over Streamable HTTP still uses JSON-RPC method names like tools/call, not HTTP verbs per operation.
  answer: true
  difficulty: medium
  explain: HTTP is just the transport. Every message is a JSON-RPC payload POSTed to the single MCP endpoint.
```

## 12. References

- MCP specification — <https://modelcontextprotocol.io/specification/>
- MCP architecture — <https://modelcontextprotocol.io/specification/2025-06-18/architecture>
- MCP lifecycle — <https://modelcontextprotocol.io/specification/2025-06-18/basic/lifecycle>
- MCP base protocol (messages) — <https://modelcontextprotocol.io/specification/2025-06-18/basic>
- MCP changelog (batching removal) — <https://modelcontextprotocol.io/specification/2025-06-18/changelog>
- JSON-RPC 2.0 — <https://www.jsonrpc.org/specification>
- MCP concepts (resources/tools/prompts) — <https://modelcontextprotocol.io/docs/concepts>
- MCP Inspector — <https://modelcontextprotocol.io/docs/tools/inspector>

## 13. Completion criteria

- [ ] Draw and explain the AI-Agent → MCP Client → MCP Server → Tools → APIs flow.
- [ ] Explain why MCP is "the AI equivalent of REST APIs" and the N+M argument.
- [ ] Name the 3 server + 3 client primitives and who controls each.
- [ ] Trace an `initialize` handshake including capability negotiation.
- [ ] Explain what an MCP server contributes to the model's context window.
- [ ] Classify a JSON-RPC message as request, response or notification, and choose `isError` vs a protocol error.
- [ ] Score 80%+ on the Hard final quiz.
