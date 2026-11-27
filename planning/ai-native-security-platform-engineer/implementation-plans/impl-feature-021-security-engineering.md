# Implementation Plan — Feature 021: Security Engineering

> **Week:** W21 · **Milestone:** M6 Security & Integration · **Target level:** Advanced
> **Feature spec:** `features/feature-021-security-engineering.md` · **Source:** `learning_plan.md` L638–L656; `init.md` L634–L687
> **Prereqs:** 003, 018, 020 · **Feeds:** 022, 023, capstone · **Planning only.**
> **Milestone project:** `projects/m6-api-standardization-layer/` (security layer)

## Objectives

- Deliver the W21 module: OWASP (Web/API/LLM), API security, threat modelling, zero trust, secrets management, platform security.
- Add the security layer (OIDC + OPA + Vault + audit) to the M6 project.

## Tasks (topic → work unit)

- [x] **IMP-021-1** OWASP Top 10 (Web/API/LLM) mapping — feature §5. **(Medium)**
- [x] **IMP-021-2** API security (BOLA/BFLA, resource consumption) — feature §5. **(Medium)**
- [x] **IMP-021-3** Threat modelling (STRIDE + DFD) — feature §5. **(High)**
- [x] **IMP-021-4** Zero trust (mTLS, least privilege, verify explicitly) — feature §5. **(Medium)**
- [x] **IMP-021-5** Secrets management (Vault/KMS dynamic + rotation) — feature §5. **(Medium)**
- [x] **IMP-021-6** Platform security (OPA policy-as-code, defense-in-depth) — feature §5/§6. **(High)**
- [x] **IMP-021-7** Exercises + quiz W21 + revision; project increment (security layer). **(High)**

> All `DONE`.

## Deliverables

- Feature §§1–20; W21 exercise/quiz slice; project OIDC + OPA + Vault + audit layer.

## Dependencies

```mermaid
flowchart LR
    F003 & F018 & F020 --> F021[021 Security Eng]
    F021 --> F022[022 Standardization]
    F021 --> F023[023 Unified Platform]
    F021 --> CAP[Capstone]
```

## Constraints

- Advanced; source topics only; OSS (OPA, Vault/KMS-compatible, Keycloak). Builds on 003 — no re-teaching mechanisms.

## Risks

- **R-BOLA:** object-level authz missed. Mitigate: per-object authz enforced + tested in the project.

## Weekly execution (daily mapping)

| Day | Focus |
| --- | ----- |
| D1 | OWASP (Web/API/LLM) |
| D2 | API security (BOLA/BFLA) |
| D3 | Threat modelling (STRIDE) |
| D4 | Zero trust |
| D5 | Secrets + platform security (OPA) |
| D6–7 | Security-layer increment + quiz + revision |

## Acceptance criteria

- All six source topics covered + cited; threat model + STRIDE produced; OPA denies unscoped; secrets in Vault.

## Validation strategy

- Template conformance; citations to L638–L656 / `init.md` L634–L687; OPA deny + BOLA test evidence.

## Documentation requirements

- §19 refs (OWASP API/LLM Top 10, NIST 800-207, OPA, Vault); `index.md` row; project threat model.

## Testing / review / QA

- Authz allow/deny tests; secret-scan (no plaintext); threat-model review.

## Completion criteria

- W21 feature + slice + security-layer increment validated. **MET.**

## Future integration considerations

- The security platform is the cross-cutting capability inherited by the unified platform (023) and capstone.
