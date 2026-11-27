# Feature 022 — API Standardization: Contracts, Unified Schemas, Transformations, Compatibility, Versioning, Integration Patterns (Week 22)

> **Milestone:** M6 Security & Integration · **Week:** 22 · **Source:** `docs/learning_plan.md` L659–L680; depth from `docs/init.md` L118–L177 (What is API Standardization), L1024,L1030 (goal).
> **Week level (source):** **Advanced** (`learning_plan.md` L665–L667).
> **Target (source):** *"Design standardized APIs across hundreds of integrations."* (`learning_plan.md` L678–L680).

---

## Title & Objectives

**Title:** One model for hundreds of integrations — contracts, unified schemas, transformations, compatibility, versioning.

**Objectives:**

- Design a **standardization layer** that turns N heterogeneous integrations (AWS, Okta, Splunk, CrowdStrike, ServiceNow…) into **one unified API model** (`init.md` L122–L164).
- Define **API contracts** + **unified schemas** so every integration "behaves similarly."
- Implement **transformations** (vendor ↔ canonical), **validation**, and handle **compatibility** + **versioning** without breaking consumers.
- Apply **integration patterns** (adapter, anti-corruption layer, facade) at scale.
- Deliver the headline role goal: *"Design standardized APIs for hundreds of integrations."* (`init.md` L1024).

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Define a unified API model + contract for a capability (e.g., "alerts", "tickets") |
| C2 | Write vendor adapters mapping 3+ providers to the unified schema |
| C3 | Implement bidirectional transformations + input/output validation |
| C4 | Classify changes as backward-compatible vs breaking; version accordingly |
| C5 | Apply an anti-corruption layer so vendor quirks don't leak into the core |
| C6 | Onboard a new integration via a repeatable adapter pattern (not a rewrite) |
| C7 | Explain how the standardization layer handles differing auth/rate-limits/payloads |

## Dependencies

