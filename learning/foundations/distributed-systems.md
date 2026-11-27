# Distributed Systems Fundamentals

> **Domain:** foundations
> **Target level:** Intermediate (`learning_plan.md` L226; revisited Advanced in W24)
> **Source specs:** feature-004 (Week 4) — `planning/ai-native-security-platform-engineer/features/feature-004-linux-networking-distsys.md`
> **Prerequisites:** [[networking-tcp-tls-dns]], [[request-lifecycle]]
> **Feeds into:** [[kafka]], [[data-pipelines]], [[kubernetes]], [[system-design]], [[scalability-reliability]]

---

## 1. Introduction

A distributed system is any set of processes that cooperate over a network — which is every platform in this role. Three hard truths shape all of them: **partial failure** (parts fail independently), **unbounded latency** (you can't tell "slow" from "dead"), and **no global clock** (time is local and drifts). This note covers the fallacies engineers fall for, the failure/consistency/time realities, and the delivery semantics that make retries safe. These mental models separate architecture from wishful thinking.

## 2. Learning objectives

- State the 8 fallacies of distributed computing and why each bites.
- Explain partial failure and why timeouts + retries + idempotency go together.
- Explain **CAP** (and **PACELC**) and where an eventually-consistent store sits.
- Contrast strong vs eventual consistency and justify eventual at scale.
- Explain why there is no global clock and its consequences for ordering.
- Distinguish at-most-once / at-least-once / exactly-once ("effectively once").

## 3. Why this topic exists

Every later system — Kafka ([[kafka]]), Kubernetes ([[kubernetes]]), SIEM ingestion at scale ([[siem-fundamentals]]) — is distributed and therefore subject to these laws. Designs that assume the network is reliable or that clocks agree fail in production in ways that are maddening to debug. Distributed-systems literacy is what lets you reason about failure before it happens and build systems that degrade gracefully.

## 4. Industry adoption

These are not vendor features but the physics every platform obeys. Kafka's replication and ordered partitions, Kubernetes' reconciliation loops, and SIEM log stores' eventual consistency are all direct responses to CAP, partial failure, and delivery semantics. The fallacies (Deutsch/Gosling) and CAP (Brewer; proven by Gilbert & Lynch) are canonical references cited across the industry.

## 5. Architecture overview

A request crosses many independently-failing hops; async paths decouple producers from consumers.

```mermaid
flowchart LR
    C[Client/Agent] --> LB[Load Balancer]
    LB --> RP[Reverse Proxy / Gateway]
    RP --> S1[Service A]
    RP --> S2[Service B]
    S1 --> Q[(Queue / Kafka)]
    S2 --> DB[(Datastore)]
    Q --> W[Async Worker]
```

Prose: any arrow can be slow, drop, duplicate, or reorder. The queue decouples producer from consumer so a slow worker applies backpressure instead of failing the request path. Every edge needs a timeout; every consumer needs idempotency.

## 6. Core concepts

### 6.1 The 8 fallacies of distributed computing

All false, all assumed anyway:

1. The network is reliable.
2. Latency is zero.
3. Bandwidth is infinite.
4. The network is secure.
5. Topology doesn't change.
6. There is one administrator.
7. Transport cost is zero.
8. The network is homogeneous.

Each corresponds to a class of production bug — e.g. #1 → dropped writes without retries; #2 → chatty calls that are fine locally and disastrous cross-region.

### 6.2 Partial failure & timeouts

You often **cannot tell "slow" from "dead"** — a non-response could be a lost packet, a GC pause, or a crashed host. The response is: **timeouts** (bound the wait) + **retries** (recover from transient failure) + **idempotency** (make retries safe). This is the direct link back to [[http-and-rest]] and [[api-engineering]].

### 6.3 CAP and PACELC

```mermaid
flowchart TD
    P{Network partition?}
    P -- yes --> CH[Choose: Consistency OR Availability]
    P -- no --> EL[PACELC: Latency vs Consistency tradeoff]
```

- **CAP:** under a partition you must choose **Consistency** or **Availability** — you cannot have both.
- **PACELC** extends it: *even when* there is no partition (Else), you trade **Latency** against **Consistency**.

### 6.4 Consistency models

- **Strong:** every read sees the latest write (costly, needs coordination).
- **Eventual:** replicas converge over time; reads may be stale briefly.
- At scale — SIEM/log stores, large caches — **eventual** is common because availability and latency matter more than instant global agreement.

### 6.5 Time

There is **no global clock**. Wall-clock timestamps across hosts disagree; **NTP skew is real** and clocks drift, so never trust timestamps for correctness/ordering. Use **logical clocks / ordering** where order matters (e.g. Kafka offsets within a partition).

### 6.6 Delivery semantics

| Semantic | Guarantee | Reality |
| -------- | --------- | ------- |
| At-most-once | never redelivered, may be lost | fire-and-forget |
| At-least-once | never lost, may duplicate | the common default |
| Exactly-once | delivered once, no loss/dupe | expensive; usually **"effectively once"** via idempotency |

Central to Kafka ([[kafka]]): producers/consumers get at-least-once, and idempotent consumers make it effectively once.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Partial failure | Some components fail while others run |
| Partition | Network split isolating nodes from each other |
| CAP | Consistency/Availability/Partition-tolerance tradeoff |
| PACELC | CAP + latency-vs-consistency when no partition |
| Eventual consistency | Replicas converge over time |
| Logical clock | Ordering mechanism independent of wall time |
| Idempotency | Repeating an operation has the same effect as once |
| Backpressure | Signaling upstream to slow down |
| Circuit breaker | Stop calling a failing dependency to let it recover |

## 8. Dependencies

```mermaid
flowchart LR
    NET[[networking-tcp-tls-dns]] --> DS[distributed-systems]
    RL[[request-lifecycle]] --> DS
    DS --> KAFKA[[kafka]]
    DS --> K8S[[kubernetes]]
    DS --> SIEM[[siem-fundamentals]]
    DS --> ARCH[[system-design]]
    IDEM[idempotency] --> DS
```

Builds on networking and the request lifecycle. Depended on by streaming, orchestration, SIEM scale, and all architecture work.

## 9. Design principles

- **Design for partial failure:** timeouts, retries, circuit breakers, bulkheads.
- **Idempotency** makes retries safe (callback to [[http-and-rest]]/[[api-engineering]]).
- **Backpressure over unbounded queues** — bound resource use.
- **Least-trust networking** (mTLS, segmentation → Zero Trust, [[mtls]]/[[rbac-abac-zerotrust]]).
- Don't rely on wall-clock time for ordering or correctness.

## 10. Real-world examples

- **Kafka:** partitions are ordered logs; replication gives fault tolerance; consumers dedupe for effectively-once ([[kafka]]).
- **Kubernetes:** controllers reconcile desired vs actual state, tolerating partial failure ([[kubernetes]]).
- **SIEM ingestion:** eventually-consistent log stores prioritize availability and throughput over instant consistency ([[siem-fundamentals]]).

## 11. Best practices

- Explicit timeouts everywhere — no infinite waits.
- Retries with backoff + jitter, only for safe (idempotent) operations.
- Circuit breakers to stop hammering a failing dependency.
- Prefer async/event-driven for high-fan-out ingestion ([[data-pipelines]]).
- Track p99 latency; the tail dominates fan-out.

## 12. Security considerations

- Least-trust between services: mTLS, segmentation ([[mtls]], [[rbac-abac-zerotrust]]).
- Retries can amplify a request storm into a self-DoS — cap and back off.
- Replay safety: idempotency keys also blunt replayed/duplicated malicious requests.
- Don't leak internal topology in errors (feeds attacker mapping — [[owasp-and-api-security]]).

## 13. Performance considerations

- Coordination (strong consistency) costs latency; eventual consistency buys throughput.
- Tail latency (p99/p99.9), not average, governs user-visible performance under fan-out.
- Locality (same AZ/region, batching) reduces cross-hop cost.
- Backpressure prevents unbounded queue growth and memory blowups.

## 14. Common mistakes

- Assuming the network is reliable (fallacy #1) — no retries/timeouts.
- Retrying non-idempotent operations → duplicate side effects.
- Trusting wall-clock timestamps for event ordering.
- Believing "exactly-once" is free — it's effectively-once via idempotency.
- Unbounded retries with no backoff → retry storm.
- Optimizing average latency while p99 quietly wrecks fan-out.

## 15. Practical implementations

**Timeout + bounded retry with backoff, only for idempotent calls (Python):**

```python
import time, random, httpx

def get_with_retry(url, attempts=3, timeout=2.0):
    for i in range(attempts):
        try:
            r = httpx.get(url, timeout=timeout)   # bound the wait
            if r.status_code < 500:               # 4xx: don't retry
                return r
        except httpx.TimeoutException:
            pass
        time.sleep((2 ** i) + random.random())    # backoff + jitter
    raise RuntimeError("upstream unavailable")
```

**Idempotent consumer (effectively-once) sketch:**

```python
seen = set()  # in prod: durable store keyed by message id
def handle(msg):
    if msg.id in seen:      # at-least-once delivery may redeliver
        return              # dedupe → effectively once
    apply(msg)
    seen.add(msg.id)
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m1-foundations.md` (E13–E16).

- Add explicit timeouts + retry + circuit breaker to the [[api-engineering]] client.
- Simulate a partition (block a port); log client behavior and make it degrade gracefully.
- Make a consumer idempotent and prove duplicate deliveries produce one effect.
- **Micro-drill:** recite the 8 fallacies from memory and pair each with a bug.

## 17. Revision notes

- 8 fallacies — all false; each maps to a real bug class.
- Can't tell slow from dead ⇒ timeouts + retries + idempotency.
- CAP: under partition choose C or A; PACELC adds latency-vs-consistency otherwise.
- Strong vs eventual; eventual common at scale (SIEM/logs).
- No global clock; use logical ordering; NTP skew is real.
- Delivery: at-least-once + idempotency ≈ effectively-once.

## 18. Interview questions

1. List the fallacies of distributed computing; give a bug caused by one.
2. Why can't you tell "slow" from "dead," and how do you cope?
3. Explain CAP; where does an eventually-consistent log store sit?
4. Why do timeouts and idempotency go together?
5. Why is exactly-once usually "effectively once"?
6. Why shouldn't you trust wall-clock timestamps for ordering?
7. A service returns duplicate side effects after deploys — trace likely distributed causes and fixes.

## 19. References

- **Fallacies of Distributed Computing** (Rotem-Gal-Oz) — <https://www.rgoarchitects.com/Files/fallacies.pdf>
- **Gilbert & Lynch — proof of the CAP theorem** — <https://groups.csail.mit.edu/tds/papers/Gilbert/Brewer2.pdf>
- **RFC 9293** TCP (transport reality) — <https://www.rfc-editor.org/rfc/rfc9293>

## 20. Completion criteria

- [ ] State the 8 fallacies and a bug each causes.
- [ ] Explain the timeouts + retries + idempotency triad from first principles.
- [ ] Explain CAP and PACELC and classify a given store.
- [ ] Contrast strong vs eventual consistency with a scale justification.
- [ ] Explain why exactly-once is effectively-once and implement an idempotent consumer.
