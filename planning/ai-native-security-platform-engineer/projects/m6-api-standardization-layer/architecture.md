# M6 Project — Architecture

> How the standardization layer + security fit the platform. Depth: feature-021..024.

## Request path (consumer → vendor)

```mermaid
flowchart TD
    C[Consumer: agent / dashboard] --> GW[Gateway: OIDC authn + rate limit]
    GW --> U[Unified API - one contract, feature-022]
    U --> AZ[OPA: per-OBJECT authz - stop BOLA, deny by default]
    AZ --> ACL[Anti-corruption layer + capability registry]
    ACL --> AD{Vendor adapter}
    AD --> XF[transform + validate + severity map + per-vendor auth]
    XF --> CB[circuit breaker + cache + rate limit]
    CB --> V[(Vendor API)]
    XF --> VAULT[Vault: dynamic per-vendor secrets]
    U --> AUD[(Audit + OTel -> SIEM/Obs)]
```

## Layers

| Layer | Responsibility | Feature |
| ----- | -------------- | ------- |
| Unified API | One contract consumers depend on | feature-022 §5.1 |
| Anti-corruption layer | Keep vendor quirks out of the core | feature-022 §5.6 |
| Adapters | Map vendor payloads ↔ unified model | feature-022 §5.3 |
| Security (cross-cutting) | OIDC authn, OPA authz, Vault secrets, audit | feature-021 |
| Reliability (cross-cutting) | Circuit breaker, cache, async, SLOs | feature-024 |
| Observability (cross-cutting) | OTel traces/metrics per capability | feature-010/011 |

## Key decisions (see docs/ ADRs)

- **Contract-first + ACL:** consumers never see vendor models; onboarding = new adapter only.
- **Additive evolution + compat checker:** `classify_change()` gates breaking changes; version N/N-1.
- **Per-object authz (OPA):** deny by default; tenant-scoped — the top API risk (BOLA) is closed at the layer.
- **Dynamic secrets (Vault):** no static vendor creds; short-lived + rotated.

## Where M6 sits in the arc

`Foundations (M1) → Platform (M2) → SIEM/Obs (M3) → Data (M4) → MCP+Agents (M5) → **Security + Standardization + Unified Platform + Architecture (M6)** → Capstone (W25–26)`. This layer is the **API Standardization Layer** (`init.md` L1008) beneath the **Unified Security Platform** (L1012).