- **Prereq:** feature-002 (OpenAPI/AsyncAPI/contracts/versioning/pagination/rate limiting), feature-013/014 (data normalization patterns), feature-021 (secure the layer).
- **Feeds:** feature-023 (the platform's API abstraction layer), the capstone (`init.md` L1008 API Standardization Layer → L1012 Unified Security Platform).

```mermaid
flowchart LR
    F002 & F014 & F021 --> F022[API Standardization]
    F022 --> F023[Unified Platform - API abstractions]
    F022 --> CAP[Capstone: standardization layer]
```

## Concepts covered (from `learning_plan.md` L671–L676)

API contracts · Unified schemas · Transformations · Compatibility · Versioning · Integration patterns. (Plus `init.md` L142–L177: differing APIs/auth/payloads/rate-limits/schemas/responses → standardization layer → unified API model.)

---

## 1. Introduction

The role's defining problem: *"100 integrations… ALL HAVE different APIs, authentication, payloads, rate limits, schemas, responses"* (`init.md` L122–L151). **API standardization** builds the **standardization layer → unified API model** (`init.md` L153–L164) so *"every integration behaves similarly."* This is the M4 log-normalization idea lifted to the **API** level: one contract, many adapters. Level: **Advanced** (`learning_plan.md` L667) — it's a headline skill for this role.

## 2. Why this topic exists

Without standardization, every consumer (agents, dashboards, automations) must learn every vendor's quirks — an N×M nightmare that also multiplies security review surface. A unified model collapses this: consumers code once against the contract; adapters absorb vendor differences. It's the same N+M win as MCP (feature-017), applied to integration APIs.

## 3. Historical background

- **Point-to-point integrations** → **ESB/iPaaS** → **API-led / unified data models** (e.g., OCSF for security).
- **Anti-corruption layer (DDD, Evans)** — keep external models from polluting your core.
- **Contract-first design** (OpenAPI/AsyncAPI, feature-002) — the contract is the source of truth.
- **Semantic versioning + compatibility rules** — additive-only evolution to protect consumers.

## 4. Industry adoption

Security platforms standardize on models like **OCSF** (feature-014); SOAR/XDR tools normalize hundreds of vendor APIs. The named integrations (`init.md` L125–L139: AWS, Azure, GCP, Slack, GitHub, Snowflake, Datadog, Splunk, CrowdStrike, Palo Alto, Cisco, ServiceNow, Okta, Jira, PagerDuty) are exactly this problem.

## 5. Core concepts

### 5.1 Unified API model + contracts

Define a provider-agnostic model per capability (alerts, incidents, tickets, identities) with a strict **contract** (OpenAPI). Consumers depend only on the contract. Example: `Alert{ id, source, severity, entities[], created_at, raw }`.

### 5.2 Unified schemas

One canonical schema per resource; vendor fields map into it; preserve vendor specifics under a namespace (fidelity, feature-014 §5.7). Strongly typed; validated on the way in and out.

### 5.3 Transformations

Bidirectional mapping **vendor ↔ canonical**: inbound (vendor payload → unified), outbound (unified request → vendor API call). Handle field renames, type coercion, enum mapping (e.g., each vendor's severity scale → one), and pagination/rate-limit differences.

### 5.4 Compatibility

- **Backward-compatible (safe):** add optional fields, add endpoints, add enum values (if consumers tolerate unknowns).
- **Breaking:** remove/rename fields, change types, tighten validation, change semantics.
Rule: **evolve additively**; never break the contract silently.

### 5.5 Versioning

Version the **contract** (e.g., `/v1`, `/v2`, or media-type/header versioning — feature-002). Support N and N-1; deprecate with timelines + telemetry on old-version usage. Adapters may version independently of the unified model.

### 5.6 Integration patterns

- **Adapter** — per-vendor translator to the unified model.
- **Anti-corruption layer (ACL)** — isolates the core from vendor models/quirks.
- **Facade/gateway** — single entry exposing the unified API.
- **Normalizer/enricher** — shared transform pipeline (reuse M4).
- **Capability registry** — discover which integrations support which operations (tool discovery, `init.md` L1030).

### 5.7 Handling vendor differences

- **Auth:** each adapter holds its own scheme (OAuth/API key/mTLS) + secrets from Vault (feature-021); consumers see one auth.
- **Rate limits:** per-adapter throttling/queuing; unified layer presents consistent backpressure.
- **Payloads/responses:** transform + validate; map errors to a unified error model.

## 6. Architecture — the standardization layer

```mermaid
flowchart TD
    C[Consumers: agents / dashboards / automations] --> UAPI[Unified API - one contract]
    UAPI --> ACL[Anti-corruption layer + capability registry]
    ACL --> A1[Okta adapter]
    ACL --> A2[Splunk adapter]
    ACL --> A3[ServiceNow adapter]
    ACL --> A4[CrowdStrike adapter]
    A1 & A2 & A3 & A4 --> XF[transform + validate + per-vendor auth/rate-limit]
    XF --> VENDOR[(Vendor APIs)]
    XF --> SEC[Vault secrets + audit -> SIEM]
```

## 7. Components

Unified contract (OpenAPI) · canonical schemas · per-vendor adapters · transformation/validation engine · error-model mapper · versioning/compat layer · capability registry · per-adapter auth + rate-limit + secrets · observability (feature-010).

## 8. Workflows

- **Onboard an integration:** read vendor API → write adapter (map to unified schema) → per-vendor auth + rate-limit → validate → register capabilities → contract tests.
- **Evolve the model:** propose change → classify compat → additive change or new version → deprecate old with telemetry.
- **Serve a request:** consumer → unified API → ACL routes to adapter(s) → transform → call vendor → normalize response/errors → return unified.

## 9. Design principles

- **Contract-first**; the unified contract is the source of truth.
- **Adapters absorb difference**; the core stays clean (ACL).
- **Additive evolution**; never break consumers silently; version explicitly.
- **Preserve fidelity** (raw vendor data under a namespace).
- **Repeatable onboarding** (adapter template, not bespoke rewrites) — platform thinking (feature-006).

## 10. Best practices

- Contract tests per adapter against real vendor sample payloads (CI).
- One unified error model + status mapping across vendors.
- Map enums/severities explicitly; don't leak vendor scales.
- Track version usage; deprecate on data, not guesswork.
- Rate-limit + retry per vendor (feature-002 retries/backoff); circuit-break flaky vendors.

## 11. Security considerations

- Each adapter is a trust boundary: validate vendor input, hold scoped secrets (Vault, feature-021), least privilege.
- Object/function-level authz on the unified API (BOLA/BFLA, feature-021).
- Don't leak sensitive vendor data across tenants; redact in transforms.
- SSRF risk when adapters call vendor URLs — allow-list endpoints.

## 12. Performance considerations

- Cache vendor responses where safe; coalesce/batch calls; respect vendor rate limits.
- Transform on hot paths must be efficient; precompile mappings.
- Paginate large result sets uniformly; stream where possible.
- Fan-out to multiple adapters in parallel; aggregate with timeouts.

## 13. Real-world examples

- **Unified alerts:** CrowdStrike + Splunk + SentinelOne alerts → one `Alert` schema for the agent (feature-019).
- **Unified tickets:** create incident in ServiceNow or Jira via one `create_ticket` contract.
- **Severity mapping:** vendor scales (1–5, low/med/high, P1–P4) → one canonical severity enum.

## 14. Practical implementations

**Unified model + per-vendor adapters (Python, conceptual — this is the M6 project's tested core):**

```python
# Unified contract: consumers code ONLY against this shape.
# Alert = {id, source, severity, entities: list[str], created_at, raw}

SEVERITY_MAP = {                       # explicit enum mapping; no vendor scale leaks out
    "crowdstrike": {"1": "low", "3": "medium", "5": "critical"},
    "splunk":      {"low": "low", "high": "high", "critical": "critical"},
}

def to_unified(vendor: str, payload: dict) -> dict:
    if vendor not in ADAPTERS:
        raise KeyError(f"no adapter for '{vendor}' — add one (don't special-case callers)")
    a = ADAPTERS[vendor]
    return {
        "id": payload[a["id"]],
        "source": vendor,
        "severity": SEVERITY_MAP[vendor][str(payload[a["sev"]])],
        "entities": [payload.get(f) for f in a["entities"] if payload.get(f)],
        "created_at": payload[a["ts"]],
        "raw": payload,                # fidelity preserved under a namespace
    }
```

**Compatibility check (conceptual):**

```python
def is_breaking(old_fields: set[str], new_fields: set[str]) -> bool:
    return bool(old_fields - new_fields)   # removing/renaming a field breaks consumers
```

## 15. Interview questions

1. Design a unified API model for "alerts" across 5 vendors with different schemas.
2. Backward-compatible vs breaking change — give examples and your versioning policy.
3. What is an anti-corruption layer and why is it essential here?
4. How do you handle differing auth + rate limits behind one unified API?
5. How do you onboard a new integration without rewriting the core?
6. How do you map divergent enums (severity) without leaking vendor specifics?
7. Where do validation, authz, and secrets live in the standardization layer?

## 16. Quiz questions (answers in `quizzes/m6-security-integration-answers.md`)

- **(A · MCQ)** Isolating your core model from external vendor models is the: (a)facade (b)anti-corruption layer (c)singleton (d)proxy
- **(A · MCQ)** Which is backward-compatible? (a)remove a field (b)rename a field (c)add an optional field (d)change a type
- **(A · Conceptual)** Why is contract-first design central to standardizing hundreds of integrations?
- **(A · Scenario)** Standardize alerts from CrowdStrike + Splunk + ServiceNow into one model; show severity mapping + fidelity.
- **(A · Debugging)** A new vendor field silently changed type and broke consumers. What compat/versioning process prevents this?

## 17. Exercises (see `exercises/m6-security-integration.md` E5–E8)

1. Define a unified `Alert` contract (OpenAPI) + canonical schema.
2. Write adapters for 3 vendors mapping to the unified model (+ severity enum mapping).
3. Implement a compatibility checker + versioning policy; classify sample changes.
4. Onboard a 4th vendor via the adapter template without touching the core.

## 18. Milestone exercises (M6 project)

- Build the standardization layer: unified `Alert`/`Ticket` contracts, 3+ vendor adapters, transform+validate, compat/versioning, capability registry.

## 19. References (official)

- **OpenAPI Specification** — <https://spec.openapis.org/> · **AsyncAPI** — <https://www.asyncapi.com/docs> (feature-002)
- **JSON Schema** — <https://json-schema.org/specification>
- **OCSF (unified security schema)** — <https://schema.ocsf.io/>
- **Semantic Versioning** — <https://semver.org/>
- **Anti-corruption layer (pattern)** — <https://learn.microsoft.com/azure/architecture/patterns/anti-corruption-layer>

## 20. Revision notes (also `revisions/m6.md`)

- Problem: hundreds of integrations, all different → standardization layer → **unified API model** (`init.md` L153–L164).
- Contract-first; consumers depend only on the unified contract; adapters absorb vendor difference (ACL).
- Transformations map vendor ↔ canonical (fields, enums, errors, pagination); validate both ways; preserve raw.
- Compatibility: additive = safe, remove/rename/retype = breaking → version explicitly, support N/N-1, deprecate on telemetry.
- Integration patterns: adapter, anti-corruption layer, facade, capability registry.
- Per-vendor auth/rate-limit/secrets (Vault) hidden behind one consistent API; goal = "standardized APIs for hundreds of integrations."

---

## Recommended target level

**Advanced** (`learning_plan.md` L667). This is a headline role skill — design + evolve the unified model, not just call one vendor.

## Completion criteria (Week 22)

- [ ] C1–C7 met.
- [ ] Exercises E5–E8 done.
- [ ] Week-22 quiz ≥ 80%.
- [ ] Standardization layer (unified contracts + 3+ adapters + compat/versioning) in the M6 project.
- [ ] Target met: can design standardized APIs across hundreds of integrations (`learning_plan.md` L680).
