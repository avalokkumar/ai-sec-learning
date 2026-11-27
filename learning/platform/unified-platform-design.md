# Unified Platform Design — Capabilities, API Abstractions, Integrated Security/MCP/SIEM/Observability

> **Domain:** platform
> **Target level:** Advanced (source: `learning_plan.md` L690–L692, L703–L705 — *"Design complete platforms."*)
> **Source specs:** feature-023 (Week 23) — planning/ai-native-security-platform-engineer/features/feature-023-unified-platform-design.md
> **Prerequisites:** [[platform-engineering]], [[api-gateways]], [[service-mesh]], [[api-standardization]], [[mcp-security]], [[siem-fundamentals]], [[observability]], [[security]]
> **Feeds into:** [[system-design]] (capstone)

---

## 1. Introduction

**Unified platform design** is the synthesis: everything built across M1–M5 becomes **capabilities** of one platform, exposed through clean **API abstractions**, with **security, MCP, SIEM, and observability** integrated as first-class, cross-cutting concerns. The reference architecture is the source's own stack — *Users → AI Agents → MCP Protocol → Standardized APIs → API Gateway → SIEM/Tools* (`init.md` L12–L39) — culminating in the **Unified Security Platform** (`init.md` L1012). This is [[platform-engineering]] applied to the whole security/AI stack.

## 2. Learning objectives

- Enumerate the platform's **capabilities** and expose them as reusable **API abstractions**.
- Draw the end-to-end stack (users → agents → MCP → standardized APIs → gateway → SIEM/tools).
- Integrate the **security platform** (authn/authz/secrets/policy) as a cross-cutting capability.
- Integrate **MCP servers** as the AI-facing capability surface.
- Integrate **SIEM + data pipelines** as the security-data capability.
- Integrate **observability (OTel)** as a cross-cutting capability.
- Explain golden paths + self-service (DevEx) for platform consumers.

## 3. Why this topic exists

Individually good components don't make a platform. A platform provides **reusable capabilities behind stable abstractions**, with paved golden paths, so consumers (agents, teams, automations) get leverage without reinventing security, integration, or observability each time. The source frames the role at the intersection of security + platform + observability + AI (`init.md` L1033); the platform is where they meet.

## 4. Industry adoption

Security data platforms, AI-agent platforms, DevEx platforms, and security-automation platforms (`init.md` L4–L8) are exactly these unified platforms. Tools span gateways (Kong/Envoy/APISIX — [[api-gateways]]), mesh (Istio — [[service-mesh]]), Kafka, Redis, and OpenTelemetry ([[observability]]). The convergence of composable, focused services (MCP servers, adapters) into one whole is the state of practice.

## 5. Architecture overview

The source's reference stack: users reach agents, agents reach capabilities through MCP over standardized APIs behind the gateway; security and observability wrap every capability; everything audits back to the SIEM.

```mermaid
flowchart TD
    U[Users / Analysts] --> AG[AI Agents]
    AG --> MCP[MCP Protocol<br/>AI-facing capability surface]
    MCP --> STD[Standardized APIs<br/>unified model]
    STD --> GW[API Gateway<br/>authn / rate-limit / routing]
    GW --> CAP{Platform capabilities}
    CAP --> SIEM[SIEM + data pipelines]
    CAP --> TOOLS[Integrations:<br/>Okta / Splunk / ServiceNow / K8s]
    SEC[Security platform<br/>IAM / OPA / Vault / mTLS] -. cross-cutting .- CAP
    OBS[Observability<br/>OTel / metrics / traces] -. cross-cutting .- CAP
    CAP --> AUD[(Audit + telemetry<br/>→ SIEM / Obs)]
```

## 6. Core concepts

### 6.1 Platform capabilities

Reusable, versioned services the platform offers: **standardized integrations** ([[api-standardization]]), **MCP tool access** ([[mcp-security]]), **security** (authn/authz/secrets/policy), **SIEM/search/detection** ([[siem-fundamentals]]), **observability** ([[observability]]), and **tool/capability discovery** (`init.md` L1030). Each has an **owner, SLA, and contract**.

### 6.2 API abstractions

Expose capabilities behind clean, stable APIs (the unified contract — [[api-standardization]]) so consumers depend on **abstractions, not implementations**. Hide vendor + infra detail; present consistent auth, errors, pagination, and versioning.

