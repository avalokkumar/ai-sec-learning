# Threat Modeling and Platform Security

> **Domain:** security
> **Target level:** Advanced
> **Source specs:** feature-021 (Week 21) — planning/ai-native-security-platform-engineer/features/feature-021-security-engineering.md
> **Prerequisites:** [[owasp-and-api-security]], [[rbac-abac-zerotrust]], [[mtls]]
> **Feeds into:** [[mcp-security]], [[api-standardization]]

---

## 1. Introduction

**Threat modeling** is the systematic practice of taking an attacker's view of a system *before* it ships: draw the system as a **data-flow diagram (DFD)** with trust boundaries, apply **STRIDE** to each element and flow, and record mitigations plus residual risk. **Platform security** is the resulting posture — **defense-in-depth**: gateway/WAF → mTLS mesh → per-service policy → secrets → audit → monitoring, so no single control is trusted alone. This note ties the whole security domain together as a system-wide discipline (feature-021), applied to the SIEM → MCP → agent path.

## 2. Learning objectives

- Build a **DFD** with trust boundaries for the SIEM + MCP + agent architecture.
- Apply **STRIDE** to each element/flow and produce mitigations + residual risk (C2).
- Produce a **defense-in-depth** diagram for the platform (C7).
- Explain how the layers (IdP, mesh, OPA, Vault, SIEM) compose into a coherent posture.
- Keep the threat model **living** — updated on change and after incidents.

## 3. Why this topic exists

M1–M5 built the platform; its power is also its attack surface — a model can call tools, tools hold credentials, APIs aggregate hundreds of integrations, and one weak boundary compromises everything. Bolting auth onto one endpoint is not security. Threat modeling finds the weaknesses methodically instead of hoping a pentest catches them; platform security composes many imperfect controls so a single failure isn't fatal. This is the discipline that makes the *whole system* trustworthy (feature-021), delivering the role goal of secure authN/authZ for APIs and MCP tools.

## 4. Industry adoption

**STRIDE** originated at Microsoft and anchors its SDL threat-modeling practice; **Microsoft Threat Modeling Tool** and **OWASP Threat Dragon** automate DFD+STRIDE. **PASTA** and **attack trees** are alternative methodologies; **MITRE ATT&CK** catalogs real adversary techniques for enrichment. Defense-in-depth is standard in cloud-native security orgs; the layer tools named by the role are **Keycloak/Auth0** (IAM), service meshes (mTLS), **OPA** (policy), **Vault/KMS** (secrets), and a SIEM (audit/detection).

## 5. Architecture overview — defense-in-depth

Every request crosses layered, independent controls; each layer assumes the others may fail.

```mermaid
flowchart TD
    U[User / Agent] --> GW[API Gateway: authn + WAF + rate limit]
    GW -->|mTLS| MESH[Service mesh: identity per service]
    MESH --> SVC[Service / MCP server]
    SVC --> OPA[OPA: policy-as-code authz]
    SVC --> VAULT[Vault/KMS: dynamic short-lived secrets]
    SVC --> API[Downstream integration APIs - least privilege]
    SVC --> AUD[(Audit -> SIEM: detect misuse)]
    IAM[Keycloak/Auth0: identities + OIDC tokens] --> GW
    IAM --> MESH
```

## 6. Core concepts

### 6.1 The threat-modeling workflow

```mermaid
flowchart LR
    S[Scope the system] --> D[Draw DFD + trust boundaries]
    D --> T[Apply STRIDE per element/flow]
    T --> M[Enumerate mitigations]
    M --> R[Record residual risk + sign off]
    R --> L[Living model: revisit on change / incident]
    L --> D
```

Four questions (Shostack): *What are we building? What can go wrong? What are we going to do about it? Did we do a good job?*

### 6.2 Data-flow diagram (DFD) + trust boundaries

A DFD has four element types: **external entities** (users, agents, third-party APIs), **processes** (services, MCP servers), **data stores** (SIEM index, secrets), and **data flows** (the arrows). A **trust boundary** is where trust level changes — internet↔gateway, gateway↔mesh, service↔Vault, agent↔tool. Threats concentrate on flows that **cross** boundaries.

