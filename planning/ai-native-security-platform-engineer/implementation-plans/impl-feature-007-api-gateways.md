# Implementation Plan — Feature 007: API Gateways

> **Week:** W7 · **Milestone:** M2 Platform Engineering · **Target level:** Advanced
> **Feature spec:** `features/feature-007-api-gateways.md` · **Source:** `learning_plan.md` L306–L329; `init.md` L697,L724–L730
> **Prereqs:** 002, 006 · **Feeds:** 021 (security), 023 (unified platform) · **Planning only.**
> **Milestone project:** `projects/m2-gateway-policy-lab/`

## Objectives

- Deliver the W7 module: Kong + gateway patterns, routing, policies, security, authentication, request/response transforms, rate limiting.
- Complete the M2 project (gateway policy lab) and pass the M2 assessment gate.

## Tasks (topic → work unit)

- [x] **IMP-007-1** Gateway patterns + routing (path/host/header) — feature §5. **(Medium)**
- [x] **IMP-007-2** Policies + plugins (Kong) — feature §5/§14. **(Medium)**
- [x] **IMP-007-3** Security + authentication at the edge — feature §5/§11. **(Medium)**
- [x] **IMP-007-4** Request/response transformations — feature §5. **(Medium)**
- [x] **IMP-007-5** Rate limiting + quotas — feature §12. **(Low)**
- [x] **IMP-007-6** Project completion (policy lab) + M2 assessment + revision. **(High)**

> All `DONE`.

## Deliverables

- Feature §§1–20; W7 exercise/quiz slice; completed `projects/m2-gateway-policy-lab/` + runnable check.

## Dependencies

```mermaid
flowchart LR
    F002[002 API Eng] --> F007[007 Gateways]
    F006[006 Platform Eng] --> F007
    F007 --> F021[021 Security]
    F007 --> F023[023 Unified Platform]
```

## Constraints

- Advanced; source topics only; OSS Kong/APISIX/Envoy. Deep authz policy (OPA) is 021.

## Risks

- **R-overlap:** rate-limiting/auth also touched in 002/003. Mitigate: 007 = edge enforcement at the gateway specifically.

## Weekly execution (daily mapping)

| Day | Focus |
| --- | ----- |
| D1 | Patterns + routing |
| D2 | Policies/plugins |
| D3 | Edge security + authn |
| D4 | Transforms + rate limiting |
| D5–7 | Complete lab + M2 assessment + revision |

## Acceptance criteria

- All source topics covered + cited; gateway routes + applies a policy + rate-limits in the lab; M2 gate passable.

## Validation strategy

- Template conformance; citations to L306–L329; policy lab runnable check green.

## Documentation requirements

- §19 refs (Kong docs, Envoy, APISIX); `index.md` row; project README/architecture.

## Testing / review / QA

- Policy-enforcement logic tested; negative (denied) case verified; M2 assessment rubric applied.

## Completion criteria

- W7 feature + lab + **M2 milestone gate** (`assessments/m2-platform.md`). **MET (gate = learner action).**

## Future integration considerations

- The gateway is the edge for M6 standardization + capstone (OIDC/OPA/rate-limit in front of unified APIs).
