# M6 Security & Integration — Milestone Assessment (Gate to Capstone)

> Pass to unlock the W25–26 capstone (Unified Security Platform + AI Security Agents).
> Design-heavy (this milestone is architecture + integration). Self-scored with the rubric.

## Part A — Written / Design (40 pts)

1. **(12)** **Threat model** the full platform (users→agents→MCP→standardized APIs→gateway→SIEM/tools): DFD + trust boundaries + STRIDE per boundary + mitigations + residual risk. Include OWASP API + LLM Top 10 mapping.
2. **(12)** Design the **API standardization layer**: unified contract(s), adapter/anti-corruption-layer pattern, transformation + validation, and a compatibility + versioning policy for hundreds of integrations.
3. **(8)** Design the **unified platform**: capabilities + API abstractions + how security/MCP/SIEM/observability integrate as cross-cutting concerns; include a capability registry.
4. **(8)** Produce an **architecture doc + 3 ADRs + a C4 diagram set** covering scalability, reliability, and performance with SLOs.

## Part B — Implementation (35 pts)

Deliver `projects/m6-api-standardization-layer/` meeting:

| Requirement | Pts | Check |
| ----------- | --- | ----- |
| Unified `Alert`/`Ticket` contract + canonical schema | 5 | contract validates; documented |
| ≥3 vendor adapters → unified model (severity enum mapping) | 7 | all map to same shape; enums normalized |
| Bidirectional transform + input/output validation | 5 | invalid rejected; raw preserved under namespace |
| Compatibility checker + versioning policy | 5 | remove/rename/retype = breaking; additive OK |
| OPA/Rego authz + OIDC authn on the unified API | 6 | unscoped denied; per-object authz (BOLA) enforced |
| Secrets in Vault/KMS (dynamic + rotation); none in code/logs | 4 | no plaintext secrets anywhere |
| Capability registry + OTel instrumentation + SLOs | 3 | capabilities discoverable + observed |

## Part C — Troubleshooting (25 pts)

1. **(9)** A consumer breaks after a vendor renamed a field. Root cause + fix. *(Expect: no compat check → contract-first + compat checker in CI + versioning + adapter absorbs rename.)*
2. **(8)** An agent read another tenant's alerts through the unified API. Root cause + fix. *(Expect: BOLA → per-object authz via OPA, tenant scoping, deny-by-default.)*
3. **(8)** Under a 10x ingestion spike the alerts capability breaches its p99 SLO. Root cause + fix. *(Expect: sync bottleneck → Kafka async + partitioning + autoscale + cache + circuit-break flaky vendors + backpressure.)*

## Scoring rubric

| Total | Verdict |
| ----- | ------- |
| 85–100 | Advanced — proceed to capstone confidently |
| 70–84 | Intermediate — proceed; revisit weak areas |
| 55–69 | Basic — repeat weak weeks using buffer days |
| < 55 | Restart M6 topics focusing on failures |

## Completion checklist

- [ ] Part A design docs (threat model, standardization, platform, architecture+ADRs) in `projects/m6-api-standardization-layer/docs/`.
- [ ] Part B layer passes all checks; `pytest tests/` green.
- [ ] Part C root-cause writeups complete.
- [ ] No plaintext secrets; per-object authz (BOLA) verified; OPA deny sample saved.
- [ ] `progress-tracker.md` M6 gate marked passed — ready for the capstone.
