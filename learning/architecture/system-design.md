# System Design for the Unified Security Platform

> **Domain:** architecture
> **Target level:** Advanced (source: feature-024, M6; W24 level treated Advanced per `init.md` L894–L895)
> **Source specs:** feature-024 (Week 24) — planning/ai-native-security-platform-engineer/features/feature-024-architecture-design.md
> **Prerequisites:** [[distributed-systems]], [[unified-platform-design]], [[api-standardization]], [[mcp-security]], [[siem-fundamentals]]
> **Feeds into:** [[scalability-reliability]], [[design-patterns]], [[documentation-and-standards]]

---

## 1. Survey

> **Survey:** System design is the discipline of turning requirements and **quality attributes** (scale, reliability, latency, security, cost) into a deliberate decomposition of components, data flows and trust boundaries, with every non-obvious choice recorded as a trade-off. The method is a fixed loop: **name the quality attributes with numbers** → **decompose** into single-responsibility components with contracts → **trace the data flow and mark trust boundaries** → **make trade-offs explicit** and record them as ADRs → **model at C4 zoom levels** as diagrams-as-code → **right-size** to the simplest thing that meets the numbers.

This domain **composes** the rest of the platform. It does not re-teach [[kafka]], [[service-mesh]] or [[oauth2-and-oidc]]; it decides *how they fit together* to make the source's reference **Unified Security Platform** (`docs/init.md` L12–L44) sound. The single running subject throughout is that platform.

**Why it exists.** A platform fronting hundreds of integrations, streaming logs and serving AI agents is a distributed system under real pressure: partial failure, scale, latency and multi-tenant isolation. Without deliberate design, feature-completeness still yields something fragile and unmaintainable. System design forces the architect to name the quality attributes first, decompose against them, and choose trade-offs *on purpose*. It is the operationalization of *"reason about distributed systems and cloud-native concerns rather than only application development"* (`init.md` L1031).

**Industry adoption.** The method is universal. The vocabulary here is the **C4 model** (Simon Brown) for structure and **ADRs** (Michael Nygard) for decisions, both standard in cloud-native shops. The concrete building blocks are the source's own stack: [[api-gateways]] (Kong/APISIX/Envoy), [[kafka]] for async, [[service-mesh]] (Istio) for east-west traffic, [[opentelemetry]] for signals. Amazon's "working backwards" and Google's design-doc culture are the same requirements-first discipline.

### The big picture

The target **Unified Security Platform** (`docs/init.md` L12–L44) is the reference system every note in this domain architects:

```mermaid
flowchart TD
    U[Users] --> AG[AI Agents]
    AG --> MC[MCP Client / Host]
    MC --> MP[MCP Protocol]
    MP --> SA[Standardized APIs]
    SA --> GW[API Gateway]
    GW --> SIEM[SIEM]
    GW --> TOOLS[Tools]
    GW --> LLMS[LLMs]

    SIEM --> SL[Logs] --> SK[Kafka] --> SC[Cribl] --> SO[OpenTelemetry] --> ST[(Storage)]
    TOOLS --> TA[APIs] --> TR[REST] --> TG[GraphQL] --> TAU[OAuth]
    LLMS --> LA[Agents] --> LR[RAG] --> LM[Memory] --> LV[(Vector DB)]

    TAU --> SEC[Security]
    ST --> SEC
    LV --> SEC
    SEC --> OBS[Observability] --> CLD[Cloud]
```

The architect's job is to read this top to bottom as a **request path** (agent → MCP → standardized API → gateway → capability) and cross-cut it with the quality attributes: where does it scale ([[scalability-reliability]]), where does it fail, where is the trust boundary ([[mcp-security]], [[oauth2-and-oidc]]), and what is written down ([[documentation-and-standards]]).

The method itself, as a loop you run per capability:

```mermaid
flowchart LR
    R[Requirements] --> QA[Quality attributes with numbers]
    QA --> D[Decompose: components + contracts]
    D --> F[Data flow + trust boundaries]
    F --> T[Trade-offs -> ADRs]
    T --> C[C4 diagrams-as-code]
    C --> RS{Simplest design that meets the numbers?}
    RS -- no --> D
    RS -- yes --> DOC[Design doc + review]
```

### Learning objectives

- Turn requirements + quality attributes into a component decomposition with explicit contracts.
- Map data flow and trust boundaries end to end across the Unified Security Platform.
- Make trade-offs explicit (sync vs async, consistency vs availability, build vs buy) and record them.
- Model the system at C4 levels (context → container → component) with diagrams-as-code.
- Right-size: choose the simplest architecture that meets the quality attributes.
- Do back-of-envelope estimates (throughput, storage, availability) to validate a design with numbers.

### Questions this lesson answers

1. What should drive a design: features or quality attributes?
2. How do you split a system into components without building a distributed monolith?
3. How do you trace a request end to end and find the trust boundaries?
4. How do you analyse a trade-off and make it explicit?
5. How do you model the system at the right zoom level with C4?
6. How do you right-size an architecture and know when to stop adding?

## 2. What should drive a design: features or quality attributes?

Start with **functional requirements** (*what it does*: "an agent can query the SIEM for a host's last 24 h of auth events") and then, crucially, the **quality attributes** (*how well*): throughput, p99 latency budget, availability target (SLO), consistency needs, security and tenant isolation, and a cost ceiling. These attributes, not features, drive the structure. Two systems with identical features but different attributes (100 events/s vs 100,000 events/s; 99% vs 99.99%) end up with completely different architectures. Write the attributes down before drawing boxes.

### Numbers, not adjectives

"Fast and reliable" is not designable. Translate each adjective into a measurable target:

| Vague ask | Designable quality attribute |
| --------- | ---------------------------- |
| "Fast" | p99 agent→SIEM query ≤ 800 ms at peak load |
| "Reliable" | 99.9% monthly availability for the query API (43.2 min/month error budget) |
| "Scales" | 50,000 events/s peak ingest, 3× growth in 12 months |
| "Secure" | Hard tenant isolation: no cross-tenant read, authz at every boundary |
| "Cheap enough" | ≤ $20k/month at current volume |
| "Consistent" | Detections may lag ingest by ≤ 60 s (eventual), audit log strongly consistent |

