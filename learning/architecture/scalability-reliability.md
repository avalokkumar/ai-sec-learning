# Scalability, Reliability & Performance

> **Domain:** architecture
> **Target level:** Advanced (source: feature-024, M6; W24 treated Advanced per `init.md` L894–L895)
> **Source specs:** feature-024 (Week 24) — planning/ai-native-security-platform-engineer/features/feature-024-architecture-design.md
> **Prerequisites:** [[system-design]], [[distributed-systems]], [[slos-and-error-budgets]], [[kafka]], [[opentelemetry]]
> **Feeds into:** [[design-patterns]], [[documentation-and-standards]]

---

## 1. Introduction

These are the **quality attributes that decide whether the design from [[system-design]] survives production**: scalability (grow with load), reliability (survive failure), and performance (stay fast). This note composes the platform's existing pieces — [[kafka]] for async/partitioning, [[redis]] for caching, [[service-mesh]] for resilient east-west traffic, [[slos-and-error-budgets]] for targets, [[opentelemetry]] to measure — and applies capacity and failure-mode reasoning to the Unified Security Platform (`docs/init.md` L12–L44, diagrammed in [[system-design]]).

## 2. Learning objectives

- Design horizontal scalability: stateless services, partitioning/sharding, backpressure.
- Design reliability: redundancy, failover, graceful degradation, no single point of failure.
- Set and defend performance: latency budgets, caching, async, streaming; tail latency.
- Do capacity planning from throughput + growth numbers.
- Enumerate failure modes and decide fail-open vs fail-closed per path.
- Use SLOs / error budgets to *prioritize* reliability work, and [[opentelemetry]] to validate it.

## 3. Why this topic exists

The reference platform ingests logs from thousands of sources and serves AI agents on-demand — spiky, high-fan-out, latency-sensitive traffic. A design that ignores partial failure or tail latency looks fine in review and collapses under a log surge or a flaky vendor. You cannot *claim* scalable/reliable/fast — you specify targets (SLOs), design for them, and measure ([[opentelemetry]]).

## 4. Industry adoption

Google SRE codified SLIs/SLOs/error budgets; the source's stack embodies the mechanisms: [[kafka]] partitions for horizontal ingest scale, [[redis]] for read caching, [[service-mesh]] (Istio/Envoy) for retries/timeouts/outlier-detection, autoscaling on Kubernetes ([[kubernetes]]). Chaos engineering (Netflix) validates reliability claims. Every major cloud platform runs this playbook.

## 5. Architecture overview

Quality attributes overlaid on the reference platform's request + ingest paths:

```mermaid
flowchart TD
    LB[Load balancer] --> GW[API Gateway<br/>stateless · autoscaled]
    GW --> SVC[Capability services<br/>stateless replicas]
    SVC --> CACHE[(Redis<br/>hot reads)]
    SVC --> Q[(Kafka<br/>async · backpressure · partitioned)]
    SVC --> DB[(Partitioned + replicated stores)]
    SVC --> CB[Circuit breakers<br/>to vendor APIs]
    Q --> N[Normalizer replicas<br/>consumer-group autoscale]
    N --> DB
    SVC -.multi-AZ failover.- SVC2[Replicas / other AZ]
    OTEL[OTel traces + metrics] -.observes.-> SVC
    OTEL --> SLO[SLO dashboards + error budget]
```

Read it two ways: the **hot path** (LB → gateway → stateless capability → cache/DB) must hold a latency budget; the **ingest path** (Kafka → normalizer → store) must absorb spikes via partitioning + backpressure without loss.

## 6. Core concepts

### 6.1 Scalability

- **Statelessness** — capability services hold no session state; state lives in [[redis]]/DB. Any replica serves any request, so scaling = add replicas behind the [[load-balancer]] ([[api-gateways]]).
- **Horizontal > vertical** — scale out with replicas + autoscaling ([[kubernetes]] HPA) on real signals; vertical hits a ceiling.
- **Partitioning / sharding** — split data and streams by key ([[kafka]] partitions keyed by source/tenant, [[data-pipelines]]) so throughput scales with partition count and consumers scale in a consumer group.
- **Backpressure + async** — decouple producers/consumers with [[kafka]]; bound queue lag; shed or buffer instead of overloading downstream.
- **Caching** — [[redis]] for hot reads; guard against stampedes (request coalescing, jittered TTLs).

### 6.2 Reliability

- **Redundancy + failover** — N+1 replicas across AZs; no single point of failure. Health checks + LB eject bad instances.
- **Graceful degradation** — shed load, serve stale-but-safe from cache, disable non-critical features before failing the whole request.
- **Circuit breakers / bulkheads / retries** — isolate a failing dependency so it can't cascade (patterns detailed in [[design-patterns]]); retries with backoff + jitter + bounded timeouts.
- **Idempotency** — safe retries require idempotent operations (idempotency keys), especially with at-least-once [[kafka]] delivery.
- **SLOs + error budgets** — define SLIs (availability, latency), set SLOs, and let the **error budget** decide whether to ship features or invest in reliability ([[slos-and-error-budgets]]).

