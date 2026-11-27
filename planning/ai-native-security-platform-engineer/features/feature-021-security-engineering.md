# Feature 021 — Security Engineering: OWASP, API Security, Threat Modelling, Zero Trust, Secrets Management, Platform Security (Week 21)

> **Milestone:** M6 Security & Integration · **Week:** 21 · **Source:** `docs/learning_plan.md` L638–L656; depth from `docs/init.md` L634–L687 (Level 7 Security + tools), L1027 (secure authN/authZ goal).
> **Week level (source):** **Advanced** (`learning_plan.md` L644–L646).

---

## Title & Objectives

**Title:** Hardening the whole platform — OWASP, API security, threat modelling, zero trust, secrets, and platform security.

**Objectives:**

- Apply **OWASP Top 10**, **OWASP API Security Top 10**, and **OWASP LLM Top 10** to the platform (APIs, MCP, agents).
- Do **threat modelling** (STRIDE / data-flow diagrams) on the SIEM + MCP + agent architecture.
- Design a **zero-trust** posture (verify explicitly, least privilege, assume breach) across services.
- Implement **secrets management** (Vault/KMS) — no secrets in code/logs; rotation; dynamic creds.
- Establish **platform security**: policy-as-code (OPA), IAM (Keycloak/Auth0), defense-in-depth.
- Deliver the role goal: *"Design secure authentication and authorization mechanisms for APIs and MCP tools"* (`init.md` L1027).

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Map OWASP API Security Top 10 risks to concrete controls in the platform |
| C2 | Threat-model the SIEM MCP + agent flow (STRIDE) with mitigations |
| C3 | Articulate a zero-trust design: identity, least privilege, mTLS, continuous verification |
| C4 | Manage secrets via Vault/KMS: no plaintext, rotation, dynamic/short-lived creds |
| C5 | Enforce authz with policy-as-code (OPA/Rego) at a boundary |
| C6 | Apply OWASP LLM Top 10 to the M5 agent/MCP surface (injection, excessive agency) |
| C7 | Produce a defense-in-depth diagram for the platform |

## Dependencies

- **Prereq:** feature-003 (OAuth2/OIDC/JWT/mTLS/RBAC/ABAC/Zero Trust/secrets — foundation), feature-018 (MCP security), feature-020 (agentic security), feature-006/007 (platform/gateway).
- **Feeds:** feature-022 (secure standardized APIs), feature-023 (security platform capability), the capstone.

```mermaid
flowchart LR
    F003 & F018 & F020 --> F021[Security Engineering]
    F021 --> F022[API Standardization]
    F021 --> F023[Unified Platform - security layer]
    F021 --> CAP[Capstone]
```

## Concepts covered (from `learning_plan.md` L650–L655)

OWASP · API Security · Threat modelling · Zero trust · Secrets management · Platform security. (Plus `init.md` L640–L686: OAuth2/OIDC/JWT/mTLS/TLS/RBAC/ABAC/IAM/API security/zero trust/OWASP Top 10; tools OPA, Vault, KMS, Keycloak, Auth0.)

---

## 1. Introduction

M1–M5 built the platform; **security engineering** hardens all of it. This week you take an attacker's view of the whole system — APIs, MCP servers, agents, pipelines — and apply **OWASP**, **threat modelling**, **zero trust**, **secrets management**, and **platform security** so the convergence of *security engineering, platform engineering, observability, and AI systems* (`init.md` L1033) is actually secure. Level: **Advanced** (`learning_plan.md` L646).

## 2. Why this topic exists

The platform's power is also its attack surface: a model can call tools, tools hold credentials, APIs aggregate hundreds of integrations. One weak boundary compromises everything. Security engineering is the discipline of making the *whole system* trustworthy — not bolting auth onto one endpoint. It directly delivers *"secure authentication and authorization mechanisms for APIs and MCP tools"* (`init.md` L1027).

## 3. Historical background

- **OWASP Top 10** (web) → **OWASP API Security Top 10** (2019/2023) → **OWASP Top 10 for LLM Applications** (2023+) — the surface expanded from web apps to APIs to AI.
- **Zero Trust** — from perimeter ("castle-and-moat") to "never trust, always verify" (NIST SP 800-207).
- **Secrets management** — from config files → Vault/KMS with dynamic, short-lived, audited secrets.
- **Policy-as-code (OPA/Rego)** — externalized, testable authorization decisions.

## 4. Industry adoption

Tools named by the source (`init.md` L676–L686): **OPA** (policy), **Vault** (secrets), **KMS** (keys), **Keycloak/Auth0** (IAM/OIDC). Zero trust + policy-as-code are standard in cloud-native security orgs; OWASP lists are the common vocabulary for risk.

## 5. Core concepts

### 5.1 OWASP (three lists that apply here)

