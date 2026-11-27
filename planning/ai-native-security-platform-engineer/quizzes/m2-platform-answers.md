# M2 Platform Engineering — Answer Key

> Attempt `m2-platform.md` first. Rationale included.

## Week 5 — Kubernetes

1. **b) Pod.**
2. **c) ClusterIP.**
3. Deployment manages ReplicaSets → self-healing, rolling updates, rollback; bare Pods aren't recreated on failure.
4. Liveness = restart a hung/dead container; readiness = gate whether the Pod receives Service traffic.
5. Likely **readiness probe** missing/misconfigured (traffic sent to not-ready Pods) or probe path wrong; also check endpoints/selector match.
6. Should include: Deployment (replicas≥2), Service, ConfigMap + Secret via envFrom, readiness+liveness probes, requests/limits, and an HPA on CPU. (See feature-005 §14.)

## Week 6 — Platform Engineering

1. **b) in the same Pod as the app.**
2. **b) service-to-service mTLS.**
3. Golden path = the supported, secure, easy default way to do something; guardrails (secure defaults + escape hatches) keep velocity while gates create bottlenecks.
4. Mesh/sidecar: language-agnostic, ops-controlled, change without redeploying app code, consistent across services; library: faster/local but per-language and drifts. For cross-cutting security like mTLS, the mesh wins on consistency.
5. e.g., run/scale → Kubernetes; edge routing/security → gateway; east-west mTLS/telemetry → mesh (any 3).
6. Should cover: gateway (authn/rate limit/transform), mesh (mTLS), contracts/schema registry + transformations, MCP server hosting + tool discovery, secrets (Vault), observability defaults, self-service templates.

## Week 7 — API Gateways

1. **b) north-south.**
2. **b) the gateway** (validate early to protect backends) — but keep authz in services too.
3. Defense in depth: the gateway can be bypassed (internal traffic), and object-/function-level authorization (BOLA/BFLA) is business-context-specific, so services must still enforce it.
4. Rate-limit plugin backed by **Redis** (policy: redis) but Redis is unreachable/misconfigured → plugin errors 500; fix connectivity or use `local` policy for the lab.
5. Gateway: API policies at the edge; reverse proxy: terminate+forward; mesh: east-west mTLS/telemetry/retries.
6. Two upstreams; per-vendor route + auth normalization + request/response transformer mapping each vendor payload to the canonical `Incident`; expose both under one `/v1/incidents` route with consistent rate limiting + error envelope.

## Milestone quiz

1. Diagram: Client → Gateway (authn: JWT; rate limit: 429) → Mesh sidecars (mTLS) → Service (ClusterIP LB) → Pod (readiness gates traffic; HPA scales) → response; observability taps at gateway + mesh.
2. Golden path answer should name: scaffolding template → repo+CI → K8s manifests (probes/limits) → gateway route + auth + rate limit + transform → mesh sidecar (mTLS) → OTel dashboards → secrets from Vault; guardrails = secure defaults, policy (OPA), least-privilege, contract/compat checks in CI.