### Worked example: a back-of-envelope estimate

Estimates check whether a design is even in the right ballpark before anyone builds it.

- Ingest: 50,000 events/s × 1 KB = **50 MB/s**.
- Per day: 50 MB/s × 86,400 s ≈ **4.3 TB/day**.
- 30-day hot retention: ≈ 130 TB raw; with replication factor 3 ≈ **390 TB** of storage.
- Availability: 99.9% over 30 days = 43,200 min × 0.001 = **43.2 minutes** of allowed downtime.
- Serial dependencies multiply: three hard dependencies at 99.9% each give 0.999³ ≈ **99.7%** end to end, worse than any single one.

The last line is the one people forget: you cannot promise 99.9% for a request path that synchronously depends on three 99.9% services. Either raise the dependencies, remove a hard dependency (cache, async), or lower the promise.

> **Analogy:** Quality attributes are the building code and the site survey. Two houses with the same rooms are built very differently in an earthquake zone. You find out about the earthquake before pouring the foundation, not after.

> **In practice:** Put the attribute list at the top of the design doc as a YAML block (see section 9). Reviewers check every later decision against it: "which attribute does this box serve?"

> **Explain it simply:** Before deciding what to build, write down how big, how fast, how reliable, how safe and how cheap it has to be, as numbers. Those numbers decide the shape of the system far more than the feature list.

> **Watch out:** Availability targets compound across a synchronous chain. A 99.9% SLO on top of five 99.9% dependencies is a promise you will break.

```quiz
- q: Which of these is a quality attribute rather than a functional requirement?
  options: [p99 latency of 800 ms at peak, An agent can query the SIEM, Users can export a report as CSV, The API returns host details]
  answer: 0
  explain: Quality attributes describe how well the system behaves (latency, availability, scale, security, cost). The others describe what it does.
- q: What does a 99.9% availability SLO allow over a 30-day month?
  options: [About 43 minutes of downtime, About 4.3 minutes, About 7.2 hours, About 8.7 hours]
  answer: 0
  explain: 30 days is 43,200 minutes; 0.1% of that is 43.2 minutes. 8.7 hours is 0.1% of a year, a common mix-up.
- q: A request synchronously depends on three services, each 99.9% available. Roughly what availability can the path achieve?
  options: [About 99.7%, 99.9%, 99.97%, 99.99%]
  answer: 0
  difficulty: medium
  explain: Serial availabilities multiply, 0.999 cubed is about 0.997. The path is less available than its weakest link, not equal to it.
```

## 3. How do you split a system into components without building a distributed monolith?

**Decomposition** splits the system into components with a **single clear responsibility** and an **explicit contract** ([[openapi-and-contracts]], [[api-standardization]]).

### How to find the seams

- **Group by change rate and blast radius, not by layer.** Things that change together and fail together belong together. A "database layer service" shared by everything is a layer split and couples every team to it.
- **Each component owns its data.** Other components reach it through its contract or its events, never through its tables.
- **Not every component is a microservice.** A component can be a module inside one deployable (a modular monolith). Make it a separate service only when it needs independent scaling, independent deploys, a different failure domain or a different trust level.

On the reference platform the natural seams are: the **gateway**, the [[mcp-fundamentals]] surface, the **standardization layer**, the **per-capability services** (SIEM query, tools, LLM), and the **ingestion pipeline**.

| Component | Responsibility | Contract | Owns |
| --------- | -------------- | -------- | ---- |
| API gateway | Edge: authn, rate limit, routing | HTTP routes ([[api-gateways]]) | Route config |
| MCP surface | Expose capabilities as tools/resources to agents | MCP ([[mcp-fundamentals]]) | Tool catalogue |
| Standardization layer | Vendor API → unified model | Unified OpenAPI contract | Adapter mappings |
| SIEM-query service | Run and cache detection queries | Query API | Query cache |
| Ingestion pipeline | Collect, normalize, store events | Kafka topics + schemas | Raw/normalized topics |

### The distributed-monolith test

You have a **distributed monolith** if services must be deployed together, a change in one forces changes in others, or one user request walks a long synchronous chain across them. It has the costs of microservices (network, partial failure, ops) and the coupling of a monolith. The fix is real boundaries (owned data, stable contracts) and async seams where work does not need an immediate answer ([[design-patterns]]).

> **Analogy:** Good decomposition is like a kitchen brigade: grill, pastry and sauce each own their station and talk through tickets. A distributed monolith is five cooks sharing one pan, each in a different room, shouting across the hall.

> **Explain it simply:** Cut the system along the lines where things change and fail independently. Give each piece one job, its own data and a written contract. Only make a piece its own service when it has a real reason to be separate.

> **Watch out:** A shared mutable database across services is the most common hidden coupling. Every schema change becomes a cross-team migration and one bad query can take down every service.

```quiz
- q: Which is the best primary criterion for drawing component boundaries?
  options: [Change rate and blast radius, Technical layer such as UI or database, Team headcount only, One service per database table]
  answer: 0
  explain: Components that change and fail together belong together. Splitting by layer couples every feature change to every layer.
- q: Every logical component in a design should be deployed as its own microservice.
  answer: false
  explain: A component can be a module in a modular monolith. Separate deployment needs a driver such as independent scaling, deploy cadence, failure isolation or trust level.
- type: scenario
  difficulty: hard
  scenario: Your team has eight services. Releasing any feature requires coordinated deploys of four of them, and a single agent query makes six sequential synchronous calls across services.
  q: What is the most accurate diagnosis?
  options: [A distributed monolith with wrong boundaries and chatty synchronous coupling, A healthy microservice architecture that needs more replicas, A cache problem in the SIEM-query service, An API gateway misconfiguration]
  answer: 0
  explain: Lockstep deploys and long synchronous chains are the signature of a distributed monolith. More replicas do not fix coupling; redraw boundaries around owned data and use async seams.
```

## 4. How do you trace a request end to end and find the trust boundaries?

Trace every request and every data item across components. For each hop ask: who is calling, with what identity, what data crosses, and what can go wrong. Then mark the **trust boundaries**: the lines where identity is (re)established, where authz is enforced and where tenant isolation must hold ([[rbac-abac-zerotrust]], [[mcp-security]]).

