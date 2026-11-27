# API Standardization

> **Domain:** apis
> **Target level:** Advanced
> **Source specs:** feature-022 (Week 22) — planning/ai-native-security-platform-engineer/features/feature-022-api-standardization.md
> **Prerequisites:** [[api-engineering]], [[openapi-and-contracts]], [[grpc-and-graphql]], [[versioning-and-compatibility]]
> **Feeds into:** [[unified-platform-design]], [[mcp-fundamentals]]

---

## 1. Introduction

The role's defining problem: *100+ integrations — AWS, Azure, GCP, Okta, Splunk, CrowdStrike, Palo Alto, Cisco, ServiceNow, Jira, PagerDuty, Datadog, Snowflake, GitHub, Slack — all with **different APIs, authentication, payloads, rate limits, schemas, and responses**.* API standardization builds a **standardization layer → unified API model** so *"every integration behaves similarly."* Consumers (agents, dashboards, automations) code once against one contract; per-vendor **adapters** absorb the difference. It is the log-normalization idea of M4 lifted to the API level: **one contract, many adapters** — the same N+M collapse that [[mcp-fundamentals]] delivers for tools.

## 2. Learning objectives

- Design a provider-agnostic **unified API model** + contract per capability (alerts, incidents, tickets, identities).
- Write **vendor adapters** mapping 3+ providers into one canonical schema, preserving raw fidelity.
- Implement **bidirectional transformations** (vendor ↔ canonical) with input/output validation and enum mapping.
- Apply **integration patterns**: adapter, anti-corruption layer (ACL), facade, normalizer, capability registry.
- Handle differing **auth, rate limits, payloads, and errors** behind one consistent API.
- Evolve the unified model with explicit **compatibility + versioning**; onboard a new vendor via a repeatable template, not a rewrite.

## 3. Why this topic exists

Without standardization, every consumer must learn every vendor's quirks — an **N×M** nightmare that also multiplies the security-review surface. A unified model collapses this to **N+M**: consumers depend only on the contract; adapters isolate vendor specifics. This is a headline deliverable for the role: *"Design standardized APIs for hundreds of integrations."*

## 4. Industry adoption

Security platforms standardize on shared models — most notably **OCSF** (Open Cybersecurity Schema Framework) for events/alerts (see [[siem-integrations]] and [[data-pipelines]]). SOAR/XDR products normalize hundreds of vendor APIs into unified alert/incident/asset models. The named integrations above are exactly this problem; the anti-corruption layer pattern (DDD, Evans) is the classic architectural response.

## 5. Architecture overview

Consumers see **one contract**. An anti-corruption layer routes to per-vendor adapters that transform, validate, and hold their own auth/rate-limit/secrets. Vendor quirks never reach the core.

```mermaid
flowchart TD
    C[Consumers: agents / dashboards / automations] --> UAPI[Unified API — one contract]
    UAPI --> ACL[Anti-corruption layer + capability registry]
    ACL --> A1[Okta adapter]
    ACL --> A2[Splunk adapter]
    ACL --> A3[ServiceNow adapter]
    ACL --> A4[CrowdStrike adapter]
    A1 & A2 & A3 & A4 --> XF[transform + validate<br/>per-vendor auth / rate-limit]
    XF --> VENDOR[(Vendor APIs)]
    XF --> SEC[Vault secrets + audit → SIEM]
```

## 6. Core concepts

### 6.1 Unified API model + contracts

A provider-agnostic model **per capability**, with a strict contract (OpenAPI — see [[openapi-and-contracts]]). Consumers depend only on the contract. Example:

`Alert { id, source, severity, entities[], created_at, raw }`

### 6.2 Unified schemas

One canonical schema per resource. Vendor fields map into it; vendor specifics are preserved under a `raw` namespace (**fidelity** — never throw away source data). Strongly typed; validated **on the way in and on the way out**.

### 6.3 Transformations

Bidirectional mapping **vendor ↔ canonical**:

- **Inbound:** vendor payload → unified (field renames, type coercion, enum/severity mapping).
- **Outbound:** unified request → vendor API call (e.g. one `create_ticket` → ServiceNow or Jira shape).
- Absorb **pagination and rate-limit** differences so the unified layer presents them consistently.

### 6.4 Compatibility & versioning

Governed by [[versioning-and-compatibility]]: additive changes are safe; remove/rename/retype is breaking. **Version the contract** (`/v1`, `/v2` or media-type), support **N/N-1**, deprecate on telemetry. **Adapters version independently** of the unified model — a vendor API change touches one adapter, not the contract.

### 6.5 Integration patterns

| Pattern | Role |
| ------- | ---- |
| **Adapter** | Per-vendor translator to the unified model. |
| **Anti-corruption layer (ACL)** | Isolates the core from vendor models/quirks. |
| **Facade / gateway** | Single entry exposing the unified API ([[api-gateways]]). |
| **Normalizer / enricher** | Shared transform pipeline (reuse M4 — [[data-pipelines]]). |
| **Capability registry** | Discover which integrations support which operations (tool discovery). |

