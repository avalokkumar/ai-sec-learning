# Design Patterns — Distributed & Integration

> **Domain:** architecture
> **Target level:** Advanced (source: feature-024, M6; W24 treated Advanced per `init.md` L894–L895)
> **Source specs:** feature-024 (Week 24) — planning/ai-native-security-platform-engineer/features/feature-024-architecture-design.md
> **Prerequisites:** [[system-design]], [[scalability-reliability]], [[distributed-systems]], [[api-standardization]], [[kafka]]
> **Feeds into:** [[documentation-and-standards]]

---

## 1. Introduction

Design patterns are named, reusable solutions to recurring distributed-systems and integration problems. This note covers the ones a platform engineer actually reaches for on the Unified Security Platform (`docs/init.md` L12–L44) — **fit-for-purpose, not cargo-culted** — plus the **anti-patterns** worth naming so you can say why you avoided them. Patterns here *compose* mechanisms taught elsewhere ([[kafka]], [[service-mesh]], [[api-standardization]]); this note is about *when and why*, not re-teaching them.

## 2. Learning objectives

- Choose distributed patterns (circuit breaker, bulkhead, retry-with-backoff, saga, CQRS, event-driven) for the right problem.
- Choose integration patterns (adapter, anti-corruption layer, facade, gateway) for the standardization layer.
- Name and avoid the anti-patterns (distributed monolith, chatty sync, shared mutable DB, premature microservices).
- Justify every pattern against a quality attribute — no pattern without a driver.

## 3. Why this topic exists

The platform standardizes 100+ heterogeneous vendor APIs ([[api-standardization]]) and serves agents over spiky, failure-prone links. These problems have well-worn solutions; reinventing them wastes effort and misses edge cases. But patterns are also over-applied — a saga where a transaction would do, microservices where a module would do. The skill is *selection and justification*, tied to the quality attributes from [[system-design]] and [[scalability-reliability]].

## 4. Industry adoption

Circuit breaker / bulkhead / retry are first-class in [[service-mesh]] (Istio/Envoy) and libraries (Resilience4j). Event-driven + CQRS + saga are the standard microservices toolkit (documented in Microsoft's Cloud Design Patterns and Chris Richardson's microservices catalog). Adapter / anti-corruption layer / gateway come from GoF + DDD (Evans) + EIP (Hohpe) and are exactly how integration platforms wrap vendor APIs.

## 5. Architecture overview

Where each pattern lives on the reference platform:

```mermaid
flowchart TD
    AG[AI Agents] --> GW[API Gateway<br/>Gateway + Facade]
    GW --> STD[Standardization layer<br/>Adapter + Anti-Corruption Layer per vendor]
    STD --> CB[Circuit breaker + Bulkhead<br/>per vendor call]
    CB --> V1[Vendor A API]
    CB --> V2[Vendor B API]
    GW --> CMD[Write path<br/>Command / Saga]
    GW --> QRY[Read path<br/>Query / CQRS view]
    CMD --> BUS[(Kafka<br/>Event-driven)]
    BUS --> QRY
    BUS --> SIEM[SIEM projection]
```

## 6. Core concepts

### 6.1 Distributed patterns

| Pattern | Solves | Use on platform | Note |
| ------- | ------ | --------------- | ---- |
| **Circuit breaker** | Cascading failure from a down dependency | Vendor API calls; fail fast + serve cached last-good | Often provided by [[service-mesh]]; see [[scalability-reliability]] |
| **Bulkhead** | One dependency exhausting shared resources | Isolate per-vendor thread/connection pools | Blast-radius containment |
| **Retry with backoff + jitter** | Transient faults | Idempotent calls only; bounded attempts + timeout | Jitter prevents retry storms |
| **Saga** | Distributed transaction without 2PC | Multi-step remediation across capabilities | Compensating actions on failure |
| **CQRS** | Divergent read vs write models/scale | Separate SIEM query views from write path | Only where read/write pressure truly differs |
| **Event-driven** | Decoupling, spiky async work | [[kafka]] between ingest, normalize, project | Backpressure + independent scale |

### 6.2 Integration patterns

| Pattern | Solves | Use on platform |
| ------- | ------ | --------------- |
| **Adapter** | Different vendor interfaces | One adapter per integration → unified model ([[api-standardization]]) |
| **Anti-corruption layer (ACL)** | Vendor model leaking into the core | Translate vendor payloads/schemas at the boundary; core stays clean |
| **Facade** | Complex subsystem, simple caller | One coherent capability API over many internal calls |
| **Gateway** | Cross-cutting concerns at the edge | [[api-gateways]]: authn/authz ([[oauth2-and-oidc]]), rate-limit, routing |

