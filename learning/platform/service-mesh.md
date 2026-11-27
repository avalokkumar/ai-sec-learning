# Service Mesh — Sidecars, Data/Control Plane, mTLS

> **Domain:** platform
> **Target level:** Advanced (source: feature-006, `learning_plan.md` L286–L288; conceptual — mTLS/retries/telemetry mental model, not mesh administration)
> **Source specs:** feature-006 (Week 6) — planning/ai-native-security-platform-engineer/features/feature-006-platform-engineering.md (split out for teaching depth)
> **Prerequisites:** [[kubernetes]], [[distributed-systems]], [[security]], [[platform-engineering]]
> **Feeds into:** [[api-gateways]], [[observability]], [[unified-platform-design]]

---

## 1. Introduction

A **service mesh** is a dedicated infrastructure layer that manages **service-to-service (east-west)** communication. It moves cross-cutting concerns — **mTLS**, retries, timeouts, circuit breaking, traffic shifting, and **telemetry** — out of application code and into a fleet of **sidecar proxies** (the data plane) coordinated by a **control plane**. Apps talk plaintext to their local proxy; the mesh secures and observes everything transparently.

## 2. Learning objectives

- Explain **data plane (Envoy sidecars) vs control plane (Istio/Linkerd)**.
- Describe what the mesh provides without app changes: mTLS, retries/timeouts, circuit breaking, traffic shifting, telemetry.
- Distinguish **east-west (mesh)** from **north-south ([[api-gateways]])** concerns.
- Configure strict mTLS and a canary traffic split.
- Reason about sidecar overhead and when ambient/sidecar-less mesh helps.

## 3. Why this topic exists

In a microservices system every service needs mTLS, retries, timeouts, and telemetry ([[distributed-systems]] resilience). Implementing these as per-language libraries causes drift, redeploys to change policy, and inconsistent security. The mesh **absorbs these concerns into infrastructure**, language-agnostically and centrally controlled — the canonical example of "push cross-cutting concerns down" from [[platform-engineering]].

## 4. Industry adoption

**Istio** (Google/IBM/Lyft, 2017, Envoy-based) and **Linkerd** (CNCF, 2016) are the dominant OSS meshes; **Consul Connect** and **Cilium/eBPF** meshes also feature. **Envoy** (2016) is the de-facto data-plane proxy, also used inside gateways ([[api-gateways]]). Recent trend: **ambient mesh** (Istio) and eBPF approaches that reduce or eliminate per-Pod sidecars.

## 5. Architecture overview

Two apps each get a sidecar proxy in their Pod. Proxies handle mTLS, retries, and telemetry between them; the control plane pushes config and certs to all proxies.

```mermaid
flowchart LR
    subgraph PodA[Pod A]
      AppA[App] --- SidecarA[Envoy sidecar]
    end
    subgraph PodB[Pod B]
      AppB[App] --- SidecarB[Envoy sidecar]
    end
    SidecarA -- mTLS + retries + telemetry --> SidecarB
    Control[Control plane<br/>Istiod / Linkerd] -. xDS config + certs .-> SidecarA
    Control -. xDS config + certs .-> SidecarB
    SidecarA -. metrics/traces .-> Obs[(Observability)]
    SidecarB -. metrics/traces .-> Obs
```

- **Data plane:** the sidecar proxies (Envoy for Istio; a purpose-built Rust proxy for Linkerd) that carry and control every request.
- **Control plane:** issues certificates (its own CA), distributes routing/policy via the **xDS** APIs, and aggregates telemetry.

## 6. Core concepts

### 6.1 Data plane vs control plane

| Plane | Role |
| ----- | ---- |
| **Data plane** | Per-Pod sidecar proxies; intercept and enforce on the request path |
| **Control plane** | Central brain; issues certs (CA), pushes config (xDS), collects telemetry |

The proxy is injected into the Pod (mutating admission webhook adds the sidecar container); the app is unaware of it.

### 6.2 What the mesh provides

- **mTLS:** mutual TLS between every service, identities from the mesh CA (SPIFFE-style). Zero Trust east-west ([[security]]).
- **Resilience:** retries, timeouts, circuit breaking, outlier detection ([[distributed-systems]]).
- **Traffic management:** weighted routing (canary), header/subset routing, mirroring, fault injection.
- **Telemetry:** golden signals (latency, traffic, errors, saturation) + distributed traces, emitted uniformly ([[observability]]).

