# Implementation Plan — Feature 005: Kubernetes

> **Week:** W5 · **Milestone:** M2 Platform Engineering · **Target level:** Intermediate
> **Feature spec:** `features/feature-005-kubernetes.md` · **Source:** `learning_plan.md` L253–L276; `init.md` L287,L889
> **Prereqs:** 004 · **Feeds:** 006 (platform eng), 014 (K8s logs) · **Planning only.**

## Objectives

- Deliver the W5 module: Pods, Services, Deployments, ConfigMaps, Secrets, networking, scaling, service discovery.
- Provide the deployment substrate for the M2 gateway/policy lab.

## Tasks (topic → work unit)

- [x] **IMP-005-1** Workloads: Pods, Deployments, ReplicaSets — feature §5. **(Medium)**
- [x] **IMP-005-2** Services + networking + service discovery + DNS — feature §5/§6. **(Medium)**
- [x] **IMP-005-3** Config: ConfigMaps + Secrets — feature §5. **(Low)**
- [x] **IMP-005-4** Scaling (HPA) + health/readiness — feature §5/§12. **(Medium)**
- [x] **IMP-005-5** Exercises + quiz W5 + revision; project increment (deploy client/gateway). **(Medium)**

> All `DONE`.

## Deliverables

- Feature §§1–20; W5 exercise/quiz slice; K8s manifests for the project.

## Dependencies

```mermaid
flowchart LR
    F004[004 Linux/Net] --> F005[005 K8s]
    F005 --> F006[006 Platform Eng]
    F005 --> F014[014 K8s logs]
```

## Constraints

- Intermediate (per source); OSS (kind/minikube). Mesh/gateway depth is 006/007.

## Risks

- **R-breadth:** K8s is huge. Mitigate: scope to the eight listed primitives; defer operators/CRDs.

## Weekly execution (daily mapping)

| Day | Focus |
| --- | ----- |
| D1 | Pods/Deployments |
| D2 | Services + discovery |
| D3 | ConfigMaps/Secrets |
| D4 | Scaling + health |
| D5–7 | Deploy project + quiz + revision |

## Acceptance criteria

- All source primitives covered + cited; a workload deploys + scales + is discoverable in a local cluster.

## Validation strategy

- Template conformance; citations to L253–L276; manifests apply cleanly to kind/minikube.

## Documentation requirements

- §19 refs (Kubernetes docs); `index.md` row.

## Testing / review / QA

- Manifests validated (`kubectl apply --dry-run`); review vs checklist.

## Completion criteria

- W5 feature + slice + deploy increment validated. **MET.**

## Future integration considerations

- Runtime for the gateway (007), audit/K8s-log integrations (014), and capstone deployment topology.