### The agent→SIEM request path

```animation
title: Agent query on the Unified Security Platform
nodes:
  - { id: agent, label: AI agent / MCP host, x: 6, y: 50 }
  - { id: gw, label: LB + API gateway, x: 30, y: 50 }
  - { id: svc, label: SIEM-query service, x: 56, y: 50 }
  - { id: cache, label: Redis cache, x: 84, y: 12 }
  - { id: db, label: SIEM store, x: 84, y: 88 }
  - { id: q, label: Kafka, x: 56, y: 92 }
steps:
  - { from: agent, to: gw, label: "1 Call tool with user token", narration: "Trust boundary 1. The agent calls the standardized API through the MCP surface carrying the end user's token. The load balancer spreads traffic, the gateway authenticates the token and applies rate limits per tenant." }
  - { from: gw, to: svc, label: "2 Route + identity context", narration: "Trust boundary 2. The gateway forwards to the capability with the verified identity and tenant id. The service re-checks authorization for this specific query, it does not blindly trust the edge." }
  - { from: svc, to: cache, label: "3 Tenant-scoped cache lookup", narration: "The cache key includes the tenant id. A hit returns in about 10 ms and protects the SIEM from repeated hot queries. A key without the tenant is a cross-tenant leak." }
  - { from: svc, to: db, label: "4 Miss: query SIEM store", narration: "On a miss the service queries the store with a tenant filter applied inside the query, inside its latency budget, with a bounded timeout." }
  - { from: db, to: svc, label: "5 Results", narration: "Results come back and are written to the cache with a TTL. The service emits an OpenTelemetry span per hop so the latency claims in the design are verifiable." }
  - { from: svc, to: q, label: "6 Async: expensive correlation", narration: "Slow correlation work is published to Kafka instead of blocking the agent. The event carries the tenant and caller identity so downstream consumers can enforce authz too." }
  - { from: svc, to: agent, label: "7 Response", narration: "The agent gets a fast answer now and can poll or subscribe for the correlation result later. The hot path stayed lean because the expensive part went async." }
```

### What to mark on the data-flow diagram

| Mark | Example on the platform |
| ---- | ----------------------- |
| Identity established | Gateway validates the OAuth token ([[oauth2-and-oidc]]) |
| Authz enforced | Gateway (coarse), capability service (fine-grained, per resource) |
| Tenant isolation | Cache keys, Kafka topic or partition scoping, store filters |
| Untrusted input enters | Vendor API payloads, log content, retrieved documents for RAG |
| Data leaves the platform | Calls to external LLMs and vendor APIs |

### Why a data-flow diagram is also a threat model

A data-flow diagram doubles as a threat-model surface ([[threat-modeling-and-platform-security]]). Every arrow crossing a trust boundary is a place to ask STRIDE-style questions: can the caller be spoofed, can the data be tampered with, can it leak to another tenant, can the hop be flooded? If you drew the boundaries in design, the pentest confirms them; if you did not, the pentest discovers them.

> **Analogy:** Trust boundaries are the security checkpoints in an airport. You know where each one is, what it checks and what happens if it fails. Nobody adds a checkpoint after the plane has boarded.

> **Explain it simply:** Follow one request from the user to the database and back. Every time it crosses from one owner or trust level to another, draw a line and write down who checks identity and permission there.

> **Watch out:** Scale mechanisms are the classic boundary bypass. A cache keyed only by query text, or a queue consumer running as a super-user, quietly undoes the authz you enforced at the gateway.

```quiz
- q: What is a trust boundary?
  options: [A line where identity or authz is re-established or tenant isolation must hold, The edge of the cloud VPC only, The boundary between two git repositories, The point where latency budgets are measured]
  answer: 0
  explain: Trust boundaries are where the level of trust changes, so identity, authorization or isolation must be enforced there. The VPC edge is one example, not the definition.
- q: Which places on the agent→SIEM path must enforce tenant isolation? (Select all that apply)
  options: [Cache keys, Kafka events and consumers, SIEM store queries, The TLS cipher suite]
  answer: [0, 1, 2]
  difficulty: medium
  explain: Any component that stores or forwards tenant data must scope it by tenant. The cipher suite protects the wire but does not separate tenants.
- q: Once the gateway has authorized a request, downstream services can skip authorization checks.
  answer: false
  difficulty: medium
  explain: The gateway does coarse checks. Services must still enforce fine-grained, per-resource authz (zero trust); otherwise any internal caller or gateway bug bypasses it.
```

## 5. How do you analyse a trade-off and make it explicit?

Every design choice gives something up. The skill is to name what you give up, decide by the quality attributes, and record the decision so nobody re-litigates it from scratch.

| Axis | Choice A | Choice B | Decide by |
| ---- | -------- | -------- | --------- |
| Coupling | Synchronous call | Async via [[kafka]] | Spikiness, independent scaling, latency budget |
| Consistency | Strong | Eventual | Correctness need vs availability (CAP) |
| Delivery | Build | Buy/adopt (Cribl, Istio) | Differentiation vs undifferentiated heavy lifting |
| State | Stateful service | Stateless + external store | Scalability, failover ([[scalability-reliability]]) |
| Data | Shared DB | Service-owned store | Blast radius, autonomy |

Every row that isn't obvious becomes an ADR ([[documentation-and-standards]]).

### Sync vs async

Use a **synchronous** call when the caller needs the answer to continue and the callee is fast and reliable enough to fit the latency budget. Use **async** ([[kafka]]) when the work is slow or spiky, the producer should not wait, or the consumer needs to scale and fail independently. The price of async: eventual consistency, duplicate handling (at-least-once delivery means consumers must be idempotent), and harder end-to-end debugging (you need trace context propagated through events).

### Consistency vs availability (CAP, precisely)

**CAP** says that during a **network partition** a distributed data store must choose between **consistency** (every read sees the latest write, or errors) and **availability** (every request gets a non-error answer, possibly stale). Partition tolerance is not optional in a real network, so "pick 2 of 3" is misleading: the real choice is C or A *when a partition happens*. When there is no partition, the trade-off is latency vs consistency (the PACELC framing).

