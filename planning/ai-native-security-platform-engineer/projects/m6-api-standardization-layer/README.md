# M6 Project — API Standardization Layer (+ Security)

> **Milestone:** M6 Security & Integration · **Type:** template with intentional TODOs. You complete it.
> Builds on M1–M5: turns heterogeneous integrations into **one unified API model**, secured by the M6 security platform. Directly serves the role's headline goal — *"Design standardized APIs for hundreds of integrations"* (`docs/init.md` L1024) — and feeds the W25–26 **capstone** (`init.md` L1008–L1012).

## Goal

Build the **standardization layer**: many vendor APIs (different auth/payloads/rate-limits/schemas/responses) → adapters → **unified contract** consumers code against once; hardened with OIDC + OPA (per-object authz) + Vault secrets + audit, exposed as a discoverable platform capability.

```mermaid
flowchart LR
    C[Consumers: agents/dashboards] --> U[Unified API - one contract]
    U --> ACL[Anti-corruption layer + registry]
    ACL --> A1[CrowdStrike] & A2[Splunk] & A3[ServiceNow]
    A1 & A2 & A3 --> XF[transform + validate + per-vendor auth/rate-limit]
    XF --> V[(Vendor APIs)]
    SEC[OIDC + OPA + Vault + audit] -.cross-cutting.- U
```

## Scope (W21→W24)

| Week | Add |
| ---- | --- |
| W21 | Security layer: OIDC authn, OPA per-object authz (BOLA), Vault secrets, audit→SIEM |
| W22 | Unified contract + 3+ vendor adapters + transform/validate + compat/versioning |
| W23 | Expose as a platform capability + capability registry (inherited security/observability) |
| W24 | Architecture doc + ADRs + C4 diagrams; scalability/reliability/perf (cache, async, circuit breaker, SLOs) |

## Layout

```text
m6-api-standardization-layer/
├── README.md · requirements.md · architecture.md · TODO.md · notes.md
├── src/            # unified_api.py (implemented + tested); security.py (stub)
├── tests/          # runnable check (unified mapping + severity enum + compat)
├── contracts/      # OpenAPI for the unified Alert/Ticket model (you add)
├── samples/        # sample vendor payloads per provider
├── examples/       # evidence (OPA deny, adapter mappings, compat report)
└── docs/           # M6 design docs: threat model, standardization, platform, architecture+ADRs
```

## Prereqs

- `python3` + `pytest`; OPA (policy-as-code); a Vault/KMS-compatible secrets store; OpenAPI tooling.
- Reuse M4 canonical-schema ideas + M5 SIEM MCP as a consumer of this layer.

## Runnable check (already passes)

```bash
python3 -m pytest tests/ -q     # 6 passed — unified mapping + severity enum + fidelity + compat
```

## Done when

All checks in `../../assessments/m6-security-integration.md` Part B pass and `TODO.md` is complete.

## Ground rules

- **Contract-first**: consumers depend only on the unified contract; adapters absorb vendor difference (ACL).
- **Evolve additively**; classify + version breaking changes; never break consumers silently.
- **Per-object authz** (stop BOLA); deny by default; secrets only from Vault (dynamic + rotated).
- **Preserve raw** vendor data for fidelity; normalize enums; one unified error model.
