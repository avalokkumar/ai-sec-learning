# M2 Platform Engineering — Milestone Assessment (Gate to M3)

> Pass to unlock M3 (SIEM & Observability). Design + implementation + troubleshooting.
> Time budget: ~one W8 buffer day. Self-scored with the rubric.

## Part A — Written / Design (30 pts)

1. **(12)** Diagram the full path of an external, authenticated, rate-limited request: client → gateway → mesh → K8s Service → Pod. Label where authn, rate limiting, mTLS, routing, scaling, and observability occur.
2. **(10)** Design "expose a new secure vendor integration" as a **self-service platform capability**: golden path (repo→CI→manifests→gateway route→mesh→observability) + security guardrails.
3. **(8)** Explain gateway vs mesh vs reverse proxy: which cross-cutting concern goes where, and why keep authz in services despite gateway authn.

## Part B — Implementation (40 pts)

Deliver `projects/m2-gateway-policy-lab/` meeting:

| Requirement | Pts | Check |
| ----------- | --- | ----- |
| M1 API containerized + deployed to kind (Deployment+Service) | 6 | `kubectl get` + reachable |
| ConfigMap + Secret injected; probes + resource limits | 6 | describe shows probes/limits; config from CM |
| HPA scales under load | 5 | replicas grow then shrink |
| Gateway (Kong/APISIX) routes `/v1/incidents` to the backend | 6 | request through gateway works |
| Gateway JWT auth (401 on bad token) | 6 | invalid token rejected at edge |
| Gateway per-consumer rate limiting (429 + Retry-After) | 5 | burst test transcript |
| Request transformer (strip trust header, inject correlation id) | 4 | headers verified |
| Second vendor upstream transformed to canonical `/v1/incidents` | 6 | both vendors under one contract |

## Part C — Troubleshooting (30 pts)

1. **(10)** Pods `Running` but Service 503s intermittently. Root cause + fix. *(Expect: readiness probe / endpoints / selector.)*
2. **(10)** Adding the rate-limit plugin makes every request 500. Root cause + fix. *(Expect: Redis policy store unreachable → connectivity or `local` policy.)*
3. **(10)** East-west calls between two services are plaintext despite a mesh being installed. Root cause + fix. *(Expect: mTLS mode not STRICT / sidecar not injected in namespace.)*

## Scoring rubric

| Total | Verdict |
| ----- | ------- |
| 85–100 | Advanced — proceed to M3 confidently |
| 70–84 | Intermediate — proceed; revisit weak areas in W16 |
| 55–69 | Basic — repeat weak weeks using buffer days |
| < 55 | Restart M2 topics focusing on failures |

## Completion checklist

- [ ] Part A design doc in `projects/m2-gateway-policy-lab/docs/`.
- [ ] Part B lab passes all checks.
- [ ] Part C root-cause writeups complete.
- [ ] W8 monthly revision (`revisions/w8-monthly.md`) done.
- [ ] `progress-tracker.md` M2 gate marked passed.
