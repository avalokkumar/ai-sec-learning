# M2 Platform Engineering — Quizzes (Weeks 5–7)

> Levels: Foundation → Advanced. Answers in `m2-platform-answers.md`. Tag format: `(Level · Type)`.

## Week 5 quiz — Kubernetes

1. **(F · MCQ)** Smallest deployable unit in K8s? (a)Container (b)Pod (c)Node (d)Service
2. **(I · MCQ)** Internal-only virtual IP Service type? (a)NodePort (b)LoadBalancer (c)ClusterIP (d)ExternalName
3. **(I · Conceptual)** Why deploy a Deployment rather than a bare Pod?
4. **(B · Conceptual)** Liveness vs readiness probe — what does each control?
5. **(I · Debugging)** Pods are `Running` but the Service 503s intermittently — what's the likely misconfig?
6. **(A · Scenario)** Write manifests to run the M1 API HA with config, secrets, probes, and autoscaling.

## Week 6 quiz — Platform Engineering

1. **(F · MCQ)** A sidecar runs… (a)on a separate node (b)in the same Pod as the app (c)as a CRD (d)in etcd
2. **(I · MCQ)** Best solved east-west by a mesh (not the edge gateway)? (a)public TLS (b)service-to-service mTLS (c)DNS (d)image builds
3. **(B · Conceptual)** What is a "golden path" and why guardrails over gates?
4. **(A · Conceptual)** Argue for pushing mTLS/retries into a mesh vs an in-app library.
5. **(I · Conceptual)** Name three platform capabilities and their building blocks.
6. **(A · Scenario)** Design the capabilities to offer "secure standardized vendor APIs + MCP tools" as self-service.

## Week 7 quiz — API Gateways

1. **(F · MCQ)** A gateway primarily handles which traffic? (a)east-west (b)north-south (c)storage (d)none
2. **(I · MCQ)** Where should a JWT first be validated to protect backends? (a)each service only (b)the gateway (c)the DB (d)client-side
3. **(I · Conceptual)** Why keep authorization in services even with gateway authn?
4. **(I · Debugging)** After adding a rate-limit plugin, all requests 500. Likely cause?
5. **(B · Conceptual)** Gateway vs reverse proxy vs mesh — one distinguishing responsibility each.
6. **(A · Scenario)** Route+plugin design to expose two vendor incident APIs as one `/v1/incidents`.

## Milestone quiz (M2 architecture-level)

1. **(A · Architecture)** Diagram a request from an external client through gateway → mesh → K8s Service → Pod, labeling where authn, rate limiting, mTLS, routing, and scaling occur.
2. **(A · Design)** You must add "expose a new secure vendor integration" as a self-service platform capability. Describe the golden path (repo→CI→manifests→gateway route→mesh→observability) and the security guardrails.

## Scoring

- Pass threshold per week: **80%**.
- Milestone quiz assessed qualitatively in `assessments/m2-platform.md`.
