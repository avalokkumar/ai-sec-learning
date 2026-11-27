# M6 Security & Integration — Exercises (Weeks 21–24)

> Acceptance-checked, hands-on. Build in `projects/m6-api-standardization-layer/` (feeds the W25–26 capstone).
> Tags: (F)oundation (B)asic (I)ntermediate (A)dvanced. OSS-first (OPA, Vault/KMS-compatible, OpenAPI, Kafka/Redis).

## Week 21 — Security Engineering

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E1 | Threat-model the SIEM MCP + agent (DFD + STRIDE + mitigations) | A | Each element has threats + mitigations + residual risk |
| E2 | Write OPA/Rego policies for per-tool authz; test allow/deny | A | Deny for missing scope/approval; allow for valid |
| E3 | Move all secrets to Vault/KMS (dynamic + rotation) | A | No secrets in code/logs; creds short-lived |
| E4 | Map OWASP API + LLM Top 10 to concrete controls | I | Each risk → a control in the project |

## Week 22 — API Standardization

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E5 | Define a unified `Alert` contract (OpenAPI) + canonical schema | A | Contract validates; schema documented |
| E6 | Write adapters for 3 vendors → unified model (+ severity mapping) | A | All 3 map to same shape; enums normalized |
| E7 | Implement compatibility checker + versioning policy | A | Removing/renaming flagged breaking; additive OK |
| E8 | Onboard a 4th vendor via the adapter template (no core changes) | I | New adapter only; core untouched |

## Week 23 — Unified Platform Design

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E9 | Draw the full platform stack + cross-cutting security/observability | I | Users→agents→MCP→std APIs→gateway→SIEM/tools |
| E10 | Define a capability registry (3 capabilities) | I | Contract, providers, MCP tools, security, SLO each |
| E11 | Design a golden path to onboard a new integration end to end | I | Repeatable steps + guardrails documented |

## Week 24 — Architecture Design

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E12 | Write the platform system-design doc (components, data flow, trade-offs) | A | Quality attributes + trade-offs explicit |
| E13 | Write 3 ADRs + a C4 diagram set | I | Context→decision→consequences each; diagrams current |
| E14 | Design scalability + reliability + performance for one capability | A | Stateless/partition/cache/async + SLOs + circuit breaker |

## Definition of "done"

- Standardization layer + security layer code committed; evidence (OPA deny, adapter mappings, compat report, ADRs) in `examples/`.
- Every capability authenticated + authorized + observed; secrets in Vault; no plaintext.
- One-line reflection per exercise in project `notes.md`.
