# Platform Engineering — Platforms as Products

> **Domain:** platform
> **Target level:** Advanced (source: `learning_plan.md` L286–L288, `init.md` L895 — *understand how platforms are built*; conceptual, not deep mesh administration)
> **Source specs:** feature-006 (Week 6) — planning/ai-native-security-platform-engineer/features/feature-006-platform-engineering.md
> **Prerequisites:** [[kubernetes]], [[api-engineering]], [[security]], [[distributed-systems]]
> **Feeds into:** [[service-mesh]], [[api-gateways]], [[api-standardization]], [[mcp-security]], [[unified-platform-design]]

---

## 1. Introduction

**Platform engineering** builds and runs an **internal platform** that offers self-service, reusable capabilities — deploy, route, secure, observe, scale — so product teams ship faster without re-solving infrastructure. It treats the platform as a **product** with users (developers), a roadmap, and developer experience (DevEx) as a first-class metric. This is the conceptual home of the whole role: standardized APIs, MCP tooling, and SIEM are all just *platform capabilities*.

## 2. Learning objectives

- Articulate "platform as a product" and the **paved-road / golden-path** concept.
- List platform capabilities and map each to a building block ([[kubernetes]] / gateway / mesh / registry).
- Explain the **sidecar** pattern and what a service mesh absorbs (mTLS, retries, telemetry).
- Contrast **library vs sidecar/mesh vs gateway** for a cross-cutting concern.
- Describe an **Internal Developer Platform (IDP)** (Backstage-style) and golden paths.
- Explain how platform thinking underpins [[api-standardization]] and [[mcp-security]] tooling.

## 3. Why this topic exists

Without a platform, every team reinvents auth, routing, rate limiting, telemetry, and secrets — inconsistently and insecurely. A platform **centralizes cross-cutting concerns** into paved roads. The role explicitly aims to *architect platform-level capabilities such as API gateways, schema standardization, versioning, and tool discovery* (`init.md` L1030). Week 6 is where "why build a platform" clicks.

## 4. Industry adoption

Most large orgs run a platform team offering K8s-based golden paths, a gateway, a mesh (Istio/Linkerd), a developer portal (Backstage), and observability defaults. Lineage: **PaaS** (Heroku, 2007) → Netflix/Twitter resilience libraries (Hystrix, 2010s) → **service mesh** (Linkerd 2016, Istio 2017) → **Team Topologies** (2019) naming the "platform team" as an enabling team → **Backstage** (Spotify, 2020) popularizing the IDP. An "AI Native Security Platform Engineer" works in exactly this context, adding security + AI (MCP) capabilities.

## 5. Architecture overview

A platform stacks self-service on top of runtime, with cross-cutting capabilities (gateway edge, mesh east-west, observability, secrets/policy) wrapping the workloads on [[kubernetes]].

```mermaid
flowchart TD
    Dev[Developer] --> Portal[IDP / Portal<br/>templates, catalog, golden paths]
    Portal --> GW[API Gateway<br/>north-south edge]
    GW --> Mesh[Service Mesh<br/>east-west]
    Mesh --> K8s[Kubernetes runtime]
    K8s --> Obs[Observability<br/>OpenTelemetry]
    K8s --> Sec[Secrets / Policy<br/>Vault / OPA]
    subgraph Capabilities
      GW
      Mesh
      Obs
      Sec
    end
```

The developer never touches raw infra: they pick a template in the portal, and the platform wires the gateway route, mesh sidecar, dashboards, and secrets by default.

## 6. Core concepts

### 6.1 Platform as a product + paved roads

- **Paved road / golden path:** the supported, easy, secure default way to do a thing (deploy a service, expose an API).
- **Self-service:** developers provision via templates/APIs, not tickets.
- **Thinnest viable platform (TVP):** don't over-build; expose only capabilities teams actually need (YAGNI at org scale).

### 6.2 Platform capabilities → building blocks

| Capability | Building block |
| ---------- | -------------- |
| Run & scale workloads | [[kubernetes]] |
| Route & secure ingress | API gateway ([[api-gateways]]) |
| Service-to-service security/telemetry | Service mesh ([[service-mesh]], Istio/Linkerd) |
| Config & secrets | ConfigMaps/Secrets + Vault |
| Async / eventing | Queues / Kafka |
| Caching | Redis |
| Observability | OpenTelemetry + dashboards |
| API standardization / tool discovery | Contracts/registry + MCP ([[api-standardization]], [[mcp-security]]) |

