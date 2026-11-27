# Feature 006 — Platform Engineering: Abstractions, Service Mesh, Sidecars, Developer Experience (Week 6)

> **Milestone:** M2 Platform Engineering · **Week:** 6 · **Source:** `docs/learning_plan.md` L280–L302; depth from `docs/init.md` L690–L730, L895, L960.
> **Week level (source):** **Advanced** (`learning_plan.md` L286–L288). Target: *understand how platforms are built* (L302).

---

## Title & Objectives

**Title:** Platforms as products — turning raw infrastructure (K8s, gateways, meshes) into paved-road capabilities developers self-serve.

**Objectives:**

- Define what a platform *is* and the capabilities it exposes (the "why" behind the whole role).
- Understand service mesh + sidecars and what cross-cutting concerns they absorb.
- Reason about internal developer platforms (IDPs) and developer experience (DevEx) as first-class goals.

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Articulate "platform as a product" + the paved-road concept |
| C2 | List platform capabilities and map each to a building block (K8s/gateway/mesh/registry) |
| C3 | Explain the sidecar pattern + what a service mesh provides (mTLS, retries, telemetry) |
| C4 | Contrast library vs sidecar vs gateway for a cross-cutting concern |
| C5 | Describe an IDP (e.g., Backstage-style) + golden paths |
| C6 | Explain how platform thinking underpins API standardization + MCP tooling |

## Dependencies

- **Prereq:** feature-005 (K8s), feature-002 (APIs/contracts), feature-003 (auth).
- **Feeds:** feature-007 (gateway is a platform capability), M6 unified platform design (W23) + architecture (W24), M5 MCP-as-platform-capability.

```mermaid
flowchart LR
    F005[Kubernetes] --> F006[Platform Engineering]
    F002[API contracts] --> F006
    F006 --> F007[API Gateways]
    F006 --> W23[M6 Unified Platform Design]
    F006 --> MCP[M5 MCP tooling]
```

## Concepts covered (from `learning_plan.md` L292–L298; `init.md` L697–L730)

API gateways · Service Mesh · Sidecars · Platform abstractions · Platform capabilities · Developer experience · Internal developer platforms. (Plus event-driven systems, queues, caching, observability from `init.md` L699–L709; tools: Istio, Envoy, NGINX, Kong, APISIX, Traefik, Redis, Kafka.)

---

## 1. Introduction

**Platform engineering** builds and runs an **internal platform** that provides self-service, reusable capabilities (deploy, route, secure, observe, scale) so product teams ship faster without re-solving infrastructure. It treats the platform as a **product** with users (developers), a roadmap, and DevEx as a metric. This is the conceptual home of the entire role: standardized APIs + MCP tooling + SIEM capabilities are *platform capabilities*.

## 2. Why this topic exists

Without a platform, every team reinvents auth, routing, rate limiting, telemetry, secrets — inconsistently and insecurely. A platform **centralizes cross-cutting concerns** into paved roads. The role explicitly aims to *architect platform-level capabilities such as API gateways, schema standardization, versioning, and tool discovery* (`init.md` L1030). W6 is where "why build a platform" clicks.

## 3. Historical background

- **PaaS (Heroku, 2007)** → early "platform as a product".
- **Netflix/Twitter OSS (2010s)** → resilience libraries (Hystrix) = cross-cutting in-app.
- **Service mesh (Linkerd 2016, Istio 2017)** → move cross-cutting concerns to sidecars.
- **Team Topologies (2019)** → "platform team" as an enabling team.
- **Backstage (Spotify, 2020)** → internal developer portals; rise of **IDP** term.

## 4. Industry adoption

Most large orgs now run a platform team offering K8s-based golden paths, a gateway, a mesh (Istio/Linkerd), a developer portal (Backstage), and observability defaults. This is the exact context an "AI Native Security Platform Engineer" works in — adding security + AI (MCP) capabilities to the platform.

## 5. Core concepts

### 5.1 Platform as a product + paved roads

