# TODO — M2 Gateway Policy Lab

## Week 5 — Kubernetes

- [ ] `kind create cluster`; load `incidents-api:1.0.0` image (E1)
- [ ] `k8s/deployment.yaml` + `k8s/service.yaml` (F1) (E2)
- [ ] `k8s/configmap.yaml` + `k8s/secret.yaml`; inject as env (F2)
- [ ] Add probes + requests/limits (F3) (E3)
- [ ] `k8s/hpa.yaml`; load-test to trigger scale (F4) (E4)

## Week 6 — Platform (optional stretch)

- [ ] Install mesh; `mesh/peer-authentication.yaml` STRICT mTLS (S1) (E5)
- [ ] `mesh/virtualservice.yaml` 90/10 canary (S2) (E6)
- [ ] Golden-path checklist in `docs/` (E7)

## Week 7 — Gateway

- [ ] Install Kong/APISIX; `gateway/kong.yaml` route `/v1/incidents` (F5) (E8)
- [ ] JWT plugin → 401 on bad token (F6) (E9)
- [ ] rate-limiting plugin → 429 + Retry-After (F7) (E9)
- [ ] request-transformer: strip `X-User-Id`, inject `X-Correlation-Id` (F8) (E10)
- [ ] vendor mock upstream + transform to canonical (F9) (E11)

## Assessment prep

- [ ] `scripts/validate.sh` passes (config presence check)
- [ ] Evidence in `examples/` (kubectl + curl transcripts)
- [ ] Design doc in `docs/` (Part A)
- [ ] Troubleshooting writeups (Part C)
- [ ] Update `../../progress-tracker.md`