### 6.3 Sidecar pattern

A **sidecar** is a helper container in the same Pod as the app, handling cross-cutting concerns (proxy, log shipping, secrets agent) so app code stays clean. Because it shares the Pod's network + lifecycle, it can intercept all traffic transparently. The service mesh's data plane is sidecars ([[service-mesh]]).

### 6.4 Where to put a cross-cutting concern

| Approach | Pros | Cons |
| -------- | ---- | ---- |
| **Library (in-app)** | fast, local, no extra hop | per-language, redeploy to change, version drift |
| **Sidecar / mesh** | language-agnostic, ops-controlled, east-west | resource overhead, operational complexity |
| **Gateway (edge)** | central, one place | edge/north-south only, coarse-grained |

Rule of thumb: **edge concerns → gateway, east-west → mesh, truly app-specific → library**.

### 6.5 Internal Developer Platform (IDP) & DevEx

- **IDP:** the self-service layer — portal + templates + APIs (Backstage catalog, scaffolding, TechDocs).
- **DevEx metrics:** lead time, deployment frequency, time-to-first-deploy, cognitive load. Platform success = developer productivity, **not** infrastructure elegance.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Paved road / golden path | The supported, secure default way to accomplish a task |
| Platform as a product | Treating the platform as a product with users, roadmap, DevEx metric |
| Thinnest viable platform | Build only the capabilities teams actually need |
| Self-service | Provision via templates/APIs, not tickets |
| Sidecar | Helper container in the same Pod absorbing cross-cutting concerns |
| Capability | A reusable, versioned service the platform offers (with owner, SLA, contract) |
| IDP | Internal Developer Platform — the self-service portal + templates layer |
| DevEx | Developer experience; measured by lead time, deploy frequency, cognitive load |
| Guardrails vs gates | Secure defaults that enable, vs blocking approvals |
| Enabling team | Team Topologies term; platform team enables stream-aligned teams |

## 8. Dependencies

**Builds on:** [[kubernetes]] (the runtime capabilities are exposed over), [[api-engineering]] (platform APIs are real API contracts), [[security]] (secure defaults), [[distributed-systems]] (resilience patterns the mesh implements).
**Depended on by:** [[service-mesh]], [[api-gateways]], [[api-standardization]], [[mcp-security]], [[siem-fundamentals]], [[observability]], [[unified-platform-design]].

```mermaid
flowchart LR
    K8S[[kubernetes]] --> PE[platform-engineering]
    API[[api-engineering]] --> PE
    SEC[[security]] --> PE
    PE --> SM[[service-mesh]]
    PE --> GW[[api-gateways]]
    PE --> STD[[api-standardization]]
    PE --> MCP[[mcp-security]]
    PE --> UPD[[unified-platform-design]]
```

## 9. Design principles

- **Product mindset:** know your users, measure DevEx, iterate.
- **Self-service + guardrails:** secure defaults, not manual gates.
- **Push cross-cutting concerns down** (mesh/gateway) so apps stay thin.
- **Composability:** capabilities are independent, discoverable, versioned.
- **Golden path for the 80%, escape hatch for the 20%.**

## 10. Real-world examples

- **Spotify Backstage** — portal + catalog + software templates (golden paths).
- **Istio / Linkerd** — mTLS + traffic management across hundreds of services without app changes.
- **Netflix** — platform + resilience heritage (Hystrix → mesh).
- **CNCF Platforms white paper** — vendor-neutral reference for platform capabilities and maturity.

## 11. Best practices

- Golden paths for the common case; documented escape hatches for the rest.
- Secure-by-default: mTLS in the mesh, authn at the gateway, OPA policies inherited.
- Treat platform APIs like public APIs — versioning + contracts ([[api-engineering]], [[api-standardization]]).
- Observability wired in by default, not opt-in.
- Publish a capability catalog so teams (and agents) can discover what exists.

## 12. Security considerations

- Mesh mTLS + K8s NetworkPolicies = Zero Trust east-west ([[service-mesh]], [[security]]).
- Central policy enforcement (OPA) as a platform capability, inherited by every service.
- Secrets via Vault, not manifests; rotate + audit.
- The **platform control plane is a high-value target** — least privilege, audit its actions to [[siem-fundamentals]].
- Golden-path templates encode secure defaults, so security scales with adoption.

