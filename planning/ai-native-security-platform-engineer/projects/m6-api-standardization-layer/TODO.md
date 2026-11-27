# M6 Project — TODO (you complete these)

> Implemented for you (tested): `src/unified_api.py` — unified Alert model, 3 vendor
> adapters, explicit severity-enum mapping, raw-fidelity preservation, and the
> `classify_change` compatibility checker. Everything below is yours.

## Week 21 — Security engineering

- [ ] Threat-model the platform (DFD + STRIDE + mitigations) in `docs/threat-model.md`.
- [ ] Add OIDC authn at the gateway/unified API; reject unauthenticated (fail closed).
- [ ] Implement per-object authz with OPA/Rego (finish `security.py`); prove a BOLA denial.
- [ ] Move vendor creds to Vault/KMS (dynamic + rotation); prove none in code/logs.
- [ ] Audit every request (actor, capability, object, decision) → SIEM.

## Week 22 — API standardization

- [ ] Write the unified `Alert`/`Ticket` OpenAPI contract in `contracts/`.
- [ ] Add sample vendor payloads in `samples/`; contract-test each adapter against them.
- [ ] Add outbound transforms (unified request → vendor API call) + unified error model.
- [ ] Wire `classify_change` into CI as a compat gate; document the versioning policy.
- [ ] Onboard a 4th vendor via the adapter pattern (add to `ADAPTERS` + `SEVERITY_MAP` + a test) — no core edits.

## Week 23 — Unified platform design

- [ ] Publish a capability registry (contract, providers, MCP tools, security, SLO).
- [ ] Wrap the alerts capability as MCP tool(s) so the M5 agent can consume it.
- [ ] Document the golden path to onboard a new integration.

## Week 24 — Architecture design

- [ ] Write the system-design doc + 3 ADRs + a C4 diagram set in `docs/`.
- [ ] Add caching (hot reads), async where appropriate, and circuit breakers to vendor calls.
- [ ] Define SLIs/SLOs per capability; instrument with OTel; load-test the 10x spike.

## Gate

- [ ] `pytest tests/` green (extend with adapter + authz tests).
- [ ] All `assessments/m6-security-integration.md` Part B checks pass.
- [ ] `notes.md` has a one-line reflection per exercise.
- [ ] `progress-tracker.md` M6 gate marked passed — ready for the capstone.