### 6.3 mTLS modes

- **PERMISSIVE** — accept both plaintext and mTLS (migration).
- **STRICT** — require mTLS for all service-to-service traffic.
Enforced via `PeerAuthentication`; authorization via `AuthorizationPolicy` (who may call whom).

### 6.4 Traffic shifting

`VirtualService` + `DestinationRule` split traffic across subsets by weight (canary/blue-green) or by request attributes (headers) — the mesh's answer to safe rollouts, complementing gateway-level versioning in [[api-gateways]].

### 6.5 East-west vs north-south

- **Mesh = east-west:** internal service-to-service.
- **Gateway = north-south:** external client → cluster edge ([[api-gateways]]).
They are complementary; a mesh **ingress gateway** can bridge the two, but don't duplicate the same policy in both.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Sidecar | Proxy container injected into each Pod; the data-plane unit |
| Data plane | The collection of sidecar proxies on the request path |
| Control plane | Central component distributing config + certs (Istiod, Linkerd) |
| Envoy | The de-facto L7 proxy used as Istio's data plane |
| xDS | Envoy's dynamic config APIs (LDS/RDS/CDS/EDS) the control plane serves |
| mTLS | Mutual TLS; both peers present certs, identity-based |
| PeerAuthentication | Istio resource setting mTLS mode (PERMISSIVE/STRICT) |
| AuthorizationPolicy | Istio resource controlling which services may call which |
| VirtualService / DestinationRule | Istio routing + subset/policy definitions |
| Circuit breaking / outlier detection | Eject failing upstreams to protect the caller |
| Ambient mesh | Sidecar-less Istio mode using node/waypoint proxies |

## 8. Dependencies

**Builds on:** [[kubernetes]] (sidecar injection, Pods, Services), [[distributed-systems]] (retries/timeouts/circuit-breaking semantics), [[security]] (mTLS, identity), [[platform-engineering]] (mesh as a platform capability).
**Depended on by:** [[observability]] (mesh emits uniform telemetry), [[api-gateways]] (ingress gateway bridges edge to mesh), [[unified-platform-design]] (mesh is the cross-cutting east-west security layer).

```mermaid
flowchart LR
    K8S[[kubernetes]] --> SM[service-mesh]
    DS[[distributed-systems]] --> SM
    SEC[[security]] --> SM
    SM --> OBS[[observability]]
    SM --> GW[[api-gateways]]
    SM --> UPD[[unified-platform-design]]
```

## 9. Design principles

- **Transparent to the app** — no code changes; the proxy does the work.
- **Identity-based security** — mTLS everywhere, authorization by service identity.
- **Central policy, distributed enforcement** — control plane decides, sidecars enforce.
- **East-west stays in the mesh; edge stays in the gateway** — no duplication.
- **Measure the overhead** before assuming the mesh is free.

## 10. Real-world examples

- **Istio strict mTLS** across hundreds of services with zero app changes.
- **Linkerd** — lightweight, security-focused mesh with automatic mTLS and minimal config.
- **Canary rollout** — shift 10% of traffic to `v2`, watch mesh telemetry, ramp or roll back.
- **Envoy** reused inside API gateways, so mesh + gateway share a proxy lineage.

## 11. Best practices

- Start **PERMISSIVE**, migrate to **STRICT** once all workloads are meshed.
- Pair mesh mTLS with K8s **NetworkPolicies** for defense in depth ([[kubernetes]], [[security]]).
- Use `AuthorizationPolicy` to encode least-privilege service-to-service access.
- Roll out via weighted `VirtualService`; gate on mesh golden-signal telemetry.
- Keep the control plane locked down and audited — it's a cluster-wide trust root.

## 12. Security considerations

- Mesh mTLS + `AuthorizationPolicy` = **Zero Trust east-west**; combine with NetworkPolicies.
- The **control plane is the CA** — compromise means forged identities cluster-wide; least privilege + audit to [[siem-fundamentals]].
- STRICT mTLS prevents plaintext sniffing and lateral movement.
- Sidecar bypass (talking directly to a Pod IP) can evade policy — enforce with NetworkPolicies.
- Certificate rotation must be automatic and short-lived.

## 13. Performance considerations