## 13. Performance considerations

- **Sidecar overhead** (CPU/mem/latency per Pod) — measure it; consider ambient/sidecar-less mesh for a lighter footprint.
- Shared caching (Redis) as a capability reduces backend load across teams.
- Edge vs east-west placement of concerns affects tail latency ([[distributed-systems]]).
- Each added hop (gateway, mesh proxy) is latency budget — keep policies lean.

## 14. Common mistakes

- Building a platform nobody asked for (no product mindset, no DevEx metric).
- Gates instead of guardrails — turning self-service into a ticket queue.
- Duplicating a concern at both gateway and mesh (double auth, double retries).
- Over-building past the thinnest viable platform.
- Treating the platform control plane as trusted infrastructure rather than a target.

## 15. Practical implementations

**Enable strict mTLS mesh-wide (Istio PeerAuthentication):**

```yaml
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata: { name: default, namespace: istio-system }
spec:
  mtls: { mode: STRICT }   # all service-to-service traffic must be mTLS
```

**Canary traffic split (Istio VirtualService):**

```yaml
apiVersion: networking.istio.io/v1
kind: VirtualService
metadata: { name: incidents-api }
spec:
  hosts: [incidents-api]
  http:
    - route:
        - { destination: { host: incidents-api, subset: v1 }, weight: 90 }
        - { destination: { host: incidents-api, subset: v2 }, weight: 10 }  # 10% canary
```

**A golden-path template descriptor (Backstage-style, conceptual):**

```yaml
apiVersion: scaffolder.backstage.io/v1beta3
kind: Template
metadata: { name: secure-api-service }
spec:
  parameters: [{ title: Service name, required: [name] }]
  steps:
    - id: scaffold   # creates repo + CI + k8s manifests + gateway route + OTel + mesh sidecar
      action: fetch:template
```

## 16. Hands-on exercises

Source labs: `planning/ai-native-security-platform-engineer/exercises/m2-platform.md` (E5–E7).

1. Install a mesh (Istio/Linkerd) on your `kind` cluster; enable strict mTLS; verify with traffic.
2. Do a 90/10 canary traffic split between two versions of the M1 API.
3. Write a golden-path checklist: everything a new service gets by default on your platform.

**Micro-drills:** map five capabilities your lab already offers to their building blocks; decide library vs sidecar vs gateway for one concern (mTLS, retries, rate limiting) and justify it.

## 17. Revision notes

- Platform = product of self-service capabilities + paved roads (secure defaults).
- Capabilities map to blocks: K8s, gateway, mesh, secrets, eventing, cache, observability, MCP.
- Sidecar/mesh absorb cross-cutting concerns (mTLS, retries, telemetry) language-agnostically.
- Placement: library (fast/per-lang) vs sidecar/mesh (east-west) vs gateway (edge).
- IDP + DevEx metrics = the product view; measure developer productivity.
- Security APIs + MCP tools = platform capabilities (the role's core).

## 18. Interview questions

1. What does "platform as a product" mean, and how do you measure success?
2. Sidecar vs library vs gateway for enforcing mTLS/retries — tradeoffs?
3. What does a service mesh give you that a gateway doesn't, and vice versa?
4. What is a golden path, and why guardrails over gates?
5. How would you expose "standardized security APIs" and "MCP tools" as platform capabilities?
6. Which DevEx metrics would you track for a platform team, and why those?
7. When would you *not* build a platform capability (thinnest viable platform)?

## 19. References (official)

- CNCF Platforms white paper — <https://tag-app-delivery.cncf.io/whitepapers/platforms/>
- Istio docs — <https://istio.io/latest/docs/>
- Linkerd docs — <https://linkerd.io/2/overview/>
- Backstage — <https://backstage.io/docs/overview/what-is-backstage>
- Team Topologies — <https://teamtopologies.com/>

## 20. Completion criteria

- [ ] Articulate "platform as a product" + the paved-road concept.
- [ ] List platform capabilities and map each to a building block.
- [ ] Explain the sidecar pattern + what a service mesh provides (mTLS, retries, telemetry).
- [ ] Contrast library vs sidecar vs gateway for a cross-cutting concern.
- [ ] Describe an IDP (Backstage-style) + golden paths.
- [ ] Explain how platform thinking underpins API standardization + MCP tooling.
- [ ] Exercises E5–E7 done; mesh + canary demonstrated; golden-path checklist written.
