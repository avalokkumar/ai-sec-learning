# Feature 023 — Unified Platform Design: Platform Capabilities, API Abstractions, Security/MCP/SIEM/Observability Integrations (Week 23)

> **Milestone:** M6 Security & Integration · **Week:** 23 · **Source:** `docs/learning_plan.md` L684–L705; depth from `docs/init.md` L12–L39 (the role's stack), L690–L730 (platform engineering), L1008–L1016 (final architecture).
> **Week level (source):** **Advanced** (`learning_plan.md` L690–L692).
> **Target (source):** *"Design complete platforms."* (`learning_plan.md` L703–L705).

---

## Title & Objectives

**Title:** Assembling everything into one platform — capabilities, API abstractions, and integrated security/MCP/SIEM/observability.

**Objectives:**

- Define **platform capabilities** and expose them as reusable **API abstractions** (feature-006 platform thinking).
- Integrate the four pillars: **security platform** (M6 W21), **MCP** (M5), **SIEM** (M3/M4), **observability** (M3) into one coherent platform.
- Show the full stack: *Users → AI Agents → MCP → Standardized APIs → API Gateway → SIEM/Tools* (`init.md` L12–L39).
- Deliver the target: *"Design complete platforms."* (`init.md` L1012 Unified Security Platform).

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Enumerate the platform's capabilities + their API abstractions |
| C2 | Draw the end-to-end stack (users→agents→MCP→standardized APIs→gateway→SIEM/tools) |
| C3 | Integrate the security platform (authn/authz/secrets/policy) as a cross-cutting capability |
| C4 | Integrate MCP servers as the AI-facing capability surface |
| C5 | Integrate SIEM + data pipelines as the security-data capability |
| C6 | Integrate observability (OTel) as a cross-cutting capability |
| C7 | Explain golden paths + self-service for platform consumers (DevEx) |

## Dependencies

- **Prereq:** feature-006 (platform engineering/IDPs), feature-007 (gateways), feature-021 (security), feature-022 (standardization), M3–M5 (SIEM/data/MCP/agents).
- **Feeds:** feature-024 (architecture rigor), the capstone (`init.md` L1012).

```mermaid
flowchart LR
    F006 & F021 & F022 --> F023[Unified Platform Design]
    M3M4[M3/M4 SIEM+data] --> F023
    M5[M5 MCP+agents] --> F023
    F023 --> F024[Architecture Design]
    F023 --> CAP[Capstone]
```

## Concepts covered (from `learning_plan.md` L696–L701)

Platform capabilities · API abstractions · Security platforms · MCP integrations · SIEM integrations · Observability integrations. (Plus `init.md` L12–L39 stack; L690–L730 platform engineering + tools.)

---

## 1. Introduction

**Unified platform design** is the synthesis week: everything built across M1–M5 becomes **capabilities** of one platform, exposed through clean **API abstractions**, with **security, MCP, SIEM, and observability** integrated as first-class, cross-cutting concerns. The reference architecture is the source's own stack — *Users → AI Agents → MCP Protocol → Standardized APIs → API Gateway → …* (`init.md` L12–L39) — culminating in the **Unified Security Platform** (`init.md` L1012). Level: **Advanced** (`learning_plan.md` L692).

## 2. Why this topic exists

Individually good components don't make a platform. A platform provides **reusable capabilities** behind stable abstractions, with paved golden paths, so consumers (agents, teams, automations) get leverage without reinventing security, integration, or observability each time. This is platform engineering (feature-006) applied to the whole security/AI stack.

## 3. Historical background

- **Platform engineering / IDPs** — internal platforms exposing self-service capabilities (feature-006).
- **Convergence** — the source frames the role at the intersection of security + platform + observability + AI (`init.md` L1033); the platform is where they meet.
- **Composable capabilities** — small, focused services (MCP servers, adapters) composed into a whole.

## 4. Industry adoption

Security data platforms, AI-agent platforms, DevEx platforms, and security-automation platforms (`init.md` L4–L8) are exactly these unified platforms. Tools span gateways (Kong/Envoy/APISIX), mesh (Istio), Kafka, Redis, OTel (`init.md` L716–L728).

## 5. Core concepts

### 5.1 Platform capabilities

Reusable, versioned services the platform offers: **standardized integrations** (feature-022), **MCP tool access** (M5), **security** (authn/authz/secrets/policy), **SIEM/search/detection** (M3/M4), **observability** (M3), **tool/capability discovery** (`init.md` L1030). Each has an owner, SLA, and contract.

### 5.2 API abstractions

Expose capabilities behind clean, stable APIs (the unified contract, feature-022) so consumers depend on abstractions, not implementations. Hide vendor + infra detail; present consistent auth, errors, pagination, and versioning.

### 5.3 Security platform (cross-cutting)

Identity (Keycloak/Auth0), gateway authn + WAF, mTLS mesh, OPA policy, Vault secrets, audit → SIEM (feature-021). Every capability inherits these; security isn't per-service snowflakes.

### 5.4 MCP integrations

MCP servers are the **AI-facing capability surface**: agents reach SIEM/K8s/ticketing through MCP over the standardized APIs (M5). The platform hosts, secures, and discovers MCP servers.

### 5.5 SIEM integrations

The **security-data capability**: ingestion + normalization + search + detection + correlation (M3/M4) exposed via standardized APIs + MCP tools. The data backbone agents query.

### 5.6 Observability integrations

Cross-cutting **OTel** (logs/metrics/traces, feature-010/011): every capability is instrumented; SLOs, dashboards, alerting. Observability of the platform *and* of the agents themselves (trajectories).

### 5.7 Developer experience (golden paths)

Self-service onboarding: "add an integration," "expose a tool," "ship a detection" as paved paths with templates + guardrails (feature-006). The platform's value is leverage + consistency, not just capability.

## 6. Architecture — the unified security platform

```mermaid
flowchart TD
    U[Users / Analysts] --> AG[AI Agents]
    AG --> MCP[MCP Protocol - AI-facing capability]
    MCP --> STD[Standardized APIs - unified model, feature-022]
    STD --> GW[API Gateway - authn/rate-limit/routing]
    GW --> CAP{Platform capabilities}
    CAP --> SIEM[SIEM + data pipelines - M3/M4]
    CAP --> TOOLS[Integrations: Okta/Splunk/SNOW/K8s]
    SEC[Security platform: IAM/OPA/Vault/mTLS] -.cross-cutting.- CAP
    OBS[Observability: OTel/metrics/traces] -.cross-cutting.- CAP
    CAP --> AUD[(Audit + telemetry -> SIEM/Obs)]
```

## 7. Components

Capability catalog/registry · unified API layer (feature-022) · API gateway (feature-007) · MCP host + servers (M5) · SIEM/data platform (M3/M4) · security platform (feature-021) · observability stack (feature-010/011) · IDP/self-service portal + golden-path templates.

## 8. Workflows

- **Consume a capability:** discover in registry → call unified API (authn/authz) → observability + audit automatic.
- **Add a capability:** define contract → implement behind abstraction → wire security + observability → publish + document → golden path.
- **Expose to agents:** wrap capability as MCP tool(s) with authz + bounds (M5).
- **Operate:** SLOs + dashboards + alerts; capacity + reliability (feature-024).

## 9. Design principles

- **Capabilities behind stable abstractions** — consumers never touch implementations.
- **Security + observability are cross-cutting**, inherited by default (not per-service).
- **Composability** — small focused services (MCP servers, adapters) composed.
- **Self-service + golden paths** — leverage with guardrails (DevEx).
- **Discoverability** — a registry so agents/teams find capabilities/tools.

## 10. Best practices

- One consistent auth/error/versioning story across all capabilities (feature-022).
- Instrument everything with OTel; define SLOs per capability.
- Template new capabilities/integrations/tools; don't hand-roll.
- Keep contracts backward-compatible; deprecate on telemetry.
- Document each capability (ownership, SLA, contract, examples) — feature-024 documentation.

## 11. Security considerations

- Central identity + policy (feature-021); every capability authenticated + authorized.
- MCP tool surface is the highest-risk consumer path — bounded + audited (M5).
- Tenant isolation + least privilege across integrations; no data bleed.
- The platform is a high-value target — defense-in-depth + audit to its own SIEM.

## 12. Performance considerations

- Caching (Redis, `init.md` L718) + async (Kafka) for capability calls.
- Gateway + mesh add hops — budget latency; cache tokens/policy.
- Scale capabilities independently; isolate noisy neighbors (feature-024 scalability).

## 13. Real-world examples

- **Analyst asks an agent to investigate** → agent → MCP → standardized alerts API → SIEM search → unified ticket create; all authn'd, observed, audited.
- **New SaaS integration** onboarded via adapter template → instantly available as a capability + MCP tool.
- **SLO breach** on the search capability → alert → dashboard → autoscale (feature-011/024).

## 14. Practical implementations

**Capability registry entry (conceptual):**

```yaml
capability: alerts
contract: openapi://alerts/v1        # unified API (feature-022)
providers: [crowdstrike, splunk, servicenow]   # adapters behind the abstraction
mcp_tools: [search_alerts, get_alert]          # AI-facing surface (M5)
security: { authn: oidc, authz: opa, secrets: vault }   # inherited (feature-021)
observability: { otel: true, slo: "p99<800ms, availability 99.9%" }
owner: detection-platform-team
```

**Platform as composed capabilities (conceptual):**

```text
UnifiedPlatform = Gateway
                + StandardizationLayer(adapters...)      # feature-022
                + MCPHost(servers...)                    # M5
                + SIEMDataPlatform                       # M3/M4
                + SecurityPlatform(IAM, OPA, Vault, mesh)# feature-021
                + Observability(OTel, SLOs)              # feature-010/011
# Cross-cutting layers wrap every capability; consumers see one coherent API.
```

## 15. Interview questions

1. What makes a set of services a "platform" vs a collection of apps?
2. How do you expose SIEM, MCP, and integrations as unified capabilities?
3. Where do security + observability live in a unified platform, and why cross-cutting?
4. How does the standardization layer relate to MCP tools and the gateway?
5. Design a capability registry + golden path for onboarding an integration.
6. How do agents discover and safely use platform capabilities?
7. Trace a request from a user prompt down to a vendor API and back.

## 16. Quiz questions (answers in `quizzes/m6-security-integration-answers.md`)

- **(A · MCQ)** In the source's stack, agents reach standardized APIs via: (a)SSH (b)the MCP protocol (c)raw SQL (d)email (`init.md` L18–L24)
- **(A · MCQ)** Security + observability in a unified platform should be: (a)per-service snowflakes (b)cross-cutting/inherited (c)optional (d)client-side only
- **(A · Conceptual)** Distinguish a platform capability from its API abstraction.
- **(A · Scenario)** Design a unified security platform integrating SIEM + MCP + standardization + security + observability.
- **(A · Debugging)** Teams keep re-implementing auth per integration. What platform mechanism fixes this?

## 17. Exercises (see `exercises/m6-security-integration.md` E9–E11)

1. Draw the full platform stack (users→agents→MCP→standardized APIs→gateway→SIEM/tools) with cross-cutting security + observability.
2. Define a capability registry (3 capabilities) with contract, providers, MCP tools, security, SLO.
3. Design a golden path to onboard a new integration end to end.

## 18. Milestone exercises (M6 project)

- Wrap the standardization layer + SIEM MCP as discoverable platform capabilities with inherited security + observability; publish a capability registry.

## 19. References (official)

- **CNCF Platforms whitepaper** — <https://tag-app-delivery.cncf.io/whitepapers/platforms/>
- **Team Topologies / platform teams** — <https://teamtopologies.com/>
- **OpenTelemetry** — <https://opentelemetry.io/docs/> (feature-010) · **Kong/Envoy/Istio** (feature-006/007)
- **MCP** — <https://modelcontextprotocol.io/specification/> (M5)

## 20. Revision notes (also `revisions/m6.md`)

- Unified platform = M1–M5 assembled as reusable **capabilities** behind clean **API abstractions**.
- Reference stack: Users → AI Agents → MCP → Standardized APIs → API Gateway → SIEM/tools (`init.md` L12–L39).
- Integrate 4 pillars: security platform, MCP, SIEM/data, observability — security + observability are **cross-cutting/inherited**.
- Capabilities have contracts, owners, SLAs; discoverable via a registry (tool discovery).
- DevEx: self-service + golden paths + templates = leverage with guardrails.
- Culminates in the **Unified Security Platform** (`init.md` L1012); target = "design complete platforms."

---

## Recommended target level

**Advanced** (`learning_plan.md` L692). Design a coherent whole platform, not just wire components.

## Completion criteria (Week 23)

- [ ] C1–C7 met.
- [ ] Exercises E9–E11 done.
- [ ] Week-23 quiz ≥ 80%.
- [ ] Capabilities + registry published in the M6 project.
- [ ] Target met: can design complete platforms (`learning_plan.md` L705).