### 6.6 Handling vendor differences

- **Auth:** each adapter holds its own scheme (OAuth / API key / mTLS) with scoped secrets from Vault ([[owasp-and-api-security]]); consumers see one auth.
- **Rate limits:** per-adapter throttling/queuing; the unified layer presents consistent backpressure (see rate limiting in [[api-engineering]]).
- **Payloads/responses/errors:** transform + validate; map every vendor error into **one unified error model**.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Unified API model | Provider-agnostic contract per capability. |
| Canonical schema | The one true shape a resource maps to. |
| Adapter | Per-vendor translator to/from the canonical schema. |
| Anti-corruption layer | Boundary keeping vendor models out of the core. |
| Capability registry | Catalog of which vendors support which operations. |
| Fidelity | Preserving raw vendor data under a namespace. |
| Enum mapping | Normalizing divergent value sets (severity scales) to one. |
| Unified error model | Single error/status shape across all vendors. |
| N+M | Cost of unified integration vs the N×M point-to-point cost. |

## 8. Dependencies

Builds directly on the whole `apis/` domain: [[api-engineering]] (pagination, rate limiting, retries per vendor), [[openapi-and-contracts]] (the contract), [[grpc-and-graphql]] (AsyncAPI for event vendors), [[versioning-and-compatibility]] (evolving the model). Reuses M4 normalization ([[data-pipelines]], [[siem-integrations]], OCSF). Secured by [[owasp-and-api-security]] / [[threat-modeling-and-platform-security]]. Feeds [[unified-platform-design]] and is the API analogue of [[mcp-fundamentals]] / [[mcp-security]].

```mermaid
flowchart LR
    APIE[[api-engineering]] --> STD[api-standardization]
    OAPI[[openapi-and-contracts]] --> STD
    VER[[versioning-and-compatibility]] --> STD
    PIPE[[data-pipelines]] --> STD
    STD --> UPD[[unified-platform-design]]
    STD --> MCP[[mcp-fundamentals]]
    STD -. secured by .-> SEC[[owasp-and-api-security]]
```

## 9. Design principles

- **Contract-first** — the unified contract is the source of truth.
- **Adapters absorb difference** — the core stays clean (ACL).
- **Additive evolution** — never break consumers silently; version explicitly.
- **Preserve fidelity** — keep raw vendor data under a namespace.
- **Repeatable onboarding** — an adapter template, not bespoke rewrites (platform thinking).
- **No special-casing callers** — a missing vendor means "add an adapter," never an `if vendor == ...` in a consumer.

## 10. Real-world examples

- **Unified alerts:** CrowdStrike + Splunk + SentinelOne alerts → one `Alert` schema for an agent ([[ai-agents]]).
- **Unified tickets:** one `create_ticket` contract creates an incident in ServiceNow *or* Jira.
- **Severity mapping:** vendor scales (1–5, low/med/high, P1–P4) → one canonical severity enum.

## 11. Best practices

- Contract tests per adapter against **real vendor sample payloads** in CI.
- One unified error model + status mapping across all vendors.
- Map enums/severities **explicitly**; never leak a vendor's scale.
- Track per-version usage; deprecate on data ([[versioning-and-compatibility]]).
- Rate-limit + retry **per vendor** ([[api-engineering]]); circuit-break flaky vendors.
- Onboard via a template: read API → adapter → auth+rate-limit → validate → register capabilities → contract tests.

## 12. Security considerations

- **Each adapter is a trust boundary:** validate vendor input, hold scoped secrets (Vault), least privilege ([[owasp-and-api-security]]).
- **Object/function-level authz** on the unified API (BOLA/BFLA — [[owasp-and-api-security]], [[threat-modeling-and-platform-security]]).
- **No cross-tenant leakage:** redact sensitive vendor data in transforms.
- **SSRF risk:** adapters call vendor URLs — allow-list endpoints, never take target hosts from untrusted input.
- Audit adapter calls to the SIEM.

## 13. Performance considerations

- Cache vendor responses where safe; **coalesce/batch** calls; respect each vendor's rate limits.
- **Precompile mappings** — transformation on hot paths must be cheap.
- Paginate large result sets uniformly; stream where possible.
- **Fan out to multiple adapters in parallel; aggregate with timeouts** — one slow vendor must not stall the response.

## 14. Common mistakes

- Leaking vendor enums/severity scales into the unified model.
- Discarding raw vendor data (losing fidelity you later need).
- Letting a vendor quirk into the core instead of the adapter (no ACL).
- Special-casing a vendor in consumer code instead of writing an adapter.
- One global rate limiter instead of per-vendor — one noisy vendor starves the rest.
- Silent type/semantic drift from a vendor breaking consumers (no compat gate).