### 6.3 STRIDE

| Threat | Violates | Example on SIEM→MCP→agent | Mitigation |
| ------ | -------- | ------------------------- | ---------- |
| **S**poofing | Authentication | Impersonate the agent to an MCP tool | OIDC tokens, mTLS identity ([[mtls]]) |
| **T**ampering | Integrity | Alter a tool request/response in transit | TLS/mTLS, signatures, input validation |
| **R**epudiation | Non-repudiation | Deny issuing a destructive tool call | Audit logs to SIEM, signed requests |
| **I**nformation disclosure | Confidentiality | Tool leaks SIEM data / secrets | Least privilege, redaction, encryption |
| **D**enial of service | Availability | Flood the SIEM query tool | Rate limits/quotas ([[owasp-and-api-security]]) |
| **E**levation of privilege | Authorization | Agent invokes an admin/destructive tool | Scoped tools, OPA authz, approval gates |

Apply STRIDE to each element and each boundary-crossing flow; not every letter applies to every element.

### 6.4 Applying it to SIEM → MCP → agent

The critical path: agent → gateway (OIDC) → mTLS → MCP server → OPA authz → Vault-issued short-lived SIEM cred → SIEM. STRIDE surfaces the AI-specific threats too — **prompt injection** (spoofing/tampering of intent), **excessive agency** (elevation), **data exfiltration** (information disclosure) — the OWASP LLM Top 10 mapped onto the M5 build ([[owasp-and-api-security]], [[mcp-security]]).

### 6.5 Defense-in-depth (platform security posture)

Layered, independent controls so no single failure is fatal:

1. **Edge** — gateway: authn, WAF, rate limiting, schema validation.
2. **Transport** — mTLS mesh: identity per service, encrypted east-west ([[mtls]]).
3. **Decision** — OPA policy-as-code authz at each service ([[rbac-abac-zerotrust]]).
4. **Secrets** — Vault/KMS: dynamic, short-lived, rotated creds.
5. **Identity** — Keycloak/Auth0 issues OIDC tokens/identities.
6. **Detection** — audit every security decision to the SIEM; runtime monitoring.

### 6.6 Living model + supply chain

The threat model is not a one-off artifact: revisit on every architecture change and after every incident (detect → contain → eradicate → learn → update the model). Include cross-cutting concerns: **supply chain** (dependencies/SBOM/scanning), **secure defaults**, **key management** (KMS), and **insider/agent misuse** (audit + least privilege).

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Threat modeling | Structured discovery of what can go wrong + mitigations. |
| DFD | Data-flow diagram: entities, processes, stores, flows. |
| Trust boundary | Where trust level changes; threats concentrate here. |
| STRIDE | Spoofing, Tampering, Repudiation, Info disclosure, DoS, Elevation. |
| Residual risk | Risk remaining after mitigations; explicitly accepted. |
| Defense-in-depth | Layered independent controls; no single point of trust. |
| Attack surface | The set of points an attacker can target. |
| SBOM | Software Bill of Materials — dependency inventory. |
| PEP / PDP | Enforcement / decision points ([[rbac-abac-zerotrust]]). |
| Living model | A threat model kept current with the system. |

## 8. Dependencies

```mermaid
flowchart LR
    OW[[[owasp-and-api-security]]<br/>risk catalog] --> TM[threat-modeling-and-platform-security]
    AZ[[[rbac-abac-zerotrust]]<br/>authz + zero trust layer] --> TM
    M[[[mtls]]<br/>transport identity layer] --> TM
    J[[[jwt-and-tokens]]<br/>identity carrier] --> TM
    TM --> MCP[[[mcp-security]]<br/>agent/tool threat surface]
    TM --> STD[[[api-standardization]]<br/>uniform, hardened APIs]
```

Threat modeling consumes the OWASP risk catalog and composes the authz/mTLS/token layers into a whole-platform posture; it directly informs MCP tool security and standardized API hardening.

## 9. Design principles

