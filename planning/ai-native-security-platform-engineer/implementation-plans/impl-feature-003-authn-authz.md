# Implementation Plan — Feature 003: Authentication & Authorization

> **Week:** W3 · **Milestone:** M1 Foundations · **Target level:** Advanced
> **Feature spec:** `features/feature-003-authn-authz.md` · **Source:** `learning_plan.md` L187–L215; `init.md` L634–L687
> **Prereqs:** 001 · **Feeds:** 018 (MCP auth), 021 (security engineering) · **Planning only.**

## Objectives

- Deliver the W3 module: OAuth2, OIDC, JWT, API keys, mTLS, RBAC, ABAC, Zero Trust, secrets.
- Add authenticated + authorized calls to the M1 client; establish the security vocabulary reused in M5/M6.

## Tasks (topic → work unit)

- [x] **IMP-003-1** OAuth2 grants + OIDC + JWT structure/validation — feature §5. **(Medium)**
- [x] **IMP-003-2** API keys + mTLS mutual authentication — feature §5. **(Medium)**
- [x] **IMP-003-3** RBAC vs ABAC authorization models — feature §5. **(Medium)**
- [x] **IMP-003-4** Zero Trust principles (verify explicitly, least privilege) — feature §5. **(Medium)**
- [x] **IMP-003-5** Secrets handling basics (no plaintext, rotation intro) — feature §11. **(Low)**
- [x] **IMP-003-6** Exercises + quiz W3 + revision; project increment (client auth). **(Medium)**

> All `DONE`.

## Deliverables

- Feature §§1–20; W3 exercise/quiz slice; client OAuth2/JWT + secret-handling increment.

## Dependencies

```mermaid
flowchart LR
    F001[001 HTTP] --> F003[003 AuthN/Z]
    F003 --> F018[018 MCP auth]
    F003 --> F021[021 Security eng]
```

## Constraints

- Advanced; source topics only. Deep secrets tooling (Vault/KMS/OPA) is 021's scope — 003 stays foundational.

## Risks

- **R-overlap:** duplicating 021. Mitigate: 003 = mechanisms; 021 = platform-wide threat/OWASP/policy.
- **R-security:** teaching insecure token handling. Mitigate: cite RFCs; validate signatures/claims.

## Weekly execution (daily mapping)

| Day | Focus |
| --- | ----- |
| D1 | OAuth2 grants |
| D2 | OIDC + JWT validation |
| D3 | API keys + mTLS |
| D4 | RBAC/ABAC |
| D5 | Zero Trust + secrets |
| D6–7 | Project auth increment + quiz + revision |

## Acceptance criteria

- All nine source topics covered + cited; JWT validation + least-privilege stated; secrets never in code.

## Validation strategy

- Template conformance; citations to L187–L215 / `init.md` L634–L687; client auth increment runs.

## Documentation requirements

- §19 refs (RFC 6749/6750/7519/8705, OIDC Core, NIST 800-207); `index.md` row.

## Testing / review / QA

- Token validation unit-checked; negative tests (expired/invalid) pass; review vs checklist.

## Completion criteria

- W3 feature + slice + auth increment validated. **MET.**

## Future integration considerations

- Directly underpins MCP authentication (018), security engineering (021), and the capstone's OIDC/OPA/Vault layer.
