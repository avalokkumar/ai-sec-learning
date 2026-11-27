# Feature 004 — Linux, Networking & Distributed Systems Fundamentals (Week 4)

> **Milestone:** M1 Foundations · **Week:** 4 · **Source:** `docs/learning_plan.md` L218–L246; depth from `docs/init.md` L285–L290, L700–L711.
> **Week level (source):** **Intermediate** (`learning_plan.md` L226–L228). Target: *understand how modern platforms communicate* (L245).

---

## Title & Objectives

**Title:** The ground the platform runs on — processes, the network stack, and the hard truths of distributed systems.

**Objectives:**

- Understand Linux process/thread model and the tools to inspect running systems.
- Trace communication through DNS → TCP → TLS → load balancer → reverse proxy → service.
- Internalize distributed-systems fundamentals (failure, consistency, time) that shape every later design.

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Inspect processes/threads/ports/sockets on a live Linux box |
| C2 | Explain the TCP 3-way handshake + TLS handshake sequence |
| C3 | Explain DNS resolution and its caching layers |
| C4 | Contrast load balancer vs reverse proxy vs API gateway |
| C5 | State the 8 fallacies of distributed computing + why each bites |
| C6 | Explain CAP + at-least-once/idempotency link back to feature-001/002 |

## Dependencies

- **Prereq:** feature-001 (request lifecycle), feature-003 (TLS/mTLS).
- **Feeds:** M2 (Kubernetes networking, gateways, service mesh), M3/M4 (pipelines, streaming), all architecture work (W24).

```mermaid
flowchart LR
    F001[Request lifecycle] --> F004[Linux/Net/DistSys]
    F003[TLS/mTLS] --> F004
    F004 --> K8s[M2 Kubernetes/Net]
    F004 --> PIPE[M4 Streaming/Pipelines]
    F004 --> ARCH[M6 W24 Architecture]
```

## Concepts covered (from `learning_plan.md` L232–L241)

Processes · Threads · Networking · DNS · TCP · TLS · Load balancing · Reverse proxies · Service communication · Distributed systems fundamentals.

---

## 1. Introduction

Everything above the wire — APIs, SIEM ingest, MCP servers, agents — runs as **processes** on **Linux** hosts, talks over a **layered network stack**, and is subject to the **laws of distributed systems**: partial failure, unbounded latency, and no global clock. Week 4 makes those substrates explicit so later designs are grounded, not hand-wavy.

## 2. Why this topic exists

The role explicitly requires Linux (Advanced) and Networking/Distributed Systems (`init.md` L285, L894, L900). Platform engineers debug at these layers: a "slow API" is often DNS, TCP retransmits, connection-pool exhaustion, or a partition — not application code. Distributed-systems literacy is what separates architecture from wishful thinking.

## 3. Historical background

- **Unix (1970s) → Linux (1991)** — process model, everything-is-a-file, signals.
- **TCP/IP (RFC 793/791, 1981)** — the internet's reliable transport + addressing.
- **DNS (RFC 1034/1035, 1987)** — hierarchical naming.
- **Fallacies of Distributed Computing (Deutsch/Gosling, 1990s).**
- **CAP theorem (Brewer 2000; Gilbert-Lynch proof 2002).**

## 4. Industry adoption

Linux is the near-universal server OS (containers are Linux processes with namespaces/cgroups — feature-005). Cloud LBs (AWS ALB/NLB), reverse proxies (NGINX, Envoy), and service meshes (Istio — `init.md` L720) are everyday platform components. Distributed-systems reasoning underlies Kafka (M4), Kubernetes (M2), and SIEM scale (M3).

## 5. Core concepts

### 5.1 Linux processes & threads

- **Process:** isolated address space, PID, file descriptors. **Thread:** unit of scheduling sharing the process address space.
- **Lifecycle:** fork/exec, states (running/sleeping/zombie), signals (SIGTERM/SIGKILL — graceful vs forced shutdown → matters for k8s pod termination).
- **Inspect:** `ps`, `top/htop`, `/proc`, `lsof`, `ss`, `strace`.
- **Resources:** cgroups (CPU/memory limits), namespaces (isolation) — the basis of containers.

### 5.2 The network stack (bottom-up)

| Layer | Example | Concern |
| ----- | ------- | ------- |
| Link | Ethernet | frames, MAC |
| Network (L3) | IP | addressing, routing |
| Transport (L4) | TCP/UDP | reliability(TCP)/speed(UDP), ports |
| (Security) | TLS | confidentiality/integrity/auth |
| Application (L7) | HTTP/gRPC | semantics |