On the platform: the **audit log** and **authz decisions** need strong consistency (a stale "allow" is a security bug). **Dashboards and detection views** can be eventually consistent within a stated lag.

### Build vs buy

Build what differentiates you (the standardization model, detection logic, agent workflows). Adopt what is undifferentiated heavy lifting (log routing with Cribl, mesh with Istio, Kafka itself). Record lock-in, cost and exit path in the ADR.

> **Analogy:** A trade-off is choosing a car: you can have cheap, fast or roomy, and every gain costs another. An ADR is the note in the glovebox saying why you chose the van, so nobody later asks why it isn't a sports car.

> **Explain it simply:** Every choice has a cost. Write down what you picked, what you gave up, and which requirement made you decide that way. That written note is the ADR.

> **Watch out:** "We chose eventual consistency" without a stated maximum lag and a list of data that must stay strongly consistent is not a decision; it is a future incident.

```quiz
- q: According to CAP, what must a distributed data store choose between during a network partition?
  options: [Consistency and availability, Consistency and partition tolerance, Latency and throughput, Durability and cost]
  answer: 0
  explain: Partitions happen in real networks, so P is not optional. During one you either refuse or delay answers (C) or answer possibly stale (A). "Pick any 2 of 3" is the common misreading.
- q: Which signals favour an asynchronous Kafka seam over a synchronous call? (Select all that apply)
  options: [Work is slow or spiky, The caller does not need the result to continue, Consumer must scale independently, The caller needs a strongly consistent answer immediately]
  answer: [0, 1, 2]
  difficulty: medium
  explain: Async suits slow, spiky, independently scaled work where the caller can move on. If the caller needs an immediate consistent answer, a synchronous call fits better.
- type: scenario
  difficulty: hard
  scenario: A team proposes making the authorization-decision cache eventually consistent with a 10-minute TTL to cut latency. Revoked users could keep access for up to 10 minutes.
  q: What is the best response?
  options: [Reject or bound it - authz needs near-strong consistency, so use a short TTL plus revocation events and fail closed, Accept it because eventual consistency is always fine for reads, Accept it but log the stale decisions, Remove the cache entirely and accept any latency]
  answer: 0
  explain: Stale allow decisions are a security bug, so this data belongs on the strong side of the trade-off. A short TTL with push invalidation on revocation keeps most of the latency win. Logging does not prevent the access; removing the cache entirely ignores the latency attribute.
```

## 6. How do you model the system at the right zoom level with C4?

Design at four zoom levels:

| Level | Shows | Audience |
| ----- | ----- | -------- |
| **Context** | The system as one box, plus external actors and systems | Stakeholders, security, new joiners |
| **Container** | Deployable/runnable units: gateway, services, Kafka, stores | Engineers, ops, architects |
| **Component** | Major parts inside one container | The team that owns it |
| **Code** | Classes, functions | Rarely needed; generate it if you must |

Stop zooming when the next level would no longer change a decision or help a reader. For most platform work, Context + Container for the whole system and Component for the one or two tricky containers is enough.

Keep them as **diagrams-as-code** (Mermaid) in the repo so they are versioned, reviewed in PRs and stay current.

### Example: container view of the platform

```mermaid
flowchart LR
    analyst([SOC analyst]) --> agent[AI agent / MCP host]
    agent --> gw[API gateway]
    gw --> mcp[MCP surface]
    mcp --> std[Standardization layer]
    std --> vend[["Vendor APIs (external)"]]
    mcp --> q[SIEM-query service]
    q --> redis[(Redis)]
    q --> store[(SIEM store)]
    src[["Log sources (external)"]] --> cribl[Cribl] --> kafka[(Kafka)] --> norm[Normalizer] --> store
    mcp --> llm[["LLM provider (external)"]]
```

Each box is something you deploy or run. External systems are drawn distinctly. A Component diagram would zoom into one box, for example the standardization layer's per-vendor adapters.

> **Analogy:** C4 is like map zoom levels: country, city, street, building. You would not draw every building on a country map, and you would not hand a tourist a plumbing plan.

> **Explain it simply:** Draw the system at the zoom level your reader needs: the big box and its neighbours for managers, the deployable pieces for engineers, the insides of one piece for its team. Keep the drawings as text in the repo so they change with the code.

> **Watch out:** Mixing levels in one diagram (a container box next to a class name next to an external SaaS) makes it unreadable. One diagram, one level.

```quiz
- q: At which C4 level do Kafka, the API gateway and the SIEM store appear as separate boxes?
  options: [Container, Context, Code, Deployment-only]
  answer: 1
  explain: Trick check - read carefully. Context shows the whole system as one box with external actors. Containers are the deployable/runnable units such as Kafka, the gateway and stores, so Container is the right level and Context is the tempting wrong one.
- q: Why keep architecture diagrams as code in the repo?
  options: [They are versioned and reviewed with the change so they do not drift, Binary diagrams cannot show colours, Mermaid diagrams run faster in production, C4 forbids any other format]
  answer: 0
  explain: Text diagrams live next to the code, change in the same PR and have history. Screenshots from a drawing tool go stale silently.
```

## 7. How do you right-size an architecture and know when to stop?

The best architecture is the *simplest one that meets the quality attributes*. Premature microservices, speculative CQRS and cargo-culted patterns ([[design-patterns]]) are design smells. Add complexity only when a measured quality attribute demands it.

### The right-sizing questions

1. Which quality attribute fails without this added piece? Show the number.
2. What does it cost to run, debug and staff?
3. Can a simpler option meet the number: a module instead of a service, a cache instead of CQRS, a queue instead of a saga, a managed service instead of self-hosting?
4. What is the trigger to revisit? ("Split the SIEM-query module into a service when query load needs independent scaling beyond 3 replicas of the monolith.")

### Worked example

A team proposes a separate "enrichment microservice" with its own database and a Kafka topic for 200 requests/day. The attributes: p99 ≤ 2 s, 99.5% availability. A module inside the existing API service meets both with no new deployable, no new failure mode and no new on-call surface. Record the trigger ("split when > 50 req/s or a separate team owns it") in an ADR and move on.

### The design doc and review

Before building, write a one-page **design doc** (context, components, data flow, trade-offs, risks) and review it. The review checks: are attributes numeric, does each component trace to an attribute, are trust boundaries marked, are non-obvious choices ADRs, and was the simpler option considered.

