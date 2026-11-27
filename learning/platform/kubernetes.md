# Kubernetes & Cloud-Native Applications

> **Domain:** platform
> **Target level:** Intermediate (source: `learning_plan.md` L259–L261 — *deploy/expose/config/scale/debug*, not cluster administration)
> **Source specs:** feature-005 (Week 5) — planning/ai-native-security-platform-engineer/features/feature-005-kubernetes.md
> **Prerequisites:** [[distributed-systems]], [[linux-networking]], [[api-engineering]]
> **Feeds into:** [[platform-engineering]], [[service-mesh]], [[api-gateways]], [[unified-platform-design]], [[mcp]], [[siem]]

---

## 1. Introduction

Kubernetes (K8s) is a **container orchestrator**. You declare *desired state* as YAML manifests and controllers continuously **reconcile** the cluster toward it. It abstracts individual machines away, giving you scheduling, self-healing, service discovery, config injection, and scaling. Everything you build later — API gateways, service meshes, SIEM collectors, MCP servers, agents — typically runs *on* Kubernetes. It is the common substrate of the whole role.

## 2. Learning objectives

- Model an application as Kubernetes objects: Pods, ReplicaSets, Deployments, Services, ConfigMaps, Secrets.
- Explain in-cluster networking, cluster-DNS service discovery, and Service types.
- Configure liveness/readiness probes and resource requests/limits.
- Scale workloads manually and describe HPA / cluster autoscaling.
- Deploy an API to a local cluster and reason about its full lifecycle (deploy → rolling update → rollback → debug).

## 3. Why this topic exists

Manually placing processes on servers doesn't scale or self-heal. Kubernetes provides a **declarative, reconciling control plane** so platforms can offer "deploy this and keep it healthy" as a reusable capability (see [[platform-engineering]]). The role targets *cloud-native applications* and platform-level concerns; K8s is the lowest common denominator every higher layer assumes.

## 4. Industry adoption

De-facto orchestrator across managed clouds — **EKS** (AWS), **GKE** (GCP), **AKS** (Azure) — and on-prem. The CNCF ecosystem (Helm, Prometheus, Istio, Argo) standardizes platform building blocks on top of it. Your [[siem]]/[[observability]] stacks and [[mcp]] servers will typically be K8s workloads.

## 5. Architecture overview

Kubernetes separates a **control plane** (the brain: API server, scheduler, controllers, etcd) from **worker nodes** (where Pods run). Every change flows through the API server; controllers reconcile the desired state in etcd against actual cluster state.

```mermaid
flowchart TD
    subgraph ControlPlane
      API[kube-apiserver] --> ETCD[(etcd<br/>desired state)]
      SCHED[scheduler] --> API
      CM[controller-manager<br/>reconcile loops] --> API
    end
    subgraph Node
      KUBELET[kubelet] --> API
      KPROXY[kube-proxy<br/>Service routing]
      POD1[Pod]
      POD2[Pod]
    end
    KUBELET --> POD1 & POD2
    CoreDNS[CoreDNS] -.service discovery.-> POD1
```

**Application view** — an API deployed HA behind a Service, fed config and secrets:

```mermaid
flowchart LR
    Ingress[Ingress / Gateway] --> SVC[Service ClusterIP]
    SVC --> P1[Pod: incidents-api]
    SVC --> P2[Pod: incidents-api]
    CM[ConfigMap] -.env.-> P1
    SEC[Secret: JWT/JWKS] -.env.-> P1
    P1 & P2 --> Probes[liveness / readiness]
```

## 6. Core concepts

### 6.1 The object model

- **Pod** — smallest deployable unit; one or more containers sharing network + storage. Ephemeral.
- **ReplicaSet** — keeps N Pod replicas running.
- **Deployment** — manages ReplicaSets; rolling updates + rollback. *You create Deployments, not Pods.*
- **Service** — stable virtual IP / DNS name load-balancing to a set of Pods (label selector).
- **ConfigMap** — non-secret config. **Secret** — base64 (NOT encrypted at rest by default → enable encryption + restrict RBAC).
- **Namespace** — logical isolation / tenancy boundary.
- **Ingress** — HTTP(S) routing into the cluster (see [[api-gateways]]).

### 6.2 Control plane vs data plane

Everything goes through the **API server**; controllers reconcile desired vs actual state stored in **etcd**. `kubelet` runs Pods on each node; `kube-proxy` programs Service routing. Reconciliation is why K8s self-heals — kill a Pod and the ReplicaSet recreates it.