The standardization layer is essentially **Adapter + ACL** repeated per vendor, fronted by a **Gateway + Facade** — turning "100 integrations, all different" (`init.md` L122–L167) into "every integration behaves similarly."

### 6.3 Selection discipline

Every pattern must trace to a **quality attribute** (from [[system-design]]) or a concrete failure mode (from [[scalability-reliability]]). No driver → no pattern. A circuit breaker with no flaky dependency is dead complexity; CQRS with symmetric read/write is over-engineering.

### 6.4 Anti-patterns to name and avoid

| Anti-pattern | Symptom | Instead |
| ------------ | ------- | ------- |
| **Distributed monolith** | Services deploy together, sync-chatter constantly | Real boundaries; async via [[kafka]] |
| **Chatty synchronous calls** | N sequential hops per request, tail latency blows up | Batch, cache, fan-out in parallel, async |
| **Shared mutable database** | Many services write one schema | Service-owned data; events for sharing |
| **Premature microservices** | Many services, tiny team, no scale driver | Modular monolith until a driver appears |
| **Cargo-culted patterns** | Saga/CQRS with no rationale | Justify against an attribute or delete |

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Circuit breaker | Fails fast to a struggling dependency to stop cascades |
| Bulkhead | Resource isolation so one failure can't sink the ship |
| Saga | Sequence of local transactions with compensations, no 2PC |
| CQRS | Command Query Responsibility Segregation — separate read/write models |
| Event-driven | Components communicate via async events (e.g. [[kafka]]) |
| Adapter | Wraps a foreign interface to a common one |
| Anti-corruption layer | Translation boundary keeping vendor models out of the core |
| Distributed monolith | Microservices with monolith coupling — worst of both |

## 8. Dependencies

```mermaid
flowchart LR
    SD[[system-design]] --> DPN[design-patterns]
    SR[[scalability-reliability]] --> DPN
    DS[[distributed-systems]] --> DPN
    API[[api-standardization]] --> DPN
    KAFKA[[kafka]] --> DPN
    DPN --> DOC[[documentation-and-standards]]
```

Patterns realize the trade-offs from [[system-design]] and the resilience goals from [[scalability-reliability]], using [[kafka]]/[[service-mesh]]/[[api-gateways]] as mechanism. The *choices* get recorded in [[documentation-and-standards]] as ADRs.

## 9. Design principles

- **Pattern follows driver** — quality attribute or failure mode first, pattern second.
- **Prefer the simplest** — module before service, sync before saga, until a driver appears.
- **Isolate failure** — breakers + bulkheads at every external boundary.
- **Decouple by events** where work is spiky or independently scaled ([[kafka]]).
- **Wrap foreign models at the boundary** (ACL) — keep the core clean.
- **Name the anti-pattern you avoided** in the ADR.

## 10. Real-world examples

- **Adapter + ACL:** Splunk, Crowdstrike, Okta each get an adapter translating their payload to the unified model; the core never sees vendor quirks ([[api-standardization]]).
- **Circuit breaker + bulkhead:** a down vendor trips its breaker in its own pool; other vendors and the rest of the platform are unaffected ([[scalability-reliability]]).
- **Saga:** "isolate host + open incident + notify" spans three capabilities; if incident-creation fails, the isolate step is compensated (re-enabled).
- **Event-driven + CQRS:** ingest writes events to [[kafka]]; separate projections build the SIEM query view — read scale independent of write scale.

## 11. Best practices

- Use the [[service-mesh]] for breaker/retry/timeout where possible — config over code.
- Retries only on **idempotent** operations; always bound attempts + timeout + jitter.
- Sagas need explicit compensations and idempotent steps; design the unhappy path first.
- One ACL per external system; never let a vendor field type reach the core domain.
- Record each significant pattern choice as an ADR ([[documentation-and-standards]]).

## 12. Security considerations

- Patterns must not bypass security: the **gateway** is where authn/authz + rate-limiting sit ([[api-gateways]], [[oauth2-and-oidc]], [[mcp-security]]).
- Saga compensations for security actions (e.g. un-isolate a host) need strict authz + audit ([[siem-fundamentals]]) — a compensation is a privileged action.
- Breakers/degradation on security paths must **fail closed** ([[scalability-reliability]]).
- ACLs are a good place to enforce input validation on untrusted vendor data ([[threat-modeling-and-platform-security]]).