- **Least privilege everywhere** — identities, tokens, secrets, and tools.
- **Verify explicitly; assume breach** — short-lived credentials, continuous verification.
- **Externalize policy** (OPA) — testable, auditable, not hard-coded.
- **Defense-in-depth** — no single control trusted; expect layers to fail.
- **Auditable** — every security decision logged to the SIEM.
- **Threat-model early and continuously** — a living model, not a one-off doc.

## 10. Real-world examples

- **Zero-trust service call:** agent → gateway (OIDC) → mTLS → MCP server → OPA authz → Vault-issued short-lived SIEM cred → SIEM — every hop authenticated, authorized, encrypted, logged.
- **Secret rotation:** DB creds rotated hourly via Vault dynamic secrets; no static passwords anywhere.
- **Incident learning loop:** an agent exfiltrates data via a tool → SIEM detects → tokens/secrets revoked → threat model updated with the new attack path + a scoping mitigation.

## 11. Best practices

- Threat-model at design and on every significant change; keep the DFD current.
- Apply STRIDE **per boundary-crossing flow**, not just per component.
- Record **residual risk** explicitly and get sign-off — don't pretend it's zero.
- Compose the full defense-in-depth stack; test that a single-layer failure isn't catastrophic.
- **Audit all security decisions to the SIEM**; alert on denials and anomalies.
- Include supply chain (SBOM/scanning) and secure defaults in scope.
- Rehearse the incident loop; feed lessons back into the model.

## 12. Security considerations

This is the synthesizing chapter; cross-cutting risks to keep in scope:

| Risk | Mitigation |
| ---- | ---------- |
| Missed boundary / unmodeled flow | Systematic DFD + STRIDE per crossing; peer review. |
| Single-layer over-reliance | Defense-in-depth; assume each control can fail. |
| Supply-chain compromise | SBOM, dependency scanning, pinned/verified builds. |
| Insider / agent misuse | Least privilege, audit, approval gates for destructive actions. |
| Stale model | Living model; revisit on change/incident. |
| LLM-specific (injection, excessive agency, exfiltration) | Untrusted-content model, scoped tools, output validation ([[mcp-security]]). |

## 13. Performance considerations

- Threat modeling is a **design-time** cost, not a runtime one — cheap relative to a breach.
- The posture's runtime cost is the sum of its layers: mTLS handshakes, policy checks, secret issuance — cache decisions/tokens/leases and reuse connections ([[mtls]], [[rbac-abac-zerotrust]]).
- Security telemetry volume is high → sample/route efficiently to the SIEM (data-pipeline concern).
- Rate limiting both costs and protects — it caps the expensive downstream work.

## 14. Common mistakes

- Treating the threat model as a one-time document, never updated.
- Modeling components but not the **flows that cross trust boundaries** (where the threats are).
- Applying STRIDE mechanically without proposing concrete mitigations or accepting residual risk.
- Relying on the perimeter — trusting all east-west traffic ("crunchy shell, soft center").
- Ignoring AI-specific threats (prompt injection, excessive agency) in an agentic platform.
- No audit trail → an incident can't be detected, attributed, or reconstructed.
- Skipping supply-chain and misconfiguration risks entirely.

## 15. Practical implementations

**STRIDE-per-element worksheet (Markdown, a living artifact):**

```markdown
## Element: MCP server (process) — flow: agent -> MCP tool (crosses agent|platform boundary)
| STRIDE | Threat                                  | Mitigation                          | Residual |
| ------ | --------------------------------------- | ----------------------------------- | -------- |
| S      | Agent identity spoofed to tool          | OIDC token + mTLS client cert       | Low      |
| T      | Tool arguments tampered in transit      | mTLS; server-side schema validation | Low      |
| R      | Destructive call denied by caller       | Signed request + audit to SIEM      | Low      |
| I      | Tool returns un-redacted SIEM PII       | Field authz + redaction per domain  | Medium   |
| D      | Query-tool flooded by the agent         | Rate limit + per-agent quota        | Low      |
| E      | Agent invokes destructive tool          | Scoped tools + OPA + human approval | Low      |
```

