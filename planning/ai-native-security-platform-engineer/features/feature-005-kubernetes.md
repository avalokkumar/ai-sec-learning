# Feature 005 — Kubernetes & Cloud-Native Applications (Week 5)

> **Milestone:** M2 Platform Engineering · **Week:** 5 · **Source:** `docs/learning_plan.md` L253–L276; depth from `docs/init.md` L286–L287, L889, L952–L954.
> **Week level (source):** **Intermediate** (`learning_plan.md` L259–L261). Target: *understand cloud-native applications* (L276).

---

## Title & Objectives

**Title:** How workloads actually run — Kubernetes objects, networking, config, and scaling as the substrate for platforms, SIEM, and MCP servers.

**Objectives:**

- Model an application as Kubernetes objects (Pods, Deployments, Services, ConfigMaps, Secrets).
- Explain in-cluster networking, service discovery, and scaling.
- Deploy the M1 API to a local cluster and reason about its lifecycle.

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Explain Pod vs Deployment vs ReplicaSet and why you rarely create Pods directly |
| C2 | Expose a Deployment via a Service; explain ClusterIP/NodePort/LoadBalancer |
| C3 | Inject config via ConfigMap + Secret; explain why Secrets ≠ secure by default |
| C4 | Describe cluster DNS + service discovery |
| C5 | Configure liveness/readiness probes + resource requests/limits |
| C6 | Scale manually + describe HPA autoscaling |

## Dependencies

- **Prereq:** feature-004 (Linux, networking, processes — containers are namespaced Linux processes), feature-001 (the API being deployed).
- **Feeds:** feature-006 (platform abstractions built *on* k8s), feature-007 (gateways as k8s ingress), M5 Kubernetes MCP (`init.md` L574), M3 (collecting k8s logs, L410).

```mermaid
flowchart LR
    F004[Linux/Net/DistSys] --> F005[Kubernetes]
    F001[M1 API] --> F005
    F005 --> F006[Platform Engineering]
    F005 --> F007[API Gateways/Ingress]
    F005 --> MCP[M5 K8s MCP]
```

## Concepts covered (from `learning_plan.md` L265–L272)

Pods · Services · Deployments · ConfigMaps · Secrets · Networking · Scaling · Service discovery. (Plus `init.md` L286 Docker context, L707 service mesh preview.)

---

## 1. Introduction

Kubernetes (K8s) is a **container orchestrator**: you declare desired state (YAML manifests), and controllers continuously reconcile the cluster toward it. It abstracts away individual machines, giving you scheduling, self-healing, service discovery, config, and scaling. Everything you'll later run — gateways, SIEM collectors, MCP servers, agents — typically runs *on* Kubernetes.

## 2. Why this topic exists

Manually placing processes on servers doesn't scale or self-heal. K8s provides a **declarative, reconciling control plane** so platforms can offer "deploy this and keep it healthy" as a capability (feature-006). The role targets *cloud-native applications* and platform-level concerns (`init.md` L1031); K8s is the common denominator.

## 3. Historical background

- **cgroups/namespaces (2007–08)** → container isolation in Linux.
- **Docker (2013)** → developer-friendly container images.
- **Kubernetes (2014, from Google Borg)** → orchestration; donated to CNCF (2015).
- **Operators/CRDs (2016+)** → extend the API with custom resources (basis of many platforms).

## 4. Industry adoption

K8s is the de-facto orchestrator across AWS (EKS), GCP (GKE), Azure (AKS), on-prem. CNCF ecosystem (Helm, Prometheus, Istio, Argo) standardizes platform building blocks. Your SIEM/observability stack (M3) and MCP servers (M5) will typically be K8s workloads.

## 5. Core concepts

### 5.1 The object model

- **Pod:** smallest deployable unit; one or more containers sharing network/storage. Ephemeral.
- **ReplicaSet:** keeps N Pod replicas running.
- **Deployment:** manages ReplicaSets; rolling updates + rollback. *(You create Deployments, not Pods.)*
- **Service:** stable virtual IP/DNS name load-balancing to a set of Pods (selector-based).
- **ConfigMap:** non-secret config. **Secret:** base64 (NOT encrypted at rest by default — enable encryption + RBAC).
- **Namespace:** logical isolation/tenancy boundary.
- **Ingress:** HTTP(S) routing into the cluster (feature-007).

### 5.2 Control plane vs data plane

```mermaid
flowchart TD
    subgraph ControlPlane
      API[kube-apiserver] --> ETCD[(etcd)]
      SCHED[scheduler] --> API
      CM[controller-manager] --> API
    end
    subgraph Node
      KUBELET[kubelet] --> API
      KPROXY[kube-proxy]
      POD1[Pod]
    end
    KUBELET --> POD1
```

Everything goes through the **API server**; controllers reconcile desired vs actual state stored in **etcd**.

### 5.3 Networking & service discovery

- Every Pod gets an IP; flat network (CNI plugin).
- **Service** types: **ClusterIP** (internal), **NodePort** (node:port), **LoadBalancer** (cloud LB), plus **Ingress** for L7.
- **Cluster DNS (CoreDNS):** `svc.namespace.svc.cluster.local` → Service IP. This is how Pods find each other (ties to feature-004 DNS).

### 5.4 Config, health, resources

- Mount ConfigMap/Secret as env vars or files.
- **Probes:** liveness (restart if dead), readiness (remove from Service if not ready), startup.
- **Requests/limits:** scheduler uses requests; limits cap usage (cgroups — feature-004).

### 5.5 Scaling

- Manual: `kubectl scale`. **HPA:** autoscale on CPU/mem/custom metrics. **Cluster Autoscaler:** add nodes.

## 6. Architecture — M1 API on K8s

