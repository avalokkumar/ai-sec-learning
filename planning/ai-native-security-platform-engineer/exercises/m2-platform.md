# M2 Platform Engineering — Exercises (Weeks 5–7)

> Acceptance-checked, hands-on. Build in `projects/m2-gateway-policy-lab/` (and reuse the M1 API image).
> Tags: (F)oundation (B)asic (I)ntermediate (A)dvanced.

## Week 5 — Kubernetes

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E1 | Containerize the M1 API; load image into `kind` | B | `kubectl run`/deploy pulls the local image |
| E2 | Deployment + Service + ConfigMap + Secret; reach the API in-cluster | I | `kubectl port-forward` → CRUD works; config from ConfigMap |
| E3 | Add readiness/liveness probes + resource requests/limits; break readiness | I | Bad readiness removes Pod from Service endpoints |
| E4 | Add an HPA; generate load to trigger scale-up | A | Replicas increase under CPU load, scale back after |

## Week 6 — Platform Engineering

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E5 | Install a mesh (Istio/Linkerd); enable strict mTLS | A | Traffic between two services is mTLS (verify via mesh dashboard/`istioctl`) |
| E6 | 90/10 canary split between M1 API v1 and v2 | I | ~10% of requests hit v2 (log/header proves it) |
| E7 | Write a "golden path" checklist for a new service | B | Doc lists defaults: repo, CI, manifests, route, sidecar, dashboards, secrets |

## Week 7 — API Gateways

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E8 | Run Kong/APISIX in front of the M1 API; route `/v1/incidents` | B | Requests through the gateway reach the backend |
| E9 | Add JWT auth + per-consumer rate limiting | I | Missing/invalid token → 401; burst → 429 + Retry-After |
| E10 | Request-transformer: strip client trust headers, inject correlation ID | I | `X-User-Id` from client removed; `X-Correlation-Id` added |
| E11 | Second vendor-shaped upstream transformed to canonical `/v1/incidents` | A | Both vendors served under one uniform contract |

## Week 8 — Revision activities (per `learning_plan.md` L337–L343)

| ID | Activity | Acceptance check |
| -- | -------- | ---------------- |
| R1 | Consolidate revision notes for W5–W7 | `revisions/m2.md` reviewed + personalized |
| R2 | Fill any missing topics from the catch-up log | catch-up table cleared |
| R3 | Hands-on: end-to-end demo (client → gateway → mesh → k8s API) | one recorded run |
| R4 | Documentation reading: skim Kong + Istio + K8s Gateway API docs | notes captured |

## Definition of "done"

- Evidence (kubectl output, gateway logs, curl transcripts) saved in the project `examples/`.
- One-line reflection per exercise in the project `notes.md`.