- **API Security Top 10 (2023):** BOLA (object-level authz), broken authentication, BOPLA (property-level authz), unrestricted resource consumption, broken function-level authz, SSRF, security misconfig, etc.
- **LLM Top 10:** prompt injection, insecure output handling, excessive agency, sensitive info disclosure (ties to M5).
- **Web Top 10:** injection, broken access control, crypto failures — baseline for the gateway/UI.

### 5.2 API security

AuthN + fine-grained authZ (object + function level), input validation, rate limiting/quotas (resource consumption), TLS everywhere, no sensitive data in URLs/logs, secure error handling. Enforce at the **gateway** (feature-007) and per-service.

### 5.3 Threat modelling

Systematic risk discovery: draw a **data-flow diagram** with trust boundaries, then apply **STRIDE** (Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege) to each element/flow; record mitigations + residual risk. Do it on the SIEM→MCP→agent path.

### 5.4 Zero trust

"Never trust, always verify" (NIST SP 800-207): strong identity for every principal (users, services, agents), **least privilege**, **mTLS** service-to-service, continuous verification/short-lived tokens, micro-segmentation, **assume breach**. No implicit trust from network location.

### 5.5 Secrets management

Secrets never in code/env-in-repo/logs. Use **Vault/KMS**: centralized storage, **dynamic secrets** (short-lived DB/cloud creds), automatic **rotation**, encryption of keys, audited access. MCP servers + integration adapters fetch scoped, short-lived creds at runtime (feature-018 confused-deputy avoidance).

### 5.6 Platform security (defense-in-depth)

Layered controls: gateway (authn, WAF, rate limit) → mTLS mesh → per-service authz (**OPA/Rego** policy-as-code) → secrets (Vault) → audit to SIEM → runtime monitoring. **IAM** via Keycloak/Auth0 issues identities/tokens. No single control is trusted alone.

### 5.7 Applying to MCP + agents (M5 tie-in)

Prompt injection → treat tool/RAG content untrusted; excessive agency → scoped tools + budgets + approvals; insecure output handling → validate structured output; sensitive disclosure → redact + authorize per data domain. These are OWASP LLM Top 10 mapped to the M5 build.

## 6. Architecture — defense-in-depth for the platform

```mermaid
flowchart TD
    U[User / Agent] --> GW[API Gateway: authn + WAF + rate limit]
    GW -->|mTLS| MESH[Service mesh: identity per service]
    MESH --> SVC[Service / MCP server]
    SVC --> OPA[OPA: policy-as-code authz decision]
    SVC --> VAULT[Vault/KMS: dynamic short-lived secrets]
    SVC --> API[Downstream integration APIs - least privilege]
    SVC --> AUD[(Audit -> SIEM: detect misuse)]
    IAM[Keycloak/Auth0: identities + OIDC tokens] --> GW
    IAM --> MESH
```

## 7. Components

Gateway/WAF · IAM (Keycloak/Auth0) · service mesh (mTLS) · policy engine (OPA) · secrets manager (Vault/KMS) · audit → SIEM (M3) · threat model docs · SBOM/dependency scanning · runtime monitoring.

## 8. Workflows

- **Threat-model a change:** DFD + trust boundaries → STRIDE per element → mitigations → residual-risk signoff.
- **Onboard a secret:** store in Vault → issue dynamic/short-lived cred → app fetches at runtime → rotate/revoke → audit.
- **Add an authz rule:** write Rego policy → test → deploy to OPA → enforce at boundary → log decisions.
- **Incident:** detect (SIEM) → contain (revoke tokens/secrets) → eradicate → learn (update threat model).

## 9. Design principles

- **Least privilege** everywhere (identities, tokens, secrets, tools).
- **Verify explicitly**; assume breach; short-lived credentials.
- **Externalize policy** (OPA) — testable, auditable, not hard-coded.
- **Defense-in-depth** — no single control trusted.
- **Auditable** — every security decision logged to the SIEM.

## 10. Best practices

- Enforce object- and function-level authz per request (BOLA/BFLA are the top API risks).
- Rotate + scope secrets; never log tokens/keys; use dynamic secrets.
- Rate-limit + quota to prevent resource-exhaustion abuse (incl. model-issued queries).
- Validate all input at trust boundaries; safe error handling (no stack traces to clients).
- Threat-model early + on change; keep the model living, not a one-off doc.

## 11. Security considerations

- This *is* the security chapter — but note cross-cutting risks: supply chain (dependencies/SBOM), misconfiguration (secure defaults), key management (KMS), and insider/agent misuse (audit + least privilege).
- LLM-specific: prompt injection, excessive agency, data exfiltration (feature-020) are first-class threats here.

## 12. Performance considerations

- mTLS + policy checks add latency — cache policy decisions/tokens, terminate TLS efficiently.
- Rate limiting protects capacity; dynamic-secret issuance should be low-latency (cache leases).
- Security telemetry volume is high → sample/route to SIEM efficiently (M4 pipelines).