- **Paved road / golden path:** the supported, easy, secure default way to do a thing (deploy a service, expose an API).
- **Self-service:** developers provision via templates/APIs, not tickets.
- **Thinnest viable platform:** don't over-build; expose capabilities teams actually need (YAGNI at org scale).

### 5.2 Platform capabilities → building blocks

| Capability | Building block |
| ---------- | -------------- |
| Run & scale workloads | Kubernetes (feature-005) |
| Route & secure ingress | API gateway (feature-007) |
| Service-to-service security/telemetry | Service mesh (Istio/Linkerd) |
| Config & secrets | ConfigMaps/Secrets + Vault |
| Async/eventing | Queues/Kafka (M4) |
| Caching | Redis |
| Observability | OpenTelemetry + dashboards (M3) |
| API standardization / tool discovery | Contracts/registry + MCP (M5/M6) |

### 5.3 Sidecar pattern & service mesh

- **Sidecar:** a helper container in the same Pod handling cross-cutting concerns (proxy, log shipping) so app code stays clean.
- **Service mesh (data plane = Envoy sidecars, control plane = Istio):** provides **mTLS** between services, retries/timeouts/circuit-breaking, traffic shifting (canary), and **telemetry** — without app changes. Ties directly to feature-003 (mTLS/Zero Trust) and feature-004 (resilience).

```mermaid
flowchart LR
    subgraph Pod A
      AppA[App] --- SidecarA[Envoy]
    end
    subgraph Pod B
      AppB[App] --- SidecarB[Envoy]
    end
    SidecarA -- mTLS + retries + telemetry --> SidecarB
    Control[Istio control plane] -. config .-> SidecarA & SidecarB
```

### 5.4 Where to put a cross-cutting concern

| Approach | Pros | Cons |
| -------- | ---- | ---- |
| **Library (in-app)** | fast, local | per-language, redeploy to change, drift |
| **Sidecar/mesh** | language-agnostic, ops-controlled | resource overhead, complexity |
| **Gateway (edge)** | central, coarse | only at the edge, not east-west |

### 5.5 Internal Developer Platform (IDP) & DevEx

- **IDP:** the self-service layer (portal + templates + APIs) — e.g., Backstage catalog, scaffolding, TechDocs.
- **DevEx metrics:** lead time, deployment frequency, time-to-first-deploy, cognitive load. Platform success = developer productivity, not infra elegance.

## 6. Architecture — platform layers

```mermaid
flowchart TD
    Dev[Developer] --> Portal[IDP / Portal<br/>templates, catalog, golden paths]
    Portal --> GW[API Gateway edge]
    GW --> Mesh[Service Mesh east-west]
    Mesh --> K8s[Kubernetes runtime]
    K8s --> Obs[Observability OTel]
    K8s --> Sec[Secrets/Policy Vault/OPA]
    subgraph Capabilities
      GW & Mesh & Obs & Sec
    end
```

## 7. Components

IDP/portal (Backstage) · scaffolding/templates · gateway (feature-007) · mesh (Istio/Linkerd/Envoy) · policy (OPA) · secrets (Vault) · observability (OTel) · eventing (Kafka) · cache (Redis).

## 8. Workflows

- **Onboard a service:** pick a template → repo + CI + manifests + gateway route + mesh sidecar + dashboards auto-provisioned.
- **Add a capability:** platform team ships it once (e.g., mesh mTLS) → all services inherit.
- **Golden-path deploy:** push → CI → gateway/mesh/observability wired by default.

## 9. Design principles

- **Product mindset:** know your users, measure DevEx, iterate.
- **Self-service + guardrails** (secure defaults, not gates).
- **Push cross-cutting concerns down** (mesh/gateway) so apps stay thin.
- **Composability:** capabilities are independent, discoverable, versioned.

## 10. Best practices