> **Analogy:** Right-sizing is packing for a trip by checking the weather forecast instead of packing for every possible climate. You can buy an umbrella when it rains.

> **Explain it simply:** Build the smallest thing that hits the numbers. When you add a box, be able to say which number it fixes, and write down when you would add the next one.

> **Watch out:** "We might need to scale" is not a driver. Speculative complexity costs you every day in deploys, debugging and on-call, and the scale you guessed at often arrives in a different shape.

```quiz
- q: What is the right-sizing rule for adding architectural complexity?
  options: [Add it only when a measured quality attribute demands it, Add it early so you never need to refactor, Copy the architecture of the largest company in your sector, Add it whenever a pattern is popular]
  answer: 0
  explain: Complexity has a running cost. Add it when a number requires it and record the trigger to revisit. Designing for imagined scale is the classic over-engineering mistake.
- q: A modular monolith with clear internal boundaries can be a right-sized design for a platform capability.
  answer: true
  explain: If it meets the quality attributes, a modular monolith avoids network, partial-failure and ops costs. Clear boundaries let you split later when a driver appears.
- type: scenario
  difficulty: hard
  scenario: An enrichment feature serves about 200 requests per day. A proposal adds a new microservice with its own database, a Kafka topic and CQRS read models. Targets are p99 under 2 s and 99.5% availability, both already met by the existing API service in tests.
  q: What should the design review conclude?
  options: [Implement it as a module in the existing service and record a split trigger in an ADR, Approve the microservice because it will be needed eventually, Approve CQRS but drop Kafka, Ask for a second database for redundancy]
  answer: 0
  explain: No quality attribute requires the extra pieces. A module meets the targets with no new failure modes. Writing the trigger down keeps the option open without paying for it now.
```

## 8. Connect

### Mind map

```mermaid
mindmap
  root((System design))
    Quality attributes
      Throughput
      p99 latency budget
      Availability SLO
      Consistency
      Tenant isolation
      Cost ceiling
      Back-of-envelope estimates
    Decomposition
      Single responsibility
      Explicit contracts
      Service-owned data
      Change rate and blast radius
      Modular monolith first
    Data flow
      Request path
      Trust boundaries
      Threat model surface
    Trade-offs
      Sync vs async
      Strong vs eventual
      CAP and PACELC
      Build vs buy
      ADRs
    C4 model
      Context
      Container
      Component
      Code
      Diagrams as code
    Right-sizing
      Driver per box
      Revisit triggers
      Design doc review
```

### Important terminologies

| Term | Meaning |
| ---- | ------- |
| Quality attribute | Non-functional requirement (scale, latency, availability, security, cost) that drives structure |
| Decomposition | Splitting a system into single-responsibility components with contracts |
| Trust boundary | Line where identity/authz is (re)established or tenant isolation enforced |
| C4 model | Context / Container / Component / Code hierarchy of architecture diagrams |
| ADR | Architecture Decision Record — one decision: context → decision → consequences |
| CAP | During a network partition, a distributed store chooses consistency or availability |
| PACELC | Extends CAP: if Partition, A vs C; Else, Latency vs Consistency |
| Right-sizing | Choosing the minimal architecture that still meets the attributes |
| Build vs buy | Trade-off between owning vs adopting a capability |
| Distributed monolith | Separately deployed services with monolith-level coupling |
| Back-of-envelope estimate | Rough arithmetic on load, storage and availability to sanity-check a design |

### Dependencies

```mermaid
flowchart LR
    DS[[distributed-systems]] --> SD[system-design]
    UP[[unified-platform-design]] --> SD
    API[[api-standardization]] --> SD
    MCP[[mcp-fundamentals]] --> SD
    SIEM[[siem-fundamentals]] --> SD
    SD --> SR[[scalability-reliability]]
    SD --> DP[[design-patterns]]
    SD --> DOC[[documentation-and-standards]]
```

- **Builds on:** [[distributed-systems]] (CAP, partial failure), [[unified-platform-design]] (the subject), [[api-standardization]] and [[openapi-and-contracts]] (component contracts), [[mcp-security]] / [[oauth2-and-oidc]] (trust boundaries), [[siem-fundamentals]] (the detection plane).
- **Depended on by:** the whole rest of this domain ([[scalability-reliability]], [[design-patterns]], [[documentation-and-standards]]) and the capstone.

## 9. Apply in real work

### Real-world examples

- **Agent investigation path:** user → [[mcp-fundamentals]] host → standardized API → gateway → SIEM-query service → [[kafka]]-fed store. Design decision: cache hot queries in [[redis]]; async the expensive correlations.
- **Ingestion subsystem:** thousands of sources → Cribl → [[kafka]] → normalizer → SIEM store. Decomposed as a pipeline of stateless stages, partitioned by source ([[data-pipelines]]).
- **Standardization layer:** 100+ vendor APIs behind one [[api-standardization]] contract — adapter per vendor, one unified model out.

### Scenario: "design it for 10×"

Leadership asks for 10× tenants next year. Walk the method: re-derive the attributes (500k events/s, ~43 TB/day raw), find what breaks first (Kafka partitions and normalizer replicas, SIEM store size and cost, per-tenant cache memory), decide which seams change (more partitions keyed by tenant, tiered storage for cold data, stricter per-tenant rate limits at the gateway), and record each change as an ADR. Most components should not change at all; that is the sign of good original boundaries.

### Design principles

- **Attributes first, boxes second** — name scale/latency/availability/security/cost before decomposing.
- **Explicit contracts** at every seam ([[api-standardization]], [[openapi-and-contracts]]).
- **Make trade-offs explicit and record them** (ADRs).
- **Design for the request path** — trace the agent→SIEM path end to end.
- **Right-size** — simplest architecture that meets the attributes; defer complexity.
- **Trust boundaries are design elements**, not afterthoughts ([[threat-modeling-and-platform-security]]).

### Best practices

- Write a one-page **design doc** (context, components, data flow, trade-offs, risks) before building ([[documentation-and-standards]]).
- Keep C4 diagrams-as-code in the repo next to the code they describe.
- One ADR per significant decision; link ADRs from the design doc.
- Validate the design against the quality attributes with numbers, not adjectives.
- Review the data-flow diagram as a threat model ([[threat-modeling-and-platform-security]]).