### 6.3 Performance

- **Latency budgets** — allocate the end-to-end target across hops. Example agent→SIEM budget:

| Hop | Budget (ms) |
| --- | ----------- |
| Gateway + authz | 50 |
| Service mesh routing | 20 |
| MCP + standardized API | 80 |
| Cache lookup (hit) | 10 |
| SIEM query (miss) | 600 |
| Serialization + return | 40 |
| **Total p99 target** | **800** |

- **Caching, batching, streaming** — coalesce chatty calls; stream large results; batch writes.
- **Tail latency** — optimize **p99/p99.9**, not the mean; one slow hop dominates fan-out. Use hedged requests where safe.
- **Measure before optimizing** — [[opentelemetry]] traces find the real bottleneck; optimizing by guess wastes effort.

### 6.4 Capacity planning

From peak throughput and growth: `partitions ≥ peak_eps / per_consumer_eps`; replica count from `peak_rps × p99_service_time / target_utilization`. Headroom for spikes + failover (lose an AZ and still serve). Re-derive when traffic grows; autoscale within the planned envelope.

### 6.5 Failure modes

Enumerate what breaks and the response. Critically, decide **fail-open vs fail-closed** per path: security-critical paths ([[oauth2-and-oidc]], authz in [[mcp-security]], [[rbac-abac-zerotrust]]) **fail closed**; availability-oriented read paths may degrade/serve-stale (fail-open) if safe.

| Failure | Blast radius | Response |
| ------- | ------------ | -------- |
| Vendor API down | one capability | Circuit break → cached last-good / degrade |
| Kafka consumer lag | ingest delay | Autoscale consumers; backpressure producers |
| AZ loss | replicas in that AZ | Failover to other AZ (N+1 capacity) |
| Cache down | latency ↑ | Fall through to DB; rebuild cache |
| AuthZ service down | security path | **Fail closed** — deny |

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Stateless | Service holds no per-request state; any replica serves any request |
| Partition/shard | Split of data/stream by key enabling parallel scale |
| Backpressure | Signal that slows producers when consumers can't keep up |
| Graceful degradation | Reduced-but-working behavior under stress instead of hard failure |
| Circuit breaker | Fails fast to a struggling dependency to prevent cascade |
| SLI / SLO / error budget | Indicator / target / allowed unreliability that gates feature vs reliability work |
| Tail latency (p99/p99.9) | Slowest requests; what fan-out systems feel |
| Fail-closed / fail-open | Deny vs allow when a control is unavailable |

## 8. Dependencies

```mermaid
flowchart LR
    SD[[system-design]] --> SR[scalability-reliability]
    DS[[distributed-systems]] --> SR
    KAFKA[[kafka]] --> SR
    REDIS[[redis]] --> SR
    SLO[[slos-and-error-budgets]] --> SR
    OTEL[[opentelemetry]] --> SR
    SR --> DP[[design-patterns]]
    SR --> CAP([Capstone])
```

Builds on [[system-design]] (the decomposition to scale), [[distributed-systems]] (CAP/partial failure), and the mechanisms [[kafka]]/[[redis]]/[[service-mesh]]/[[kubernetes]]. Measured by [[slos-and-error-budgets]] + [[opentelemetry]]. The resilience patterns live in [[design-patterns]].

## 9. Design principles

- **Stateless + horizontal by default; partition data.**
- **Design for failure** — redundancy, timeouts, breakers, degradation; assume dependencies fail.
- **Budget latency, watch the tail** — p99, not mean.
- **Measure before optimizing** — traces/SLOs first.
- **SLOs prioritize** — spend the error budget deliberately.
- **Security paths fail closed.**

## 10. Real-world examples

- **Ingestion spike:** a log surge hits Cribl → [[kafka]]; extra partitions + consumer-group autoscale absorb it; producers see backpressure, no loss ([[data-pipelines]]).
- **Flaky vendor:** a down integration trips a circuit breaker; the alerts capability serves cached last-good and stays up ([[design-patterns]]).
- **Latency defense:** agent→SIEM path held under p99 800 ms via [[redis]] cache hits + parallel fan-out; a regression shows up on the [[opentelemetry]] SLO dashboard before users notice.

## 11. Best practices

- Define SLIs/SLOs + error budgets *before* scaling work ([[slos-and-error-budgets]]).
- Idempotent ops + retries with backoff/jitter + bounded timeouts everywhere.
- Cache with explicit invalidation; prevent stampedes; bound queue lag with alerts.
- Load-test and **chaos-test** to validate scalability + reliability claims.
- Plan capacity with N+1 (survive one AZ/replica loss); autoscale within the envelope.
- Instrument every hop with [[opentelemetry]]; alert on SLO burn rate.

## 12. Security considerations