### 5.3 DNS

Name → IP via recursive resolver → root → TLD → authoritative; cached at OS/resolver/TTL levels. Failure modes: stale cache, slow resolution (adds to latency budget), split-horizon DNS.

### 5.4 TCP & TLS handshakes

- **TCP:** SYN → SYN-ACK → ACK (then data). Congestion/flow control, retransmit on loss.
- **TLS 1.3:** ClientHello → ServerHello + cert + Finished → client Finished (1-RTT). Establishes encryption + authenticates server (and client for **mTLS**, feature-003).

### 5.5 Load balancing vs reverse proxy vs gateway

- **Load balancer:** distributes connections (L4) or requests (L7) across backends; health checks; algorithms (round-robin, least-conn, hashing).
- **Reverse proxy:** terminates client connections, forwards to backends; TLS termination, caching, header rewriting (NGINX/Envoy).
- **API gateway (M2):** reverse proxy + API concerns (authn, rate limit, versioning, transforms).

### 5.6 Service communication

Sync (HTTP/gRPC) vs async (queues/Kafka — M4). Connection pooling, timeouts, retries (feature-002), circuit breakers, backpressure.

### 5.7 Distributed systems fundamentals

- **8 Fallacies:** network is reliable; latency is zero; bandwidth is infinite; network is secure; topology doesn't change; one admin; transport cost zero; network is homogeneous — *all false*.
- **Partial failure & timeouts:** you often can't tell "slow" from "dead" → timeouts + retries + idempotency (ties to feature-001/002).
- **CAP:** under a partition, choose consistency or availability. **PACELC** extends it (latency vs consistency when no partition).
- **Consistency models:** strong vs eventual; why eventual is common at scale (SIEM/log stores).
- **Time:** no global clock; use logical clocks/ordering; beware wall-clock for correctness. *(Calibration reality: clocks drift — NTP skew is real; don't trust timestamps for ordering.)*
- **Delivery semantics:** at-most-once / at-least-once / exactly-once (usually "effectively once" via idempotency) — central to Kafka (M4).

## 6. Architecture — path of a request across the platform

```mermaid
flowchart LR
    C[Client/Agent] --> DNS[DNS resolve]
    DNS --> LB[L4/L7 Load Balancer]
    LB --> RP[Reverse Proxy / Gateway<br/>TLS term, rate limit]
    RP --> S1[Service A]
    RP --> S2[Service B]
    S1 --> Q[(Queue/Kafka)]
    S2 --> DB[(Datastore)]
    Q --> W[Async Worker]
```

## 7. Components

Linux host (systemd, cgroups) · resolver · TCP/TLS stack · LB (ALB/NLB) · reverse proxy (NGINX/Envoy) · service mesh sidecar (M2) · message broker (M4).

## 8. Workflows

- **Debug a slow endpoint:** `dig` (DNS) → `curl -w` timing → `ss` (connections) → server metrics (M3).
- **Graceful deploy:** SIGTERM → stop accepting → drain in-flight → exit (k8s preStop).
- **Failover:** LB health check fails → drop backend → reroute.

## 9. Design principles

- **Design for partial failure** (timeouts, retries, breakers, bulkheads).
- **Idempotency** makes retries safe (callback to feature-001/002).
- **Backpressure over unbounded queues.**
- **Least-trust networking** (mTLS, segmentation → Zero Trust, feature-003).

## 10. Best practices

- Set explicit timeouts everywhere (no infinite waits).
- Pool + reuse connections; bound pool size.
- Health checks (liveness/readiness) for every service.
- Prefer async/event-driven for high-fan-out ingestion (SIEM).

## 11. Security considerations

- mTLS between services; network segmentation; no plaintext internal traffic.
- DNS spoofing/rebinding awareness; validate certs.
- Least-privilege OS users; drop capabilities in containers.
- SSRF risk when services fetch URLs (validate egress).

## 12. Performance considerations

- Connection reuse & TLS session resumption cut handshake cost.
- Keep p99, not just average, in mind (tail latency dominates fan-out).
- Locality: minimize cross-AZ/region hops; batch where possible.

## 13. Real-world examples

- **Kubernetes networking:** kube-proxy/CNI, Services as virtual LBs, DNS via CoreDNS (feature-005).
- **Envoy** as sidecar doing mTLS + retries + circuit breaking (Istio).
- **Kafka** partitions = ordered logs, replication for fault tolerance (M4).

## 14. Practical implementations (inspect a live system)

```bash
# processes & threads
ps -eLf | head            # threads (LWP) per process
top -H                    # per-thread CPU

# sockets / listening ports (replaces netstat)
ss -tulpn                 # TCP/UDP listeners with PIDs

# DNS + timing
dig +short api.example.com
curl -o /dev/null -s -w 'dns:%{time_namelookup} conn:%{time_connect} tls:%{time_appconnect} ttfb:%{time_starttransfer} total:%{time_total}\n' https://api.example.com/v1/incidents

# who holds this file/socket
lsof -i :443
```

**Graceful shutdown (Python) — respect SIGTERM:**

```python
import signal, sys
shutting_down = False
def handle(sig, frame):
    global shutting_down
    shutting_down = True     # stop taking new work, drain, then exit
signal.signal(signal.SIGTERM, handle)
```

## 15. Interview questions

1. Difference between a process and a thread; when threads vs processes?
2. Walk the TCP + TLS 1.3 handshakes.
3. LB vs reverse proxy vs API gateway — responsibilities.
4. List the fallacies of distributed computing; pick one and give a bug it caused.
5. Explain CAP; where does an eventually-consistent log store sit?
6. Why can't you tell "slow" from "dead", and how do you cope?
7. Why is exactly-once usually "effectively once"?

## 16. Quiz questions (answers in `quizzes/m1-foundations-answers.md`)

- **MCQ (Foundation):** Which is connection-oriented & reliable? (a)UDP (b)TCP (c)ICMP (d)ARP
- **MCQ (Intermediate):** Under a network partition, CAP forces a choice between… (a)C and A (b)latency and cost (c)TCP and UDP (d)none
- **Conceptual (Intermediate):** Why do timeouts + idempotency go together?
- **Scenario (Advanced):** A service intermittently returns duplicate side effects after deploys. Trace likely distributed causes + fixes.

## 17. Coding/lab exercises (see `exercises/m1-foundations.md` E13–E16)

1. Use `curl -w` to break down latency for a real API; identify the biggest component.
2. Run two backends behind a local NGINX/Envoy reverse proxy with health checks; kill one and observe failover.
3. Add explicit timeouts + retry+breaker to the feature-002 client.
4. Simulate a partition (block a port) and observe/log client behavior; make it degrade gracefully.

## 18. Milestone exercises (M1 project)

- Put the M1 API behind a reverse proxy with TLS termination + health checks.
- Document the request path (DNS→LB→proxy→service) for the M1 project as a diagram.

## 19. References (official)

- **The Linux `man-pages` project** — <https://man7.org/linux/man-pages/>
- **RFC 9293** TCP (updated) — <https://www.rfc-editor.org/rfc/rfc9293>
- **RFC 1034 / 1035** DNS — <https://www.rfc-editor.org/rfc/rfc1035>
- **RFC 8446** TLS 1.3 — <https://www.rfc-editor.org/rfc/rfc8446>
- **RFC 5280** X.509 (certs) — <https://www.rfc-editor.org/rfc/rfc5280>
- **Fallacies of Distributed Computing** (Rotem-Gal-Oz) — <https://www.rgoarchitects.com/Files/fallacies.pdf>
- **Gilbert & Lynch — CAP proof** — <https://groups.csail.mit.edu/tds/papers/Gilbert/Brewer2.pdf>

## 20. Revision notes (also `revisions/m1.md`)

- Process vs thread; inspect with ps/top/ss/lsof/strace; SIGTERM=graceful.
- Stack: IP(L3) → TCP/UDP(L4) → TLS → HTTP(L7).
- TCP 3-way + TLS 1.3 1-RTT; DNS caches add/hide latency.
- LB(distribute) < reverse proxy(terminate/forward) < gateway(API concerns).
- 8 fallacies; partial failure ⇒ timeouts+retries+idempotency; CAP under partition.
- No global clock; delivery = at-least-once + idempotency ≈ effectively-once.

---

## Recommended target level

**Intermediate** this week (`learning_plan.md` L226; Linux tools Advanced per `init.md` L285 but distributed-systems depth is revisited at Advanced in W24). Prioritize the debugging tools + distributed-systems mental models — they pay off every later milestone.

## Completion criteria (Week 4)

- [ ] C1–C6 met.
- [ ] Exercises E13–E16 pass.
- [ ] Week-4 quiz ≥ 80%.
- [ ] M1 API deployed behind a reverse proxy with documented request path.
- [ ] **M1 milestone gate:** complete the M1 project + assessment (`assessments/m1-foundations.md`).