```mermaid
flowchart LR
    Ingress[Ingress] --> SVC[Service ClusterIP]
    SVC --> P1[Pod: incidents-api]
    SVC --> P2[Pod: incidents-api]
    CM[ConfigMap] -.env.-> P1
    SEC[Secret: JWT/JWKS url] -.env.-> P1
    P1 & P2 --> Probes[liveness/readiness]
```

## 7. Components

kubectl · manifests (YAML) · Deployment/Service/ConfigMap/Secret/Ingress · CoreDNS · metrics-server (HPA) · a local cluster (kind/minikube/k3d).

## 8. Workflows

- **Deploy:** `kubectl apply -f` → Deployment creates ReplicaSet → Pods scheduled → Service routes.
- **Rolling update:** change image → new ReplicaSet scales up as old scales down → rollback if probes fail.
- **Debug:** `kubectl get/describe/logs/exec`, check events + probe status.

## 9. Design principles

- **Declarative + idempotent** manifests (GitOps-friendly).
- **Stateless Pods** where possible; externalize state.
- **Config out of images** (ConfigMap/Secret).
- **Health probes + resource limits always.**

## 10. Best practices

- One process per container; small images.
- Readiness gates traffic; liveness recovers hangs.
- Set requests/limits to avoid noisy neighbors + OOM kills.
- Namespaces + RBAC per team/tenant.
- Never bake secrets into images; enable etcd encryption.

## 11. Security considerations

- **Secrets** are base64, not encrypted by default → enable encryption-at-rest + restrict RBAC.
- Pod Security Standards / admission control; drop Linux capabilities; non-root.
- NetworkPolicies to segment traffic (Zero Trust in-cluster — feature-003).
- Service account tokens = identity; scope RBAC minimally (ties to K8s RBAC in feature-003).

## 12. Performance considerations

- Right-size requests/limits; HPA on the right metric.
- Readiness prevents routing to cold Pods.
- Topology/affinity to reduce cross-AZ latency (feature-004 tail latency).

## 13. Real-world examples

- **EKS/GKE/AKS** managed control planes.
- **Prometheus + metrics-server** feeding HPA.
- **Kubernetes API itself** = the REST resource model from feature-001 (`resourceVersion` optimistic concurrency).

## 14. Practical implementations

**Deploy the M1 API (manifests):**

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
kubectl apply -f k8s/                      # deploy
kubectl get pods,svc,deploy                # observe
kubectl describe pod <p>                   # events + probe status
kubectl logs -f deploy/incidents-api       # logs
kubectl scale deploy/incidents-api --replicas=4
kubectl rollout undo deploy/incidents-api  # rollback
```

## 15. Interview questions

1. Pod vs Deployment vs ReplicaSet — who creates whom?
2. ClusterIP vs NodePort vs LoadBalancer vs Ingress.
3. How does service discovery work in-cluster?
4. Liveness vs readiness probe — what breaks if you swap them?
5. Why are K8s Secrets not "secure" out of the box; how do you fix it?
6. What happens step-by-step during a rolling update, and how does rollback work?
7. Requests vs limits — effect on scheduling and OOM.

## 16. Quiz questions (answers in `quizzes/m2-platform-answers.md`)

- **(F · MCQ)** Smallest deployable unit? (a)Container (b)Pod (c)Node (d)Service
- **(I · MCQ)** Which Service type gives an internal-only virtual IP? (a)NodePort (b)LoadBalancer (c)ClusterIP (d)ExternalName
- **(I · Conceptual)** Why do you deploy a Deployment instead of a Pod?
- **(I · Debugging)** Pods are `Running` but traffic 503s intermittently. Which probe/config is likely misconfigured?
- **(A · Scenario)** Design manifests to run the M1 API HA with config/secrets, health, and autoscaling.

## 17. Coding/lab exercises (see `exercises/m2-platform.md` E1–E4)

1. Containerize the M1 API and load it into a `kind` cluster.
2. Write Deployment + Service + ConfigMap + Secret; deploy and reach it.
3. Add readiness/liveness probes + resource limits; break one and observe.
4. Add an HPA and generate load to trigger a scale-up.

## 18. Milestone exercises (M2 project)

- Provide the base K8s deployment the gateway (feature-007) will sit in front of.

## 19. References (official)

- **Kubernetes docs / API reference** — <https://kubernetes.io/docs/reference/>
- **Kubernetes concepts** — <https://kubernetes.io/docs/concepts/>
- **kind (local clusters)** — <https://kind.sigs.k8s.io/>
- **Pod Security Standards** — <https://kubernetes.io/docs/concepts/security/pod-security-standards/>
- **Encrypting Secrets at rest** — <https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/>

## 20. Revision notes (also `revisions/m2.md`)

- Deployment→ReplicaSet→Pod; Service = stable VIP + selector; Ingress = L7.
- Config/Secret out of images; Secret = base64 (encrypt + RBAC).
- CoreDNS service discovery: `svc.ns.svc.cluster.local`.
- Probes: readiness gates traffic, liveness restarts; requests/limits for scheduling+OOM.
- Scaling: manual `scale`, HPA on metrics, cluster autoscaler for nodes.
- Rolling update + rollback via ReplicaSets; declarative + idempotent manifests.

---

## Recommended target level

**Intermediate** (`learning_plan.md` L261, `init.md` L287/L889). Depth: enough to *deploy, expose, config, scale, and debug* workloads — not to administer clusters. K8s administration is explicitly NOT a deep-dive goal (`learning_plan.md` L779).

## Completion criteria (Week 5)

- [ ] C1–C6 met.
- [ ] Exercises E1–E4 pass.
- [ ] Week-5 quiz ≥ 80%.
- [ ] M1 API runs HA on a local cluster with config/secrets/probes/HPA.