## 15. Practical implementations

**Unified model + per-vendor adapter transformation (Python — the M6 project's tested core):**

```python
# Unified contract: consumers code ONLY against this shape.
# Alert = {id, source, severity, entities: list[str], created_at, raw}

SEVERITY_MAP = {                       # explicit enum mapping; no vendor scale leaks out
    "crowdstrike": {"1": "low", "3": "medium", "5": "critical"},
    "splunk":      {"low": "low", "high": "high", "critical": "critical"},
}

ADAPTERS = {
    "crowdstrike": {"id": "detection_id", "sev": "max_severity",
                    "entities": ["hostname", "user"], "ts": "created_timestamp"},
    "splunk":      {"id": "sid", "sev": "urgency",
                    "entities": ["src", "dest"], "ts": "_time"},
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

**Unified `Alert` contract (OpenAPI / JSON Schema excerpt):**

```yaml
components:
  schemas:
    Alert:
      type: object
      required: [id, source, severity, created_at]
      properties:
        id:         { type: string }
        source:     { type: string }                       # vendor name
        severity:   { type: string, enum: [low, medium, high, critical] }
        entities:   { type: array, items: { type: string } }
        created_at: { type: string, format: date-time }
        raw:        { type: object }                        # vendor fidelity
```

**Compatibility check (guards the unified contract):**

```python
def is_breaking(old_fields: set[str], new_fields: set[str]) -> bool:
    return bool(old_fields - new_fields)   # removing/renaming a field breaks consumers
```

## 16. Hands-on exercises

From `planning/ai-native-security-platform-engineer/exercises/m6-security-integration.md` (E5–E8) and the M6 project:

1. Define a unified `Alert` contract (OpenAPI) + canonical schema.
2. Write adapters for 3 vendors mapping to the unified model, with explicit severity enum mapping.
3. Implement a compatibility checker + versioning policy; classify sample changes.
4. Onboard a 4th vendor via the adapter template **without touching the core**.

**M6 milestone project:** build the standardization layer — unified `Alert`/`Ticket` contracts, 3+ vendor adapters, transform+validate, compat/versioning, capability registry.

Micro-drills: map three vendor severity scales to one enum; add a capability-registry entry for a new operation; write one outbound transformation (`create_ticket` → ServiceNow).

## 17. Revision notes

- Problem: hundreds of integrations, all different → standardization layer → **unified API model**.
- Contract-first; consumers depend only on the unified contract; adapters absorb difference (ACL).
- Transformations map vendor ↔ canonical (fields, enums, errors, pagination); validate both ways; preserve `raw`.
- Compatibility: additive safe, remove/rename/retype breaking → version explicitly, N/N-1, deprecate on telemetry; adapters version independently.
- Patterns: adapter, anti-corruption layer, facade, normalizer, capability registry.
- Per-vendor auth/rate-limit/secrets (Vault) hidden behind one consistent API.
- N+M, not N×M — the same win as MCP.

## 18. Interview questions

1. Design a unified API model for "alerts" across 5 vendors with different schemas.
2. What is an anti-corruption layer and why is it essential here?
3. Backward-compatible vs breaking change in the unified model — give examples and your versioning policy.
4. How do you handle differing auth + rate limits behind one unified API?
5. How do you onboard a new integration without rewriting the core?
6. How do you map divergent severity enums without leaking vendor specifics?
7. Where do validation, authz, and secrets live in the standardization layer?
8. Contrast the N×M and N+M costs; how does standardization (and MCP) achieve N+M?

## 19. References

- **OpenAPI Specification** — <https://spec.openapis.org/>
- **JSON Schema** — <https://json-schema.org/specification>
- **AsyncAPI** — <https://www.asyncapi.com/docs>
- **OCSF (Open Cybersecurity Schema Framework)** — <https://schema.ocsf.io/>
- **Semantic Versioning** — <https://semver.org/>
- **Anti-corruption layer pattern** — <https://learn.microsoft.com/azure/architecture/patterns/anti-corruption-layer>

## 20. Completion criteria

- [ ] Define a unified API model + contract for a capability (e.g. alerts, tickets) — C1.
- [ ] Write vendor adapters mapping 3+ providers to the unified schema — C2.
- [ ] Implement bidirectional transformations + input/output validation — C3.
- [ ] Classify changes as backward-compatible vs breaking and version accordingly — C4.
- [ ] Apply an anti-corruption layer so vendor quirks don't leak into the core — C5.
- [ ] Onboard a new integration via a repeatable adapter pattern, not a rewrite — C6.
- [ ] Explain how the layer handles differing auth / rate-limits / payloads — C7.
- [ ] Standardization layer (unified contracts + 3+ adapters + compat/versioning) committed to the M6 project.