### Security considerations

- Identity and authz enforced at every trust boundary — gateway, MCP surface, per-capability ([[mcp-security]], [[oauth2-and-oidc]], [[rbac-abac-zerotrust]]).
- The design inherits the security platform ([[threat-modeling-and-platform-security]]); scale mechanisms (caches, queues) must not bypass authz or leak across tenants.
- Multi-tenant isolation is a first-class quality attribute, not a bolt-on.
- Security-critical paths must **fail closed** (elaborated in [[scalability-reliability]]).
- Data leaving the platform (vendor APIs, external LLMs) is a boundary too: decide what may be sent and redact the rest.

### Performance considerations

- Attach a **latency budget** to the request path and allocate it across hops (gateway + mesh + MCP + capability) — see [[scalability-reliability]].
- Prefer async ([[kafka]]) for slow/expensive work so hot paths stay lean.
- Design for measurement from day one: every component emits [[opentelemetry]] traces/metrics so the design's claims are verifiable in production.

### Common mistakes

- Drawing boxes before naming quality attributes — structure with no rationale.
- Distributed monolith: microservices that must deploy together and call each other synchronously ([[design-patterns]]).
- Shared mutable database across services — hidden coupling, huge blast radius.
- Premature microservices / speculative CQRS — complexity with no measured driver.
- Trust boundaries discovered during a pentest instead of during design.
- Design docs that describe the *how* but never the *why* (no trade-offs, no ADRs).
- Promising an SLO higher than the product of the synchronous dependencies' availabilities.

### Practical implementation

**Design-doc skeleton (put in the repo, keep it short):**

```markdown
# Design: <capability>
## Context & requirements
- Functional: <what it does>
- Quality attributes: throughput, p99 budget, availability SLO, consistency, isolation, cost
## Decomposition (C4 container level)
- <component> — responsibility, contract, owned data
## Data flow & trust boundaries
- <mermaid data-flow diagram; mark authz + tenant boundaries>
## Trade-offs (link ADRs)
- sync vs async: ADR-00x ; consistency: ADR-00y
## Risks & open questions
```

**Quality-attribute checklist as code (gate the design review):**

```yaml
quality_attributes:
  throughput_eps: 50000          # events/sec at peak
  p99_latency_ms: { agent_to_siem: 800 }
  availability_slo: "99.9%"
  consistency: eventual          # justified in ADR-004
  tenant_isolation: hard         # separate keyspaces + authz per tenant
  cost_ceiling_monthly_usd: 20000
```

**Back-of-envelope helper (keep it in the design repo):**

```python
def estimate(eps: int, event_bytes: int, retention_days: int, replication: int = 3) -> dict:
    mb_s = eps * event_bytes / 1e6
    tb_day = mb_s * 86_400 / 1e6
    return {"MB/s": mb_s, "TB/day": tb_day, "TB stored": tb_day * retention_days * replication}

def serial_availability(*deps: float) -> float:
    out = 1.0
    for a in deps:
        out *= a          # hard synchronous dependencies multiply
    return out

assert round(estimate(50_000, 1_000, 30)["TB/day"], 2) == 4.32
assert round(serial_availability(0.999, 0.999, 0.999), 4) == 0.997
```

### Hands-on exercises

See `planning/.../exercises/m6-security-integration.md` (E12–E14). Micro-drills:

1. Write the quality-attribute list for the agent→SIEM path (numbers, not adjectives).
2. Draw the C4 container diagram for the ingestion subsystem in Mermaid.
3. Mark every trust boundary on the Unified Security Platform data-flow diagram.
4. For one seam, write the sync-vs-async trade-off as a two-line ADR stub.
5. Run the back-of-envelope estimate for 10× load and name the first component that breaks.

## 10. Recall

### Revision notes

- System design = quality attributes → decomposition → data flow → explicit trade-offs → C4 diagrams.
- Attributes (scale/latency/availability/security/cost) drive structure, not features. Use numbers.
- Serial availabilities multiply; estimate throughput, storage and availability before building.
- Single-responsibility components with explicit contracts and owned data; right-size (no premature microservices).
- Trace the request path end to end; mark trust boundaries; the data-flow diagram is the threat-model surface.
- CAP: during a partition choose C or A; authz and audit stay strong, views can be eventual.
- Record non-obvious choices as ADRs; keep C4 diagrams-as-code.
- This domain *composes* the platform — link out, don't re-teach.

### Flashcards

```flashcards
- front: The system-design loop in order?
  back: Quality attributes (numbers) → decompose (components + contracts) → data flow + trust boundaries → trade-offs as ADRs → C4 diagrams-as-code → right-size.
- front: Quality attribute vs functional requirement?
  back: Functional = what it does. Quality attribute = how well (throughput, p99 latency, availability, consistency, isolation, cost). Attributes drive structure.
- front: Downtime allowed by 99.9% over 30 days?
  back: About 43.2 minutes (43,200 min × 0.001).
- front: Availability of three serial 99.9% dependencies?
  back: About 99.7% (0.999³). Serial hard dependencies multiply.
- front: 50k events/s at 1 KB each, per day?
  back: 50 MB/s ≈ 4.3 TB/day raw.
- front: Signs of a distributed monolith?
  back: Lockstep deploys, changes ripple across services, long synchronous call chains, shared database.
- front: Best criterion for component boundaries?
  back: Change rate and blast radius, with each component owning its data. Not technical layers.
- front: What is a trust boundary?
  back: A line where identity is (re)established, authz enforced or tenant isolation must hold.
- front: CAP stated precisely?
  back: During a network partition, a distributed store must choose consistency or availability. P is not optional.
- front: The four C4 levels?
  back: Context, Container, Component, Code. Stop zooming when the next level would not change a decision.
- front: Build vs buy rule of thumb?
  back: Build what differentiates you; adopt undifferentiated heavy lifting; record lock-in and exit path in the ADR.
- front: Right-sizing test for a new box?
  back: Name the quality attribute that fails without it, its cost, the simpler alternative, and the trigger to revisit.
- front: Why is a data-flow diagram also a threat model?
  back: Every arrow crossing a trust boundary is where spoofing, tampering, leakage or flooding can happen.
```