### 6.3 Networking & service discovery

- Every Pod gets its own IP on a flat network (a **CNI** plugin implements this).
- **Service types:** **ClusterIP** (internal virtual IP), **NodePort** (`node:port`), **LoadBalancer** (cloud LB), plus **Ingress** for L7 HTTP routing.
- **Cluster DNS (CoreDNS):** `service.namespace.svc.cluster.local` resolves to the Service IP. This is how Pods find each other (ties to [[distributed-systems]] DNS/service discovery).

### 6.4 Config, health, resources

- Mount ConfigMap/Secret as environment variables or files — config lives *outside* the image.
- **Probes:** *liveness* (restart if dead), *readiness* (remove from Service until ready), *startup* (grace for slow boots).
- **Requests/limits:** the scheduler places Pods using *requests*; *limits* cap usage (enforced via Linux cgroups).

### 6.5 Scaling

- Manual: `kubectl scale`.
- **HPA (Horizontal Pod Autoscaler):** autoscale replicas on CPU/memory/custom metrics (needs metrics-server).
- **Cluster Autoscaler:** add/remove nodes when Pods can't be scheduled.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Reconciliation | Controllers continuously drive actual state toward declared desired state |
| Pod | Smallest deployable unit; shared net/storage across its containers |
| Deployment | Controller managing ReplicaSets for rolling updates + rollback |
| Service | Stable VIP/DNS front for a selected set of Pods |
| ClusterIP / NodePort / LoadBalancer | Internal VIP / node port / cloud LB Service types |
| Ingress | L7 HTTP(S) routing into the cluster |
| Probe | Liveness/readiness/startup health check |
| Requests / limits | Scheduling reservation / hard usage cap (cgroups) |
| HPA | Horizontal Pod Autoscaler |
| CNI | Container Network Interface — pluggable Pod networking |
| etcd | Consistent key-value store holding cluster state |
| CRD / Operator | Custom Resource Definition + controller extending the K8s API |

## 8. Dependencies

**Builds on:** [[linux-networking]] (containers are namespaced Linux processes; cgroups enforce limits), [[distributed-systems]] (DNS, service discovery, health), [[api-engineering]] (the app being deployed).
**Depended on by:** [[platform-engineering]], [[service-mesh]], [[api-gateways]], [[mcp]] servers, [[siem]] collectors, [[observability]] agents.

```mermaid
flowchart LR
    L[[linux-networking]] --> K[kubernetes]
    D[[distributed-systems]] --> K
    A[[api-engineering]] --> K
    K --> PE[[platform-engineering]]
    K --> SM[[service-mesh]]
    K --> GW[[api-gateways]]
    K --> MCP[[mcp]]
```

## 9. Design principles

- **Declarative + idempotent** manifests (GitOps-friendly — apply the same file twice, same result).
- **Stateless Pods** where possible; externalize state.
- **Config out of images** (ConfigMap/Secret), not baked in.
- **Health probes + resource limits always** — the two most-skipped, most-important settings.

## 10. Real-world examples

- **EKS / GKE / AKS** — managed control planes; you manage workloads, cloud manages the masters.
- **Prometheus + metrics-server** feeding an HPA that scales on real load.
- **The Kubernetes API itself** is the REST resource model from [[api-engineering]] — `resourceVersion` gives optimistic concurrency, watch streams give change notifications.

## 11. Best practices

- One process per container; small images.
- Readiness gates traffic; liveness recovers hangs — don't conflate them.
- Set requests/limits to avoid noisy neighbors and OOM kills.
- Namespaces + RBAC per team/tenant.
- Never bake secrets into images; enable etcd encryption-at-rest.

## 12. Security considerations

- **Secrets are base64, not encrypted by default** → enable encryption-at-rest and restrict RBAC (see [[security]]).
- **Pod Security Standards** / admission control; run non-root, drop Linux capabilities.
- **NetworkPolicies** segment Pod-to-Pod traffic — in-cluster [[rbac-abac-zerotrust]] (see [[service-mesh]] for mTLS).
- **Service account tokens are identity** — scope RBAC minimally; ties to K8s RBAC in [[security]].

## 13. Performance considerations

- Right-size requests/limits; pick the correct HPA metric (CPU is rarely the real signal).
- Readiness prevents routing to cold Pods (avoids startup-latency 503s).
- Topology/affinity reduces cross-AZ latency (ties to tail-latency in [[distributed-systems]]).

