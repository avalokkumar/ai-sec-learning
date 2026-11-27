# Networking — TCP, TLS & DNS

> **Domain:** foundations
> **Target level:** Intermediate (`learning_plan.md` L226)
> **Source specs:** feature-004 (Week 4) — `planning/ai-native-security-platform-engineer/features/feature-004-linux-networking-distsys.md`
> **Prerequisites:** [[request-lifecycle]], [[linux-and-processes]]
> **Feeds into:** [[distributed-systems]], [[mtls]], [[kubernetes]], [[api-gateways]], [[service-mesh]]

---

## 1. Introduction

Every service call travels a **layered network stack**: IP addresses and routes packets (L3), TCP or UDP provides transport (L4), TLS adds security, and HTTP carries application semantics (L7). Before any of that, **DNS** turns a name into an IP. Between client and origin sit **load balancers**, **reverse proxies**, and **API gateways** — three distinct roles often confused. This note makes the stack, the two key handshakes (TCP and TLS), and the intermediary roles explicit.

## 2. Learning objectives

- Place a protocol in the correct stack layer (IP/TCP-UDP/TLS/HTTP).
- Explain the TCP 3-way handshake and the TLS 1.3 handshake sequence.
- Explain DNS resolution and its caching layers and failure modes.
- Contrast **load balancer vs reverse proxy vs API gateway** by responsibility.
- Attribute connection latency to DNS/TCP/TLS stages.

## 3. Why this topic exists

Platform engineers debug at the network layer constantly: a slow endpoint is often DNS latency, TCP retransmits, connection-pool exhaustion, or a proxy misroute — not application code. Knowing the stack and the handshakes lets you read a `curl -w` breakdown or a trace and point at the real culprit. Distinguishing LB/proxy/gateway is essential once you design the platform ([[api-gateways]], [[service-mesh]]).

## 4. Industry adoption

Cloud load balancers (AWS ALB/NLB), reverse proxies (NGINX, Envoy), and service meshes (Istio) are everyday platform components. Kubernetes Services are virtual load balancers; CoreDNS provides in-cluster name resolution ([[kubernetes]]). TLS 1.3 is the current transport-security baseline; mutual TLS secures service-to-service traffic ([[mtls]]).

## 5. Architecture overview

```mermaid
flowchart LR
    C[Client / Agent] --> DNS[DNS resolve]
    DNS --> LB[L4/L7 Load Balancer<br/>distribute + health check]
    LB --> RP[Reverse Proxy / Gateway<br/>TLS term · rate limit · rewrite]
    RP --> S1[Service A]
    RP --> S2[Service B]
    S1 --> DB[(Datastore)]
```

The stack, bottom-up:

| Layer | Example | Concern |
| ----- | ------- | ------- |
| Link | Ethernet | frames, MAC |
| Network (L3) | IP | addressing, routing |
| Transport (L4) | TCP / UDP | reliability (TCP) / speed (UDP), ports |
| (Security) | TLS | confidentiality / integrity / auth |
| Application (L7) | HTTP / gRPC | semantics |

Ports: 80 (HTTP), 443 (HTTPS).

## 6. Core concepts

### 6.1 DNS

Name → IP via a recursive resolver → root → TLD → authoritative server; cached at OS, resolver, and TTL levels. **Failure modes:** stale cache after a change, slow resolution adding to the latency budget, split-horizon DNS returning different answers inside vs outside a network.

### 6.2 TCP & TLS handshakes

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    Note over C,S: TCP 3-way handshake
    C->>S: SYN
    S->>C: SYN-ACK
    C->>S: ACK
    Note over C,S: TLS 1.3 (1-RTT)
    C->>S: ClientHello (key share)
    S->>C: ServerHello + certificate + Finished
    C->>S: Finished
    Note over C,S: encrypted application data (HTTP)
```

- **TCP:** SYN → SYN-ACK → ACK, then data. Reliable, ordered byte stream with congestion/flow control and retransmit on loss.
- **TLS 1.3:** one round trip — ClientHello → ServerHello + cert + Finished → client Finished. Establishes encryption and **authenticates the server** (and the client too, for **mTLS** — see [[mtls]]).

### 6.3 UDP

Connectionless, no delivery guarantee, lower latency — used where speed beats reliability (DNS queries, some streaming). HTTP/3 runs over QUIC on UDP.

### 6.4 Load balancer vs reverse proxy vs API gateway

| Role | Layer | Responsibilities |
| ---- | ----- | ---------------- |
| **Load balancer** | L4 (connections) or L7 (requests) | distribute across backends; health checks; algorithms (round-robin, least-conn, hashing) |
| **Reverse proxy** | L7 | terminate client connections, forward to backends; TLS termination, caching, header rewriting (NGINX/Envoy) |
| **API gateway** | L7 | reverse proxy **+** API concerns: authn, rate limit, versioning, transforms ([[api-gateways]]) |

Read it as a ladder: LB (distribute) < reverse proxy (terminate/forward) < gateway (API concerns).

### 6.5 Service communication

Synchronous (HTTP/gRPC) vs asynchronous (queues/Kafka — [[kafka]]). Cross-cutting: connection pooling, timeouts, retries, circuit breakers, backpressure — all detailed in [[distributed-systems]].

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Recursive resolver | Server that resolves a name on the client's behalf |
| TTL | How long a DNS answer may be cached |
| 3-way handshake | SYN / SYN-ACK / ACK to open a TCP connection |
| RTT | Round-trip time |
| TLS termination | Decrypting TLS at a proxy before forwarding |
| mTLS | Mutual TLS — both sides present certs |
| Health check | Probe deciding if a backend receives traffic |
| Split-horizon DNS | Different answers by network origin |

## 8. Dependencies

```mermaid
flowchart LR
    LX[[linux-and-processes]] --> NET[networking-tcp-tls-dns]
    NET --> TLSN[[mtls]]
    NET --> DS[[distributed-systems]]
    NET --> K8S[[kubernetes]]
    NET --> GW[[api-gateways]]
    NET --> MESH[[service-mesh]]
    NET --> RL[[request-lifecycle]]