### 6.3 Security platform (cross-cutting)

Identity (Keycloak/Auth0), gateway authn + WAF, mTLS mesh ([[service-mesh]]), OPA policy, Vault secrets, audit → SIEM ([[security]]). Every capability **inherits** these; security isn't a per-service snowflake.

### 6.4 MCP integrations

MCP servers are the **AI-facing capability surface**: agents reach SIEM/K8s/ticketing through MCP over the standardized APIs ([[mcp-security]]). The platform **hosts, secures, and discovers** MCP servers. This is the highest-risk consumer path — bounded and audited.

### 6.5 SIEM integrations

The **security-data capability**: ingestion + normalization + search + detection + correlation ([[siem-fundamentals]]) exposed via standardized APIs + MCP tools. It's the data backbone agents query.

### 6.6 Observability integrations

Cross-cutting **OTel** (logs/metrics/traces — [[observability]]): every capability is instrumented; SLOs, dashboards, alerting. Observability of the platform *and* of the agents themselves (trajectories).

### 6.7 Developer experience (golden paths)

Self-service onboarding: "add an integration," "expose a tool," "ship a detection" as paved paths with templates + guardrails ([[platform-engineering]]). The platform's value is **leverage + consistency**, not just capability.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Capability | Reusable, versioned service with owner, SLA, contract |
| API abstraction | Stable API hiding the implementation/vendor behind it |
| Cross-cutting | Concern (security, observability) inherited by every capability |
| Capability registry | Catalog of capabilities/tools for discovery |
| Reference stack | Users → Agents → MCP → Standardized APIs → Gateway → SIEM/Tools |
| Golden path | Self-service, paved, secure route to accomplish a task |
| MCP surface | The AI-facing set of tools exposed to agents |
| SLO | Service-level objective per capability (latency, availability) |
| Adapter | Vendor-specific implementation behind a unified abstraction |

## 8. Dependencies

**Builds on:** [[platform-engineering]] (capability/product thinking), [[api-gateways]] (edge), [[service-mesh]] (east-west security), [[api-standardization]] (unified contract), [[mcp-security]] (AI surface), [[siem-fundamentals]] (security data), [[observability]] (telemetry), [[security]] (identity/policy).
**Depended on by:** [[system-design]] (rigor + non-functionals) and the capstone.

```mermaid
flowchart LR
    PE[[platform-engineering]] --> UPD[unified-platform-design]
    GW[[api-gateways]] --> UPD
    SM[[service-mesh]] --> UPD
    STD[[api-standardization]] --> UPD
    MCP[[mcp-security]] --> UPD
    SIEM[[siem-fundamentals]] --> UPD
    OBS[[observability]] --> UPD
    UPD --> ARCH[[system-design]]
```

## 9. Design principles

- **Capabilities behind stable abstractions** — consumers never touch implementations.
- **Security + observability are cross-cutting**, inherited by default (not per-service).
- **Composability** — small, focused services (MCP servers, adapters) composed into a whole.
- **Self-service + golden paths** — leverage with guardrails (DevEx).
- **Discoverability** — a registry so agents/teams find capabilities/tools.

## 10. Real-world examples

- **Analyst asks an agent to investigate** → agent → MCP → standardized alerts API → SIEM search → unified ticket create; all authenticated, observed, audited.
- **New SaaS integration** onboarded via an adapter template → instantly available as a capability + MCP tool.
- **SLO breach** on the search capability → alert → dashboard → autoscale.

## 11. Best practices

- One consistent auth/error/versioning story across all capabilities ([[api-standardization]]).
- Instrument everything with OTel; define SLOs per capability.
- Template new capabilities/integrations/tools; don't hand-roll.
- Keep contracts backward-compatible; deprecate on telemetry evidence.
- Document each capability (ownership, SLA, contract, examples).

## 12. Security considerations

- Central identity + policy ([[security]]); every capability authenticated + authorized.
- **MCP tool surface is the highest-risk consumer path** — bounded + audited ([[mcp-security]]).
- Tenant isolation + least privilege across integrations; no data bleed.
- The platform is a high-value target — defense-in-depth + audit to its own [[siem-fundamentals]].

