# Per-Feature Implementation Plans — Index

> One implementation plan per feature spec in `../features/`. **Planning only — no learning materials, code, or projects implemented here.**
> Companion to the ecosystem-wide `../implementation_plan.md` and `../implementation-analysis.md`.
> Each plan follows the fixed module template: Objectives · Tasks · Deliverables · Dependencies · Constraints · Risks · Weekly (daily) execution · Acceptance Criteria · Validation Strategy · Documentation Requirements · Testing/Review/QA · Completion Criteria · Future Integration.

## Coverage (feature → plan)

| Feature | Week | Milestone | Level | Plan file | Status |
| ------- | ---- | --------- | ----- | --------- | ------ |
| 001 HTTP/REST foundations | W1 | M1 | Advanced | `impl-feature-001-http-rest-foundations.md` | DONE |
| 002 API engineering | W2 | M1 | Advanced | `impl-feature-002-api-engineering.md` | DONE |
| 003 AuthN/AuthZ | W3 | M1 | Advanced | `impl-feature-003-authn-authz.md` | DONE |
| 004 Linux/networking/distsys | W4 | M1 | Advanced | `impl-feature-004-linux-networking-distsys.md` | DONE |
| 005 Kubernetes | W5 | M2 | Intermediate | `impl-feature-005-kubernetes.md` | DONE |
| 006 Platform engineering | W6 | M2 | Advanced | `impl-feature-006-platform-engineering.md` | DONE |
| 007 API gateways | W7 | M2 | Advanced | `impl-feature-007-api-gateways.md` | DONE |
| 008 SIEM fundamentals | W9 | M3 | Advanced | `impl-feature-008-siem-fundamentals.md` | DONE |
| 009 Log analytics | W10 | M3 | Advanced | `impl-feature-009-log-analytics.md` | DONE |
| 010 OpenTelemetry | W11 | M3 | Advanced | `impl-feature-010-opentelemetry.md` | DONE |
| 011 Observability platforms | W12 | M3 | Advanced | `impl-feature-011-observability-platforms.md` | DONE |
| 012 Kafka | W13 | M4 | Advanced | `impl-feature-012-kafka.md` | DONE |
| 013 Data pipelines | W14 | M4 | Advanced | `impl-feature-013-data-pipelines.md` | DONE |
| 014 SIEM integrations | W15 | M4 | Intermediate | `impl-feature-014-siem-integrations.md` | DONE |
| 017 MCP fundamentals | W17 | M5 | Advanced | `impl-feature-017-mcp-fundamentals.md` | DONE |
| 018 MCP implementations | W18 | M5 | Advanced | `impl-feature-018-mcp-implementations.md` | DONE |
| 019 AI agents | W19 | M5 | Intermediate | `impl-feature-019-ai-agents.md` | DONE |
| 020 Agentic systems | W20 | M5 | Intermediate | `impl-feature-020-agentic-systems.md` | DONE |
| 021 Security engineering | W21 | M6 | Advanced | `impl-feature-021-security-engineering.md` | DONE |
| 022 API standardization | W22 | M6 | Advanced | `impl-feature-022-api-standardization.md` | DONE |
| 023 Unified platform design | W23 | M6 | Advanced | `impl-feature-023-unified-platform-design.md` | DONE |
| 024 Architecture design | W24 | M6 | Advanced (A8) | `impl-feature-024-architecture-design.md` | DONE |
| 025 Final revision + capstone | W25–26 | Final | Revision | *(pending — feature-025 not yet generated)* | PENDING |

> **Numbering:** 015–016 intentionally unused (W16 is a revision week; see `../index.md`). Feature# = week# from M5 on.
> **W8/W16** are monthly-revision weeks (no feature) — covered by `../revisions/w8-monthly.md`, `../revisions/w16-monthly.md`.
> **feature-025** plan will be added when the final-revision feature is generated (Phase-8 of `../implementation_plan.md`).

## Conventions (all plans)

- Tasks use `IMP-<feature>-<n>` IDs; `[x]` = already delivered (feature generated); `[ ]` in the ecosystem plan = remaining.
- Every topic in the source (`../../../docs/learning_plan.md` + `init.md`) maps to a task; no un-cited scope (fidelity gate C1).
- Reuse over rebuild (DRY): shared artifacts — canonical schema (009→013→022), MCP authz (018→023), gateway (007→capstone) — are referenced, not duplicated.

## Self-review

- **Coverage:** every existing feature (001–014, 017–024) has a plan; 025 flagged pending. ✅
- **No scope creep:** tasks derive only from the feature's source topics. ✅
- **Dependencies:** each plan lists prereqs/feeds + a mermaid graph consistent with `../index.md`. ✅
- **No duplication:** overlaps (002↔022, 003↔021, 009↔013) explicitly delimited in each plan's Risks. ✅