## 13. Performance considerations

- Event-driven + CQRS trade latency (eventual consistency) for read/write scale — justify it.
- Bulkheads cost resources (separate pools) — size them; too many is waste.
- Breakers reduce tail latency under failure by failing fast instead of waiting on timeouts.
- Chatty sync patterns are the most common performance anti-pattern — batch/parallelize/cache.

## 14. Common mistakes

- Applying saga/CQRS with no scale or transaction driver (cargo cult).
- Retrying non-idempotent operations → duplicate remediations.
- Sagas with no compensation path — stuck half-done state.
- Leaking vendor schema into the core (skipping the ACL) — coupling to every vendor's changes.
- Building microservices that are really a distributed monolith.
- Hand-rolling circuit breakers when the mesh already provides them.

## 15. Practical implementations

**Adapter → unified model (Anti-corruption boundary):**

```python
class VendorAdapter(Protocol):
    def to_unified(self, raw: dict) -> UnifiedEvent: ...   # ACL: vendor -> core model

class OktaAdapter:
    def to_unified(self, raw):                              # translate at the boundary
        return UnifiedEvent(actor=raw["actor"]["alternateId"],
                            action=raw["eventType"],
                            ts=parse(raw["published"]))
# core code depends on UnifiedEvent only — never on Okta's shape
```

**Saga with compensation (sketch):**

```python
steps = [
    Step(do=isolate_host,     undo=unisolate_host),        # each step idempotent
    Step(do=open_incident,    undo=close_incident),        # + has a compensation
    Step(do=notify_soc,       undo=None),
]
run_saga(steps)   # on failure at step k, run undo for k-1..0 (compensate)
```

**Pattern-selection ADR stub (justify or delete):**

```markdown
# ADR-011: Circuit breaker on vendor calls
Driver: vendor APIs fail intermittently (failure mode, scalability-reliability).
Decision: Envoy outlier detection + local breaker; serve cached last-good.
Anti-pattern avoided: retry storm against a down vendor.
```

## 16. Hands-on exercises

See `planning/.../exercises/m6-security-integration.md` (E12–E14). Micro-drills:

1. Map each reference-platform component to the pattern(s) it uses and the driver.
2. Write the adapter + ACL for one vendor's log payload → unified model.
3. Design a 3-step remediation saga with compensations; mark idempotency.
4. Pick one anti-pattern present in a naive design and refactor it away in an ADR.

## 17. Revision notes

- Distributed: circuit breaker, bulkhead, retry+backoff+jitter, saga, CQRS, event-driven.
- Integration: adapter, anti-corruption layer, facade, gateway — the standardization layer = adapter+ACL per vendor behind a gateway+facade.
- Every pattern needs a driver (quality attribute or failure mode); else it's complexity.
- Anti-patterns: distributed monolith, chatty sync, shared mutable DB, premature microservices, cargo cult.
- Prefer mesh-provided resilience; retries only on idempotent ops.
- Record pattern choices (and avoided anti-patterns) as ADRs.

## 18. Interview questions

1. Circuit breaker vs bulkhead vs retry — when each, and can they combine?
2. When is a saga the right call vs a single transaction? What breaks without compensations?
3. When does CQRS earn its complexity, and when is it over-engineering?
4. Explain adapter + anti-corruption layer for the standardization layer.
5. Name three distributed anti-patterns and how you'd refactor each.
6. How do you decide between synchronous and event-driven integration?
7. Where does the gateway pattern enforce security, and why there?
8. How do you justify (or reject) a pattern in an ADR?

## 19. References

- Microsoft Cloud Design Patterns — <https://learn.microsoft.com/en-us/azure/architecture/patterns/>
- Microservices patterns (Chris Richardson) — <https://microservices.io/patterns/>
- Enterprise Integration Patterns — <https://www.enterpriseintegrationpatterns.com/>
- Envoy circuit breaking / outlier detection — <https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/circuit_breaking>
- Apache Kafka — <https://kafka.apache.org/documentation/>

## 20. Completion criteria

- [ ] For each reference-platform component, name the pattern(s) used and the driver.
- [ ] Implement an adapter + ACL turning one vendor payload into the unified model.
- [ ] Design a remediation saga with compensations and idempotent steps.
- [ ] Identify ≥3 anti-patterns and show the fit-for-purpose alternative.
- [ ] Write an ADR that justifies one pattern and names the anti-pattern avoided.