## 13. Performance considerations

- Caching (Redis) + async (Kafka) for capability calls.
- Gateway + mesh add hops — budget latency; cache tokens/policy.
- Scale capabilities independently; isolate noisy neighbors.

## 14. Common mistakes

- Exposing implementations instead of abstractions (vendor leakage).
- Re-implementing auth/observability per integration instead of inheriting them.
- No capability registry → agents/teams can't discover what exists.
- Treating MCP as just another endpoint rather than the highest-risk surface.
- Skipping SLOs/ownership, so capabilities have no accountability.

## 15. Practical implementations

**Capability registry entry (conceptual):**

```yaml
capability: alerts
contract: openapi://alerts/v1        # unified API (api-standardization)
providers: [crowdstrike, splunk, servicenow]   # adapters behind the abstraction
mcp_tools: [search_alerts, get_alert]          # AI-facing surface (mcp-security)
security: { authn: oidc, authz: opa, secrets: vault }   # inherited (security)
observability: { otel: true, slo: "p99<800ms, availability 99.9%" }
owner: detection-platform-team
```

**Platform as composed capabilities (conceptual):**

```text
UnifiedPlatform = Gateway
                + StandardizationLayer(adapters...)      # api-standardization
                + MCPHost(servers...)                    # mcp-security
                + SIEMDataPlatform                       # siem-fundamentals
                + SecurityPlatform(IAM, OPA, Vault, mesh) # security + service-mesh
                + Observability(OTel, SLOs)              # observability
# Cross-cutting layers wrap every capability; consumers see one coherent API.
```

## 16. Hands-on exercises

Source labs: `planning/ai-native-security-platform-engineer/exercises/m6-security-integration.md` (E9–E11).

1. Draw the full platform stack (users→agents→MCP→standardized APIs→gateway→SIEM/tools) with cross-cutting security + observability.
2. Define a capability registry (3 capabilities) with contract, providers, MCP tools, security, SLO.
3. Design a golden path to onboard a new integration end to end.

**Micro-drills:** for one capability, list its abstraction vs its implementations; trace one agent request from prompt down to a vendor API and back through every layer.

## 17. Revision notes

- Unified platform = M1–M5 assembled as reusable **capabilities** behind clean **API abstractions**.
- Reference stack: Users → AI Agents → MCP → Standardized APIs → API Gateway → SIEM/tools.
- Integrate 4 pillars: security platform, MCP, SIEM/data, observability — security + observability are **cross-cutting/inherited**.
- Capabilities have contracts, owners, SLAs; discoverable via a registry (tool discovery).
- DevEx: self-service + golden paths + templates = leverage with guardrails.
- Culminates in the **Unified Security Platform**; target = "design complete platforms."

## 18. Interview questions

1. What makes a set of services a "platform" vs a collection of apps?
2. How do you expose SIEM, MCP, and integrations as unified capabilities?
3. Where do security + observability live in a unified platform, and why cross-cutting?
4. How does the standardization layer relate to MCP tools and the gateway?
5. Design a capability registry + golden path for onboarding an integration.
6. How do agents discover and safely use platform capabilities?
7. Trace a request from a user prompt down to a vendor API and back.

## 19. References (official)

- CNCF Platforms white paper — <https://tag-app-delivery.cncf.io/whitepapers/platforms/>
- Team Topologies (platform teams) — <https://teamtopologies.com/>
- OpenTelemetry — <https://opentelemetry.io/docs/>
- Model Context Protocol — <https://modelcontextprotocol.io/specification/>
- Kong / Envoy / Istio docs — <https://docs.konghq.com/gateway/> · <https://www.envoyproxy.io/docs> · <https://istio.io/latest/docs/>

## 20. Completion criteria

- [ ] Enumerate the platform's capabilities + their API abstractions.
- [ ] Draw the end-to-end reference stack with cross-cutting security + observability.
- [ ] Integrate the security platform as a cross-cutting capability.
- [ ] Integrate MCP servers as the AI-facing capability surface.
- [ ] Integrate SIEM + data pipelines as the security-data capability.
- [ ] Integrate observability (OTel) as a cross-cutting capability.
- [ ] Explain golden paths + self-service for consumers.
- [ ] Capabilities + registry published in the M6 project; can design complete platforms.