## 13. Real-world examples

- **BOLA fix:** enforce per-object ownership check in the standardization layer before returning a record.
- **Zero-trust service call:** agent → gateway (OIDC) → mTLS → MCP server → OPA authz → Vault-issued short-lived SIEM cred.
- **Secret rotation:** DB creds rotated hourly via Vault dynamic secrets; no static passwords anywhere.

## 14. Practical implementations

**OPA/Rego policy for per-tool authz (conceptual):**

```rego
package mcp.authz

default allow := false

allow if {                                  # read tools: need siem:read scope
    input.tool in {"search_logs", "get_incident"}
    "siem:read" in input.token.scopes
}

allow if {                                  # destructive tool: scope + explicit approval
    input.tool == "restart_pod"
    "k8s:write" in input.token.scopes
    input.approval == true
}
```

**Dynamic secret fetch (Vault, conceptual):**

```python
# No static creds. Fetch a short-lived, scoped credential at runtime; auto-expires.
lease = vault.read("database/creds/siem-readonly")   # dynamic secret
conn = connect(user=lease["username"], password=lease["password"])  # rotates on expiry
# ponytail: relies on Vault lease TTL for rotation; ceiling: long-running conns outlive lease;
# upgrade: refresh connection on lease renewal / use a connection proxy.
```

## 15. Interview questions

1. Walk through threat-modelling the SIEM→MCP→agent flow with STRIDE.
2. Top OWASP API Security risks and how you mitigate BOLA/BFLA.
3. What does zero trust change vs perimeter security? How do you implement it here?
4. How do dynamic secrets + rotation beat static credentials?
5. Why externalize authz to OPA instead of hard-coding checks?
6. Map the OWASP LLM Top 10 onto the M5 agent/MCP build.
7. Describe a defense-in-depth stack for this platform.

## 16. Quiz questions (answers in `quizzes/m6-security-integration-answers.md`)

- **(A · MCQ)** The #1 API risk (broken object-level authz) is abbreviated: (a)SSRF (b)BOLA (c)CSRF (d)XXE
- **(A · MCQ)** Zero trust's core maxim is: (a)trust the network (b)never trust, always verify (c)perimeter only (d)allow by default
- **(A · Conceptual)** Why use dynamic, short-lived secrets over static credentials?
- **(A · Scenario)** Threat-model (STRIDE) an MCP write tool exposed over HTTP; list mitigations.
- **(A · Debugging)** An agent exfiltrated data via a tool. Which OWASP LLM risks apply and how do you close them?

## 17. Exercises (see `exercises/m6-security-integration.md` E1–E4)

1. Threat-model the SIEM MCP + agent (DFD + STRIDE + mitigations).
2. Write OPA/Rego policies for per-tool authz; test allow/deny cases.
3. Move all project secrets to Vault/KMS (dynamic + rotation); prove none in code/logs.
4. Map OWASP API + LLM Top 10 to concrete controls in your M5 project.

## 18. Milestone exercises (M6 project)

- Add a security layer to the standardization layer: OIDC authn, OPA authz, Vault-issued per-integration creds, audit to SIEM.

## 19. References (official)

- **OWASP API Security Top 10** — <https://owasp.org/API-Security/>
- **OWASP Top 10 for LLM Applications** — <https://owasp.org/www-project-top-10-for-large-language-model-applications/>
- **NIST SP 800-207 Zero Trust Architecture** — <https://csrc.nist.gov/pubs/sp/800/207/final>
- **OPA / Rego** — <https://www.openpolicyagent.org/docs/> · **HashiCorp Vault** — <https://developer.hashicorp.com/vault/docs>
- **Keycloak** — <https://www.keycloak.org/documentation> · foundations in feature-003 (RFC 6749/6750/7519/8705)

## 20. Revision notes (also `revisions/m6.md`)

- Security engineering hardens the whole platform: OWASP (Web/API/LLM), threat modelling, zero trust, secrets, platform security.
- Threat model = DFD + trust boundaries + STRIDE + mitigations; do it on SIEM→MCP→agent.
- Zero trust: verify explicitly, least privilege, mTLS, short-lived tokens, assume breach.
- Secrets: Vault/KMS, dynamic + rotated + audited; never in code/logs.
- Platform security = defense-in-depth: gateway/WAF → mTLS mesh → OPA authz → Vault → audit→SIEM; IAM via Keycloak/Auth0.
- LLM risks (injection, excessive agency, exfiltration, insecure output) are first-class (OWASP LLM Top 10).

---

## Recommended target level

**Advanced** (`learning_plan.md` L646). Reason about system-wide threats + controls, not just endpoint auth.

## Completion criteria (Week 21)

- [ ] C1–C7 met.
- [ ] Exercises E1–E4 done.
- [ ] Week-21 quiz ≥ 80%.
- [ ] Security layer (OIDC + OPA + Vault + audit) added to the M6 project.
