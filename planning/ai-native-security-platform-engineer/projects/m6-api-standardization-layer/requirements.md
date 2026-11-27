# M6 Project — Requirements

> Traceable to `learning_plan.md` L638–L723 + `assessments/m6-security-integration.md` Part B.

## Functional

| # | Requirement | Source |
| - | ----------- | ------ |
| FR1 | Unified `Alert`/`Ticket` contract (OpenAPI) + canonical schema | feature-022 §5.1–5.2 |
| FR2 | ≥3 vendor adapters (CrowdStrike, Splunk, ServiceNow) → unified model | feature-022 §5.3 |
| FR3 | Explicit severity/enum mapping per vendor → one canonical enum | feature-022 §5.3 |
| FR4 | Bidirectional transform + input/output validation | feature-022 §5.3 |
| FR5 | Compatibility checker + versioning policy (N/N-1) | feature-022 §5.4–5.5 |
| FR6 | Onboard a new vendor via adapter template (no core changes) | feature-022 §5.6 |
| FR7 | Expose as a discoverable platform capability + registry | feature-023 §5.1–5.2 |
| FR8 | Architecture doc + ADRs + C4 diagrams | feature-024 §5.5 |

## Non-functional / security

| # | Requirement |
| - | ----------- |
| NFR1 | OIDC authn; deny unauthenticated (fail closed). |
| NFR2 | Per-object authorization (stop BOLA) via OPA/Rego; deny by default. |
| NFR3 | Per-vendor secrets from Vault/KMS (dynamic + rotated); none in code/logs. |
| NFR4 | Every request audited (actor, capability, object, decision) → SIEM. |
| NFR5 | Raw vendor payload preserved (fidelity); tenant isolation (no data bleed). |
| NFR6 | Scalability/reliability/perf: stateless, cache, async, circuit breaker, SLOs. |

## Out of scope (per source)

- Full production hosting of every named vendor (`init.md` L125–L139) — implement 3–4 real-shaped adapters.
- The complete Unified Security Platform build → W25–26 **capstone** (`init.md` L1012).