```

Builds on the host/OS. Depended on by TLS/mTLS, distributed-systems reasoning, and every platform networking component.

## 9. Design principles

- Reuse connections and enable **TLS session resumption** to cut handshake cost.
- Set explicit timeouts and health checks on every backend.
- Choose LB algorithm to match the workload (least-conn for long requests).
- Minimize cross-AZ/region hops — locality lowers latency and cost.
- Terminate TLS at a controlled boundary; encrypt internal hops too ([[mtls]]).

## 10. Real-world examples

- **Kubernetes networking:** kube-proxy/CNI, Services as virtual LBs, DNS via CoreDNS ([[kubernetes]]).
- **Envoy sidecar:** mTLS + retries + circuit breaking in a service mesh ([[service-mesh]]).
- **CDN + ALB:** L7 load balancer with health checks fronting origins.

## 11. Best practices

- Pool and bound connections; watch for pool exhaustion.
- Prefer TLS 1.3; enable resumption; rotate certs ([[mtls]]).
- Health checks (liveness/readiness) for every backend.
- Measure `time_namelookup`/`time_connect`/`time_appconnect` to isolate stage cost.
- Cache DNS respectfully; don't hammer resolvers.

## 12. Security considerations

- **mTLS** between services; segment networks; no plaintext internal traffic ([[mtls]]).
- Validate certificates (chain, expiry, hostname) — see X.509 (RFC 5280).
- DNS spoofing/rebinding awareness; don't trust names blindly.
- **SSRF** risk when a service fetches URLs — validate egress destinations ([[owasp-and-api-security]]).
- Terminating TLS at a proxy means the proxy sees plaintext — protect that hop.

## 13. Performance considerations

- Connection reuse + TLS resumption remove per-request handshake tax.
- Watch **p99, not average** — tail latency dominates under fan-out ([[distributed-systems]]).
- DNS caches both help (fewer lookups) and hide (stale) — tune TTLs.
- L4 LB is cheaper than L7; L7 buys routing/observability at a CPU cost.

## 14. Common mistakes

- Blaming the app when DNS or TLS handshake is the real latency.
- New TCP+TLS per request (no keep-alive/resumption).
- Confusing reverse proxy with load balancer with gateway.
- Trusting a name without cert validation (MITM risk).
- Unbounded connection pools exhausting FDs ([[linux-and-processes]]).

## 15. Practical implementations

**Resolve, then time the connection stages:**

```bash
dig +short api.example.com          # DNS answer
curl -o /dev/null -s -w \
'dns:%{time_namelookup} conn:%{time_connect} tls:%{time_appconnect} ttfb:%{time_starttransfer} total:%{time_total}\n' \
  https://api.example.com/v1/incidents
```

**Minimal reverse proxy with health-checked backends (NGINX):**

```nginx
upstream app {
    server 10.0.0.11:8080 max_fails=3 fail_timeout=10s;
    server 10.0.0.12:8080 max_fails=3 fail_timeout=10s;
}
server {
    listen 443 ssl;
    location / {
        proxy_pass http://app;                 # forward to backends
        proxy_next_upstream error timeout;     # failover on failure
    }
}
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m1-foundations.md` (E13–E16).

- Use `curl -w` to break down latency for a real API; name the biggest stage.
- Run two backends behind a local NGINX/Envoy reverse proxy with health checks; kill one and observe failover.
- **Micro-drill:** from memory, draw the stack layers and the TCP+TLS handshake.

## 17. Revision notes

- Stack: IP (L3) → TCP/UDP (L4) → TLS → HTTP (L7); ports 80/443.
- TCP 3-way (SYN/SYN-ACK/ACK); TLS 1.3 is 1-RTT and authenticates the server.
- DNS caches add and hide latency; watch stale/split-horizon.
- LB (distribute) < reverse proxy (terminate/forward) < gateway (API concerns).
- Reuse connections + TLS resumption; think p99.

## 18. Interview questions

1. Walk the TCP 3-way and TLS 1.3 handshakes.
2. Explain DNS resolution and its caching layers.
3. Load balancer vs reverse proxy vs API gateway — responsibilities of each.
4. Where does TLS sit in the stack, and what does it guarantee?
5. A dependency call is intermittently slow — how do you isolate DNS vs TCP vs TLS vs server?
6. What is mTLS and why use it inside a cluster?
7. When would you pick UDP over TCP?

## 19. References

- **RFC 9293** Transmission Control Protocol — <https://www.rfc-editor.org/rfc/rfc9293>
- **RFC 1034 / 1035** Domain Names — <https://www.rfc-editor.org/rfc/rfc1035>
- **RFC 8446** TLS 1.3 — <https://www.rfc-editor.org/rfc/rfc8446>
- **RFC 5280** X.509 Public Key Infrastructure Certificates — <https://www.rfc-editor.org/rfc/rfc5280>

## 20. Completion criteria

- [ ] Place any protocol in the correct stack layer.
- [ ] Explain the TCP and TLS 1.3 handshakes without notes.
- [ ] Explain DNS resolution + caching + a failure mode.
- [ ] Contrast LB / reverse proxy / API gateway.
- [ ] Use `curl -w`/`dig` to isolate a connection-stage latency problem.