### Interview Q&A

<details>
<summary>Design the Unified Security Platform for 10× scale — what changes and why?</summary>

Start by re-deriving the quality attributes at 10×: 500k events/s ingest (~43 TB/day raw at 1 KB/event), more tenants, same p99 and SLO targets. Then find what breaks first by estimate: Kafka partition count and normalizer consumers (partitions ≥ peak_eps / per_consumer_eps), SIEM store size and cost (tiered hot/cold storage), per-tenant cache memory, and gateway rate limits. Change those seams: more partitions keyed by tenant/source, consumer-group autoscaling on lag, tiered storage, stricter per-tenant quotas, async for anything heavy. Components with good boundaries (gateway, standardization adapters) mostly scale by adding replicas. Each change gets an ADR, and load tests plus [[opentelemetry]] traces prove the new numbers.

</details>

<details>
<summary>How do you turn a vague "make it fast and reliable" into a designable spec?</summary>

Translate each adjective into a measurable quality attribute: "fast" → p99 ≤ 800 ms for the agent→SIEM query at peak; "reliable" → 99.9% monthly availability (43.2 min error budget); add throughput, consistency (max acceptable lag), isolation and cost. Agree the numbers with stakeholders, put them at the top of the design doc as a checklist, and check every later decision against them.

</details>

<details>
<summary>Walk the agent→SIEM request path and mark every trust boundary.</summary>

Agent/MCP host → gateway: boundary 1, the user's token is authenticated and rate-limited per tenant. Gateway → capability service: boundary 2, identity and tenant are forwarded and the service enforces fine-grained authz itself. Service → cache and store: tenant isolation must hold in cache keys and query filters. Service → Kafka: events carry tenant and caller context so consumers enforce authz. Service → vendor APIs or external LLM: data leaves the platform, so send only what is allowed and treat responses as untrusted input. Each crossing is a threat-model checkpoint.

</details>

<details>
<summary>When is async (Kafka) the right seam vs a synchronous call? Trade-offs?</summary>

Async when work is slow or spiky, the caller does not need the result to continue, or producer and consumer must scale and fail independently (ingestion, correlations). Sync when the caller needs an immediate, consistent answer and the callee fits the latency budget (authz check, cached query). Async costs: eventual consistency, duplicates from at-least-once delivery (idempotent consumers), lag to monitor and harder tracing. Sync costs: coupled availability (serial dependencies multiply) and tail latency.

</details>

<details>
<summary>What are the C4 levels and when do you stop zooming in?</summary>

Context (system plus external actors), Container (deployable/runnable units), Component (parts inside one container), Code (classes; rarely drawn). Stop when the next level would not change a decision or help a reader. Typically Context and Container for the whole platform and Component only for complex containers like the standardization layer.

</details>

<details>
<summary>How do you decide build vs buy on this platform?</summary>

Ask whether the capability differentiates the platform. Build the unified data model, adapters, detection logic and agent workflows. Adopt Kafka, Cribl, Istio and managed stores, which are undifferentiated heavy lifting. Weigh total cost (licence plus ops vs engineering time), fit to the quality attributes, lock-in and exit path, and the security posture of the vendor. Record it in an ADR.

</details>

<details>
<summary>Give an example of right-sizing — where did you not add a microservice?</summary>

An enrichment feature at ~200 requests/day with p99 ≤ 2 s and 99.5% availability. A separate service with its own database and Kafka topic would add a deployable, a failure mode and on-call load with no attribute requiring it. It went in as a module in the existing API service, with an ADR stating the trigger to split (sustained > 50 req/s or a separate owning team).

</details>

<details>
<summary>Why is a data-flow diagram also a threat model?</summary>

It shows every component, data store and arrow, and where trust changes. Each arrow crossing a trust boundary is where you ask STRIDE questions: spoofing (who is calling), tampering (can data be altered), information disclosure (can it leak cross-tenant), denial of service (can the hop be flooded), elevation of privilege. Drawing it during design means boundaries are designed, not discovered by a pentest.

</details>

<details>
<summary>What is a distributed monolith and how do you get out of one?</summary>

Separately deployed services that must still deploy together, share a database or chain synchronous calls for one request. You pay microservice costs with monolith coupling. Get out by redrawing boundaries around owned data and change rate, replacing shared tables with contracts and events, moving non-urgent work to async seams, and sometimes merging services back into a modular monolith.

</details>

## 11. Final quiz

