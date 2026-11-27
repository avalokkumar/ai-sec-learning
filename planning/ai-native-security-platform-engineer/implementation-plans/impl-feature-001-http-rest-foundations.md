# Implementation Plan — Feature 001: HTTP / REST Foundations

> **Week:** W1 · **Milestone:** M1 Foundations · **Target level:** Advanced
> **Feature spec:** `features/feature-001-http-rest-foundations.md` · **Source:** `learning_plan.md` L120–L152; `init.md` L276–L291
> **Prereqs:** none (entry point) · **Feeds:** 002, 003, 004 · **Planning only — no materials implemented here.**

## Objectives

- Execute delivery of the W1 learning module covering HTTP, REST, JSON, YAML, networking basics, and the request lifecycle at Advanced level.
- Seed the M1 project (`projects/m1-unified-api-client/`) with the HTTP client foundation.
- Establish the citation + 20-section template baseline all later features inherit.

## Tasks (topic → work unit)

- [x] **IMP-001-1** HTTP semantics (methods, status codes, headers, content negotiation) — feature §5. **(Complexity: Low)**
- [x] **IMP-001-2** REST constraints (resources, statelessness, HATEOAS, idempotency) — feature §5. **(Low)**
- [x] **IMP-001-3** JSON + YAML modelling + serialization pitfalls — feature §5/§14. **(Low)**
- [x] **IMP-001-4** Networking + request lifecycle (DNS→TCP→TLS→HTTP round trip) — feature §6. **(Medium)**
- [x] **IMP-001-5** Exercises E-slice + quiz W1 + revision notes. **(Low)**
- [x] **IMP-001-6** Project increment: HTTP client scaffold (`projects/m1-unified-api-client/`). **(Medium)**

> All tasks `DONE` (feature generated). This plan documents delivery for traceability + re-generation.

## Deliverables

- `features/feature-001-*` (20 sections) · W1 slice of `exercises/m1-foundations.md` + `quizzes/m1-foundations.md` · project HTTP-client scaffold + runnable check.

## Dependencies

```mermaid
flowchart LR
    SRC[source docs] --> F001[Feature 001]
    F001 --> F002 & F003 & F004
    F001 --> PROJ[m1-unified-api-client scaffold]
```

## Constraints

- Advanced target; fidelity to source topics only; OSS/stdlib tooling (`requests`/`httpx`/curl).
- No auth depth here (defer to 003); no API-contract depth (defer to 002) — avoid scope creep.

## Risks

- **R-scope:** creeping into gRPC/GraphQL (belongs to 002). Mitigate: topic gate.
- **R-depth:** over-teaching networking (defer distsys to 004).

## Weekly execution (daily mapping)

| Day | Focus |
| --- | ----- |
| D1 | HTTP methods/status/headers |
| D2 | REST constraints + idempotency |
| D3 | JSON/YAML modelling |
| D4 | Request lifecycle DNS→TLS→HTTP |
| D5 | Exercises + quiz |
| D6–7 | Project scaffold + revision |

## Acceptance criteria

- Feature covers all six source topics with citations; W1 checkpoints C1..Cn defined; quiz ≥ 80% target set.

## Validation strategy

- Template conformance (20 sections); citations resolve to `learning_plan.md` L120–L152; project scaffold runs.

## Documentation requirements

- Feature §19 official refs (RFC 9110/9112, JSON/YAML specs); §20 revision notes; entry in `index.md`.

## Testing / review / QA

- Project runnable check (client util) green; peer/self review vs template checklist.

## Completion criteria

- W1 feature + exercises + quiz + project scaffold present and validated. **MET.**

## Future integration considerations

- HTTP client becomes the substrate for API-engineering (002), auth (003), and the unified client feeding M6 standardization.