## 14. Common mistakes

- Creating bare Pods instead of Deployments (no self-heal, no rollout).
- Swapping liveness and readiness → cascading restarts or traffic to unready Pods.
- No resource requests → scheduler over-packs nodes → OOM kills.
- Treating Secrets as secure out of the box.
- Missing readiness probe → intermittent 503s during rollouts and cold starts.

## 15. Practical implementations

**Deploy an API HA with config, secrets, probes, limits:**

```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: incidents-api }
spec:
  replicas: 2
  selector: { matchLabels: { app: incidents-api } }
  template:
    metadata: { labels: { app: incidents-api } }
    spec:
      containers:
        - name: api
          image: incidents-api:1.0.0
          ports: [{ containerPort: 8080 }]
          envFrom:
            - configMapRef: { name: incidents-config }
            - secretRef: { name: incidents-secrets }
          readinessProbe: { httpGet: { path: /healthz, port: 8080 }, initialDelaySeconds: 3 }
          livenessProbe:  { httpGet: { path: /healthz, port: 8080 }, initialDelaySeconds: 10 }
          resources:
            requests: { cpu: "100m", memory: "128Mi" }
            limits:   { cpu: "500m", memory: "256Mi" }
---
apiVersion: v1
kind: Service
metadata: { name: incidents-api }
spec:
  selector: { app: incidents-api }
  ports: [{ port: 80, targetPort: 8080 }]
  type: ClusterIP
```

**Everyday commands:**

```bash
kind create cluster                       # local cluster
kubectl apply -f k8s/                      # deploy (declarative)
kubectl get pods,svc,deploy                # observe
kubectl describe pod <p>                   # events + probe status
kubectl logs -f deploy/incidents-api       # logs
kubectl scale deploy/incidents-api --replicas=4
kubectl rollout undo deploy/incidents-api  # rollback
```

## 16. Hands-on exercises

Source labs: `planning/ai-native-security-platform-engineer/exercises/m2-platform.md` (E1–E4).

1. Containerize an API and load it into a `kind` cluster.
2. Write Deployment + Service + ConfigMap + Secret; deploy and reach it.
3. Add readiness/liveness probes + resource limits; break one and observe.
4. Add an HPA and generate load to trigger a scale-up.

**Micro-drills:** delete a Pod and watch the ReplicaSet recreate it; `kubectl explain deployment.spec` to explore the schema; resolve a Service name from inside a Pod with `nslookup`.

## 17. Revision notes

- Deployment → ReplicaSet → Pod; Service = stable VIP + selector; Ingress = L7.
- Config/Secret out of images; Secret = base64 (encrypt + RBAC).
- CoreDNS discovery: `svc.ns.svc.cluster.local`.
- Probes: readiness gates traffic, liveness restarts; requests/limits for scheduling + OOM.
- Scaling: manual `scale`, HPA on metrics, cluster autoscaler for nodes.
- Rolling update + rollback via ReplicaSets; declarative + idempotent manifests.

## 18. Interview questions

1. Pod vs Deployment vs ReplicaSet — who creates whom, and why deploy a Deployment?
2. ClusterIP vs NodePort vs LoadBalancer vs Ingress.
3. How does service discovery work in-cluster?
4. Liveness vs readiness probe — what breaks if you swap them?
5. Why are K8s Secrets not "secure" out of the box, and how do you fix it?
6. Walk through a rolling update step-by-step; how does rollback work?
7. Requests vs limits — effect on scheduling and OOM behavior.

## 19. References (official)

- Kubernetes concepts — <https://kubernetes.io/docs/concepts/>
- Kubernetes API reference — <https://kubernetes.io/docs/reference/>
- kind (local clusters) — <https://kind.sigs.k8s.io/>
- Pod Security Standards — <https://kubernetes.io/docs/concepts/security/pod-security-standards/>
- Encrypting Secrets at rest — <https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/>

## 20. Completion criteria

- [ ] Explain Pod vs Deployment vs ReplicaSet and why you rarely create Pods directly.
- [ ] Expose a Deployment via a Service; explain the Service types.
- [ ] Inject config via ConfigMap + Secret; explain why Secrets ≠ secure by default.
- [ ] Describe cluster DNS + service discovery.
- [ ] Configure liveness/readiness probes + resource requests/limits.
- [ ] Scale manually + describe HPA autoscaling.
- [ ] An API runs HA on a local cluster with config/secrets/probes/HPA (exercises E1–E4 pass).