- Golden paths for the 80% case; escape hatches for the 20%.
- Secure-by-default (mTLS, authn at gateway, OPA policies).
- Treat platform APIs like public APIs (versioning, contracts — feature-002).
- Observability wired in by default (foreshadows M3).

## 11. Security considerations

- Mesh mTLS + NetworkPolicies = Zero Trust east-west (feature-003).
- Central policy enforcement (OPA) as a platform capability.
- Secrets via Vault, not manifests; rotate + audit.
- The platform is a high-value target — least privilege for platform control planes.

## 12. Performance considerations

- Sidecar overhead (CPU/mem/latency) — measure; consider ambient mesh for lighter footprint.
- Caching (Redis) as a shared capability reduces backend load.
- Edge vs east-west placement affects tail latency (feature-004).

## 13. Real-world examples

- **Spotify Backstage** — portal + catalog + golden paths.
- **Istio/Linkerd** — mTLS + traffic management for hundreds of services.
- **Netflix** — platform + resilience heritage (Hystrix → mesh).

## 14. Practical implementations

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

## 15. Interview questions

1. What does "platform as a product" mean, and how do you measure success?
2. Sidecar vs library vs gateway for enforcing mTLS/retries — tradeoffs?
3. What does a service mesh give you that a gateway doesn't (and vice versa)?
4. What is a golden path, and why guardrails over gates?
5. How would you expose "standardized security APIs" and "MCP tools" as platform capabilities?
6. What DevEx metrics would you track for a platform team?

## 16. Quiz questions (answers in `quizzes/m2-platform-answers.md`)

- **(F · MCQ)** A sidecar runs… (a)on a separate node (b)in the same Pod as the app (c)as a CRD (d)in etcd
- **(I · MCQ)** Which concern is best solved east-west by a mesh, not the edge gateway? (a)public TLS (b)service-to-service mTLS (c)DNS (d)image builds
- **(A · Conceptual)** Argue for pushing retries/mTLS into a mesh vs an in-app library.
- **(A · Scenario)** Design the platform capabilities needed to offer "secure standardized vendor APIs + MCP tools" as self-service.

## 17. Exercises (see `exercises/m2-platform.md` E5–E7)

1. Install a mesh (Istio/Linkerd) on your kind cluster; enable strict mTLS; verify with traffic.
2. Do a 90/10 canary traffic split between two versions of the M1 API.
3. Write a golden-path checklist: everything a new service gets by default on your platform.

## 18. Milestone exercises (M2 project)

- Document the platform capabilities your gateway lab (feature-007) demonstrates and where a mesh would complement it.

## 19. References (official)

- **CNCF Platforms white paper** — <https://tag-app-delivery.cncf.io/whitepapers/platforms/>
- **Istio docs** — <https://istio.io/latest/docs/>
- **Linkerd docs** — <https://linkerd.io/2/overview/>
- **Backstage** — <https://backstage.io/docs/overview/what-is-backstage>
- **Team Topologies** — <https://teamtopologies.com/>

## 20. Revision notes (also `revisions/m2.md`)

- Platform = product of self-service capabilities + paved roads (secure defaults).
- Capabilities map to blocks: K8s, gateway, mesh, secrets, eventing, cache, observability, MCP.
- Sidecar/mesh absorb cross-cutting concerns (mTLS, retries, telemetry) language-agnostically.
- Placement: library(fast/per-lang) vs sidecar/mesh(east-west) vs gateway(edge).
- IDP + DevEx metrics = the product view; measure developer productivity.
- Security APIs + MCP tools = platform capabilities (the role's core).

---

## Recommended target level

**Advanced** (`learning_plan.md` L288, `init.md` L895). This is a *conceptual* advanced ("understand how platforms are built" + architect capabilities), not deep mesh administration. Prioritize the mental model that frames M5/M6.

## Completion criteria (Week 6)

- [ ] C1–C6 met.
- [ ] Exercises E5–E7 done.
- [ ] Week-6 quiz ≥ 80%.
- [ ] Mesh + canary demonstrated; golden-path checklist written.