- Scale mechanisms must not weaken security: caches ([[redis]]) must be tenant-scoped and never serve another tenant's data; queues ([[kafka]]) must preserve authz context.
- Security-critical paths **fail closed** ([[oauth2-and-oidc]], [[mcp-security]], [[rbac-abac-zerotrust]]).
- Degradation must not silently drop audit logging ([[siem-fundamentals]]) — losing the security signal is itself an incident.
- Retries + at-least-once delivery imply duplicates; idempotency prevents double-actioned remediations.

## 13. Performance considerations

- This *is* the performance chapter — budgets, caching, async, streaming, partitioning.
- Balance cost vs performance; autoscale on real signals, not clock schedules.
- Beware coordinated omission in load tests (measure under sustained arrival rate).
- Fan-out amplifies tail latency; cap fan-out, hedge cautiously, cache aggressively.

## 14. Common mistakes

- Hidden state in a "stateless" service (local cache, sticky sessions) that breaks horizontal scale.
- Retries without backoff/jitter/timeout → retry storms that amplify an outage.
- Optimizing the mean while p99 burns the SLO.
- No backpressure → a spike cascades into OOM/loss instead of graceful slowdown.
- Cache stampede on a hot-key expiry.
- Fail-open on a security path "to keep things up."
- Claiming reliability with no chaos/load test evidence.

## 15. Practical implementations

**Circuit breaker + graceful degradation (conceptual):**

```python
def call_vendor(adapter, req, breaker, cache):
    if breaker.is_open(adapter.name):            # fail fast; don't hammer a down vendor
        return cache.last_good(adapter.name) or degrade()   # graceful degradation
    try:
        resp = adapter.call(req, timeout=2.0)    # bounded timeout
        breaker.record_success(adapter.name)
        cache.put_last_good(adapter.name, resp)
        return resp
    except Exception:
        breaker.record_failure(adapter.name)     # opens after threshold; bulkhead the blast
        raise
```

**Kafka consumer autoscale + capacity (sketch):**

```yaml
# partitions >= peak_eps / per_consumer_eps  (e.g. 50000 / 5000 = 10)
topic: logs.raw
partitions: 12            # 10 + headroom
consumer_group:
  autoscale: { min: 4, max: 12, target_lag: 10000 }   # scale on lag, cap at partition count
```

**SLO + burn-rate alert (conceptual):**

```yaml
slo: { sli: "availability", target: 0.999, window: 30d }
alert:
  fast_burn: { budget_consumed_per_hour: ">2%", page: true }   # error-budget burn rate
```

## 16. Hands-on exercises

See `planning/.../exercises/m6-security-integration.md` (E12–E14). Micro-drills:

1. Compute partitions + consumer count for 50k eps peak with 20% growth headroom.
2. Write the agent→SIEM latency budget and identify the hop to optimize first.
3. Build a failure-mode table for one capability with fail-open/closed decisions.
4. Define an SLI/SLO + a fast-burn alert for the ingest path.

## 17. Revision notes

- Scalability: stateless + horizontal + partitioning + async ([[kafka]]) + caching ([[redis]]) + backpressure.
- Reliability: redundancy/failover, graceful degradation, breakers/bulkheads, idempotency+retries+timeouts, SLOs/error budgets.
- Performance: latency budgets, cache/batch/stream, watch p99, measure before optimizing.
- Capacity: derive from peak throughput + growth; N+1 for failover.
- Failure modes: enumerate + decide fail-open vs fail-closed (security = closed).
- Validate with load + chaos tests; observe with [[opentelemetry]].

## 18. Interview questions

1. Make one capability horizontally scalable *and* reliable — what does each require?
2. Latency budget for the agent→SIEM path — where do you spend and where do you save?
3. Design ingestion for a 10× log spike with no loss and no SLO breach.
4. Retry storms — how do backoff, jitter, timeouts, and breakers prevent them?
5. Which platform paths fail closed vs open, and why?
6. How do SLOs and error budgets change *what work you do next*?
7. Why optimize p99 over the mean in a fan-out system?
8. Capacity-plan the normalizer: given peak eps, how many partitions/consumers?

## 19. References

- Google SRE Book & Workbook (SLOs, error budgets) — <https://sre.google/books/>
- Apache Kafka documentation — <https://kafka.apache.org/documentation/>
- Redis documentation — <https://redis.io/docs/>
- OpenTelemetry — <https://opentelemetry.io/docs/>
- Envoy circuit breaking / outlier detection — <https://www.envoyproxy.io/docs/envoy/latest/intro/arch_overview/upstream/circuit_breaking>

## 20. Completion criteria

- [ ] Design one capability for 10× scale (stateless, partitioned, backpressured) and defend it.
- [ ] Produce a latency budget for the agent→SIEM path and name the first bottleneck.
- [ ] Set SLIs/SLOs + error budget + a burn-rate alert for one path.
- [ ] Build a failure-mode table with fail-open/closed decisions.
- [ ] Capacity-plan the ingest pipeline (partitions + consumers + N+1 headroom).
- [ ] Validate a reliability claim with a chaos or load test.