```quiz final
- q: What does ADR stand for in system design?
  options: [Architecture Decision Record, Application Deployment Runbook, API Design Review, Availability Degradation Report]
  answer: 0
  difficulty: easy
  explain: An ADR records one decision with its context and consequences. The others are made-up expansions.
- q: Which C4 level shows the system as a single box with its users and external systems?
  options: [Component, Container, Context, Code]
  answer: 2
  difficulty: easy
  explain: Context is the highest zoom-out level. Container breaks the system into deployable units, which is the common confusion.
- q: Back-of-envelope estimates should be done before building to check the design is in the right ballpark.
  answer: true
  difficulty: easy
  explain: A few lines of arithmetic on throughput, storage and availability catch designs that cannot work, for almost no cost.
- q: Which items belong in the quality-attribute list of a design doc? (Select all that apply)
  options: [p99 latency target, Availability SLO, Cost ceiling, The list of UI screens]
  answer: [0, 1, 2]
  difficulty: easy
  explain: Latency, availability and cost are quality attributes. UI screens are functional scope.
- q: An ingest pipeline receives 20,000 events/s averaging 500 bytes. About how much raw data arrives per day?
  options: [About 0.86 TB, About 8.6 TB, About 86 GB, About 1.7 TB]
  answer: 0
  difficulty: medium
  explain: 20,000 × 500 B = 10 MB/s; × 86,400 s = 864 GB ≈ 0.86 TB. 8.6 TB comes from slipping a factor of 10 in the units.
- q: Which statements about trust boundaries are correct? (Select all that apply)
  options: [They are where identity or authz is enforced, Caches and queues can bypass them if not tenant-scoped, They should be marked on the data-flow diagram during design, Internal service-to-service calls never cross one]
  answer: [0, 1, 2]
  difficulty: medium
  explain: Boundaries exist wherever trust changes, including between internal services in a zero-trust design. Assuming internal calls are trusted is the classic mistake.
- q: A team splits services by layer - one UI service, one business-logic service, one data service shared by all features. What is the main problem?
  options: [Every feature change touches all three services, so they deploy in lockstep, Layers cannot be containerized, It violates CAP, It prevents the use of caches]
  answer: 0
  difficulty: medium
  explain: Layer splits cut across change lines, so features ripple through every service. Boundaries should follow change rate and blast radius.
- q: Under the PACELC framing, what is the trade-off when there is no network partition?
  options: [Latency vs consistency, Availability vs partition tolerance, Cost vs durability, Throughput vs security]
  answer: 0
  difficulty: medium
  explain: PACELC says if Partition then A vs C, Else Latency vs Consistency. Synchronous replication buys consistency at the price of latency even when the network is healthy.
- q: Which decisions would you typically buy or adopt rather than build on this platform? (Select all that apply)
  options: [Kafka as the event backbone, Istio as the service mesh, The unified security data model, Cribl for log routing]
  answer: [0, 1, 3]
  difficulty: medium
  explain: Kafka, Istio and Cribl are undifferentiated heavy lifting. The unified data model is the platform's differentiation, so you build it.
- q: Event-driven async seams remove the need for consumers to be idempotent.
  answer: false
  difficulty: medium
  explain: Kafka and most brokers deliver at least once, so consumers see duplicates on retries and rebalances. Idempotency is required, not optional.
- type: scenario
  difficulty: hard
  scenario: Product promises a 99.95% monthly SLO for agent queries. The path synchronously calls the gateway (99.99%), the authz service (99.9%), and the SIEM store (99.9%).
  q: What is the best design response?
  options: [The path tops out near 99.79%, so remove hard dependencies with caching or async, raise the dependencies, or lower the SLO, Promise 99.95% because each hop is above 99.9%, Add more gateway replicas, Measure the mean latency instead]
  answer: 0
  explain: 0.9999 × 0.999 × 0.999 ≈ 0.9979. The promise exceeds what the chain can deliver. Fix the chain or the promise. Extra gateway replicas address the strongest link, not the weakest.
- type: scenario
  difficulty: hard
  scenario: A cache in front of the SIEM-query service keys entries by the normalized query text only. Two tenants frequently run the same saved search.
  q: What is the risk and the fix?
  options: [Cross-tenant data leak - include the tenant id and authz scope in the cache key, Cache stampede - add jittered TTLs, Stale data - lower the TTL to one second, No risk because the gateway already checked the token]
  answer: 0
  explain: Identical query text from two tenants hits the same entry, so tenant B can receive tenant A's results. The key must encode tenant and scope. Stampedes and staleness are real but not the issue here, and gateway authz does not protect a shared cache.
- type: scenario
  difficulty: hard
  scenario: A design review shows boxes and arrows for a new threat-intel capability but no numbers. The team says they will tune performance later.
  q: What should the reviewer ask for first?
  options: [Quality attributes with numbers - throughput, p99, availability, consistency, isolation, cost, A more detailed Component diagram, A list of design patterns used, The programming language choice]
  answer: 0
  explain: Without attributes there is no way to judge whether any box is needed or sufficient. More diagrams or patterns without numbers just add detail to an unjustified structure.
- type: scenario
  difficulty: hard
  scenario: Detection dashboards read from a replicated store. During a network partition between regions, the team must choose between showing possibly stale data or returning errors. The audit-log service shares the same store.
  q: Which is the best decision?
  options: [Serve dashboards available-but-stale with a visible lag indicator, and keep audit writes on the consistent side even if that means rejecting them, Make everything available and accept stale audit records, Make everything consistent and let dashboards error, Disable replication]
  answer: 0
  explain: Different data has different consistency needs. Dashboards tolerate bounded staleness; audit and authz cannot. One global choice either breaks security or availability needlessly.
- q: Which practices keep a design honest after it ships? (Select all that apply)
  options: [OpenTelemetry traces and metrics on every component, Diagrams-as-code updated in the same PR as behaviour changes, ADRs superseded when decisions change, A one-time architecture slide deck]
  difficulty: hard
  answer: [0, 1, 2]
  explain: Telemetry verifies latency and availability claims; versioned diagrams and superseded ADRs keep the record current. A one-off slide deck goes stale on the next change.
- type: scenario
  difficulty: hard
  scenario: Ingestion is synchronous - log sources POST to the normalizer, which writes to the SIEM store. During a log surge the store slows, normalizer threads block, and sources start dropping logs.
  q: What is the best structural change?
  options: [Put Kafka between sources and normalizer so producers write durably and consumers scale on lag, Give the normalizer more threads, Increase the store timeout to 60 seconds, Ask sources to retry immediately on failure]
  answer: 0
  explain: An async durable buffer decouples producer and consumer rates and turns overload into lag instead of loss. More threads or longer timeouts deepen the pile-up; immediate retries become a retry storm.
```

## 12. References

- C4 model — <https://c4model.com/>
- Architecture Decision Records — <https://adr.github.io/>
- Google SRE Book (Service Level Objectives) — <https://sre.google/sre-book/service-level-objectives/>
- Google SRE Workbook (design for reliability) — <https://sre.google/workbook/table-of-contents/>
- AWS Well-Architected Framework — <https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html>
- Apache Kafka — <https://kafka.apache.org/documentation/>
- OpenTelemetry — <https://opentelemetry.io/docs/>

## 13. Completion criteria

- [ ] Produce a design doc for one platform capability: quality attributes, decomposition, data flow, trade-offs.
- [ ] Draw C4 context + container diagrams for the Unified Security Platform in Mermaid.
- [ ] Mark all trust boundaries on the data-flow diagram.
- [ ] Write ≥2 ADRs for non-obvious trade-offs and link them from the design doc.
- [ ] Defend one right-sizing decision (where you avoided complexity).
- [ ] Run a back-of-envelope estimate (throughput, storage, serial availability) for 10× load.
- [ ] Score 80%+ on the Hard final quiz.