- **Sidecar overhead:** extra CPU/memory per Pod and added per-hop latency (proxy in and out).
- **Ambient / eBPF mesh** reduces the per-Pod footprint by moving work to node-level proxies.
- Retries can **amplify load** during incidents — bound them and use circuit breaking.
- More hops = more tail latency; budget it ([[distributed-systems]]).

## 14. Common mistakes

- Duplicating retries/mTLS in both the app library and the mesh.
- Leaving mesh in PERMISSIVE forever (never actually enforcing mTLS).
- Ignoring sidecar resource cost until nodes OOM.
- Unbounded retries causing retry storms.
- Confusing mesh (east-west) with gateway (north-south) responsibilities.

## 15. Practical implementations

**Strict mTLS mesh-wide (Istio):**

```yaml
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata: { name: default, namespace: istio-system }
spec:
  mtls: { mode: STRICT }   # require mTLS for all service-to-service traffic
```

**Least-privilege authorization (only `frontend` may call `incidents-api`):**

```yaml
apiVersion: security.istio.io/v1
kind: AuthorizationPolicy
metadata: { name: incidents-allow-frontend, namespace: default }
spec:
  selector: { matchLabels: { app: incidents-api } }
  action: ALLOW
  rules:
    - from: [{ source: { principals: ["cluster.local/ns/default/sa/frontend"] } }]
```

**Canary + resilience (VirtualService + DestinationRule):**

```yaml
apiVersion: networking.istio.io/v1
kind: VirtualService
metadata: { name: incidents-api }
spec:
  hosts: [incidents-api]
  http:
    - retries: { attempts: 2, perTryTimeout: 500ms }   # bounded retries
      route:
        - { destination: { host: incidents-api, subset: v1 }, weight: 90 }
        - { destination: { host: incidents-api, subset: v2 }, weight: 10 }
---
apiVersion: networking.istio.io/v1
kind: DestinationRule
metadata: { name: incidents-api }
spec:
  host: incidents-api
  subsets:
    - { name: v1, labels: { version: v1 } }
    - { name: v2, labels: { version: v2 } }
```

## 16. Hands-on exercises

Source labs: `planning/ai-native-security-platform-engineer/exercises/m2-platform.md` (E5–E7).

1. Install Istio or Linkerd on `kind`; inject sidecars into your API namespace.
2. Set `PeerAuthentication: STRICT`; verify a plaintext caller is rejected.
3. Do a 90/10 canary between `v1`/`v2` and watch mesh telemetry.

**Micro-drills:** compare Pod CPU/mem before and after sidecar injection; write an `AuthorizationPolicy` that denies all then allows one caller.

## 17. Revision notes

- Mesh = data plane (Envoy sidecars) + control plane (Istiod/Linkerd, the CA + xDS source).
- Provides mTLS, retries/timeouts/circuit breaking, traffic shifting, telemetry — no app changes.
- East-west (mesh) vs north-south (gateway); complementary, don't duplicate.
- mTLS modes: PERMISSIVE → STRICT; authorize with `AuthorizationPolicy`.
- Combine mesh mTLS with NetworkPolicies; watch sidecar overhead; bound retries.

## 18. Interview questions

1. Data plane vs control plane — what runs where and why?
2. What does a mesh give you that a gateway can't, and vice versa?
3. How does mesh mTLS establish and rotate service identity?
4. PERMISSIVE vs STRICT mTLS — how do you migrate safely?
5. How would you canary a new version using the mesh, and what would you watch?
6. What is sidecar overhead and how does ambient mesh address it?
7. Why pair mesh mTLS with NetworkPolicies?

## 19. References (official)

- Istio docs — <https://istio.io/latest/docs/>
- Istio security (mTLS/authz) — <https://istio.io/latest/docs/concepts/security/>
- Linkerd docs — <https://linkerd.io/2/overview/>
- Envoy docs — <https://www.envoyproxy.io/docs>
- CNCF Platforms white paper — <https://tag-app-delivery.cncf.io/whitepapers/platforms/>

## 20. Completion criteria

- [ ] Explain data plane vs control plane and how sidecars are injected.
- [ ] List what the mesh provides without app changes.
- [ ] Distinguish east-west (mesh) from north-south (gateway) concerns.
- [ ] Configure strict mTLS and verify enforcement.
- [ ] Perform a weighted canary with bounded retries.
- [ ] Reason about sidecar overhead and ambient-mesh tradeoffs.
