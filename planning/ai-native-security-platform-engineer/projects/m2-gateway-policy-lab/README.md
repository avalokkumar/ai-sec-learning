# M2 Project — Gateway Policy Lab

> **Milestone:** M2 Platform Engineering · **Type:** template with intentional TODOs. You complete it.
> Builds directly on the M1 `unified-api-client` (reuse that API image).

## Goal

Put the M1 Incidents API on Kubernetes and front it with an **API gateway** enforcing routing, JWT auth, rate limiting, and request transformation — then add a **second vendor-shaped upstream** normalized to the same canonical contract. This is a hands-on model of the capstone's "API Gateway + Standardization Layer" (`docs/init.md` L22–L28, L1008).

```mermaid
flowchart LR
    Client --> GW[API Gateway<br/>route + JWT + rate limit + transform]
    GW --> V1[incidents-api canonical]
    GW --> VEN[vendor-adapter -> canonical]
    V1 & VEN --> K8s[(kind cluster)]
    Mesh[optional: mesh mTLS] -.-> K8s
```

## Scope (W5→W7)

| Week | Add |
| ---- | --- |
| W5 | K8s: Deployment/Service/ConfigMap/Secret/probes/limits/HPA for the M1 API |
| W6 | (Optional) mesh with strict mTLS + a 90/10 canary; golden-path checklist |
| W7 | Gateway: routing + JWT + rate limit + transform; second vendor upstream → canonical |

## Layout

```text
m2-gateway-policy-lab/
├── README.md            # this file
├── requirements.md      # functional + non-functional requirements
├── architecture.md      # design + diagrams + decisions
├── TODO.md              # the checklist (your work)
├── notes.md             # running notes / reflections
├── k8s/                 # manifests (stubs with TODOs)
├── gateway/             # Kong/APISIX declarative config (stubs)
├── mesh/                # optional Istio/Linkerd policies (stubs)
├── examples/            # curl transcripts, kubectl output (evidence)
└── docs/                # your M2 design doc for the assessment
```

## Prereqs

- Docker + `kind` (or minikube/k3d), `kubectl`, and a gateway (Kong or APISIX).
- The M1 API image (`incidents-api:1.0.0`) from the M1 project.

## Done when

All checks in `../../assessments/m2-platform.md` Part B pass and `TODO.md` is complete.

## Ground rules

- Config-as-code: manifests + gateway config are versioned and reviewable (no click-ops).
- Prefer OSS (kind, Kong OSS/APISIX, Linkerd/Istio) — no paid tiers needed.
- Keep the gateway thin (policy + routing), backends thin (business logic).