**OPA per-tool authz (the E/EoP mitigation, Rego):**

```rego
package mcp.authz
default allow := false

allow if {                                  # read tools: scope only
    input.tool in {"search_logs", "get_incident"}
    "siem:read" in input.token.scopes
}
allow if {                                  # destructive tool: scope + explicit approval
    input.tool == "quarantine_host"
    "host:write" in input.token.scopes
    input.approval == true
}
```

**Dynamic secret fetch (the info-disclosure mitigation, Vault):**

```python
# No static creds; short-lived, scoped, auto-expiring credential fetched at runtime.
lease = vault.read("database/creds/siem-readonly")
conn = connect(user=lease["username"], password=lease["password"])
# rotates on lease expiry; revoke immediately on incident
```

## 16. Hands-on exercises

From `planning/.../exercises/m6-security-integration.md` (E1–E4):

- Threat-model the SIEM MCP + agent (DFD + STRIDE + mitigations) (E1).
- Add a security layer to the standardization layer: OIDC + OPA + Vault + audit (M6 project).

Micro-drills:

1. Draw a DFD for the SIEM→MCP→agent path and mark every trust boundary.
2. Fill a STRIDE worksheet for one boundary-crossing flow; assign residual risk to each row.
3. Produce a defense-in-depth diagram and label which OWASP/STRIDE threat each layer mitigates (C7).
4. Run an incident tabletop (agent exfiltration) and update the threat model with the new path.

## 17. Revision notes

- Threat model = **DFD + trust boundaries + STRIDE + mitigations + residual risk**; do it on SIEM→MCP→agent.
- STRIDE: **S**poofing→authn, **T**ampering→integrity, **R**epudiation→audit, **I**nfo disclosure→confidentiality, **D**oS→availability, **E**levation→authz.
- Threats concentrate on **boundary-crossing flows**; four questions: build / go wrong / do about it / did we do well.
- **Defense-in-depth**: gateway/WAF → mTLS mesh → OPA authz → Vault secrets → IAM identity → audit→SIEM. No single control trusted.
- Keep the model **living** — update on change and after every incident (detect→contain→eradicate→learn).
- AI threats are first-class: prompt injection, excessive agency, exfiltration (OWASP LLM Top 10).

## 18. Interview questions

1. Walk through threat-modeling the SIEM→MCP→agent flow with STRIDE.
2. What is a trust boundary and why do threats concentrate there?
3. Map each STRIDE letter to the security property it protects and one mitigation.
4. Describe a defense-in-depth stack for this platform and what each layer defends against.
5. Why must a threat model be a living document?
6. How do you fold OWASP LLM risks (injection, excessive agency) into the model?
7. What is residual risk and how do you handle it?
8. Walk the incident loop and how it feeds back into the threat model.

## 19. References (official)

- **Microsoft STRIDE / Threat Modeling** — <https://learn.microsoft.com/en-us/security/engineering/threat-modeling-tool-threats>
- **OWASP Threat Modeling** — <https://owasp.org/www-community/Threat_Modeling>
- **OWASP Threat Dragon** — <https://owasp.org/www-project-threat-dragon/>
- **NIST SP 800-207 Zero Trust Architecture** — <https://csrc.nist.gov/pubs/sp/800/207/final>
- **OWASP API Security Top 10** — <https://owasp.org/API-Security/> · **OWASP LLM Top 10** — <https://owasp.org/www-project-top-10-for-large-language-model-applications/>
- **HashiCorp Vault** — <https://developer.hashicorp.com/vault/docs> · **OPA** — <https://www.openpolicyagent.org/docs/>

## 20. Completion criteria

- [ ] Build a DFD with trust boundaries for the SIEM + MCP + agent architecture.
- [ ] Apply STRIDE per element/flow with mitigations and residual risk (C2).
- [ ] Produce a defense-in-depth diagram for the platform (C7).
- [ ] Explain how IdP, mesh, OPA, Vault, and SIEM compose into one posture.
- [ ] Keep the threat model living — updated on change and after incidents.
