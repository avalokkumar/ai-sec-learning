# OWASP and API Security

> **Domain:** security
> **Target level:** Advanced
> **Source specs:** feature-021 (Week 21) — planning/ai-native-security-platform-engineer/features/feature-021-security-engineering.md
> **Prerequisites:** [[oauth2-and-oidc]], [[jwt-and-tokens]], [[rbac-abac-zerotrust]]
> **Feeds into:** [[threat-modeling-and-platform-security]], [[mcp-security]], [[api-standardization]]

---

## 1. Introduction

The **OWASP API Security Top 10 (2023)** is the common vocabulary for API risk — a ranked list of the ways real APIs get breached, most of them **authorization** failures rather than exotic exploits. This note maps each risk to concrete controls in the platform (gateway + per-service), and connects to the **OWASP Top 10 for LLM Applications** because the platform exposes tools to AI agents. Security engineering (feature-021) uses these lists to enumerate the attack surface and prove each risk has a mitigation.

## 2. Learning objectives

- Recite the **OWASP API Security Top 10 (2023)** and explain each risk (C1).
- Map every API risk to a **concrete control** in the platform (gateway/service/policy).
- Distinguish **BOLA** (object-level) from **BFLA** (function-level) from **BOPLA** (property-level) — the top authorization failures.
- Apply the **OWASP LLM Top 10** to the M5 agent/MCP surface (injection, excessive agency) (C6).
- Enforce input validation, rate limiting/quotas, and safe error handling at trust boundaries.

## 3. Why this topic exists

APIs are now the primary attack surface: they expose object identifiers, business functions, and — in this platform — tools an AI agent can invoke. Most breaches aren't crypto breaks; they're **missing authorization checks** (an API returns object `124` when you're only entitled to `123`). OWASP distilled the field's failures into a ranked checklist so teams share a language for risk and don't re-learn the same lessons. For an AI-native platform, the LLM Top 10 extends that to prompt injection and excessive agency — new failure modes that classic API security misses.

## 4. Industry adoption

The OWASP API Security Top 10 (2019, updated 2023) is referenced by API gateway vendors (Kong, Apigee, AWS API Gateway), scanners (**42Crunch**, **OWASP ZAP**), and compliance frameworks. The **OWASP LLM Top 10** (2023+) is the emerging standard for AI-application risk, cited across the LLM-security tooling space. OWASP itself is a vendor-neutral nonprofit; these lists are the industry's shared risk taxonomy.

## 5. Architecture overview

Controls layer from the edge inward — the same defense-in-depth spine as [[threat-modeling-and-platform-security]], viewed as where each OWASP risk is mitigated.

```mermaid
flowchart TD
    A[Client / Agent] --> GW[Gateway: authn, TLS, rate limit, WAF, schema validation]
    GW -->|API4 quotas · API8 config · API7 SSRF egress| SVC[Service]
    SVC -->|API1 BOLA: per-object owner check| OBJ{Object authz}
    SVC -->|API5 BFLA: per-function role check| FN{Function authz}
    SVC -->|API3 BOPLA: field-level filtering| PROP{Property authz}
    OBJ --> DATA[(Data)]
    FN --> DATA
    SVC -->|API2 broken auth: JWT/mTLS validation| IDP[IdP / JWKS]
    SVC -->|audit every decision| SIEM[(SIEM)]
```

## 6. Core concepts

### 6.1 OWASP API Security Top 10 (2023)

| ID | Risk | Core control |
| -- | ---- | ------------ |
| **API1** | **BOLA** — Broken Object-Level Authorization | Check the caller owns/may access *this object id* on every request ([[rbac-abac-zerotrust]]). |
| **API2** | **Broken Authentication** | Correct JWT/token validation, strong flows ([[jwt-and-tokens]], [[oauth2-and-oidc]]). |
| **API3** | **BOPLA** — Broken Object Property-Level Authorization | Filter response fields; validate writable properties (no mass assignment). |
| **API4** | **Unrestricted Resource Consumption** | Rate limits, quotas, payload/timeout caps, pagination. |
| **API5** | **BFLA** — Broken Function-Level Authorization | Enforce role/action checks on every function, incl. admin/bulk. |
| **API6** | Unrestricted Access to Sensitive Business Flows | Detect/limit automated abuse of flows (e.g. bulk export). |
| **API7** | **SSRF** — Server-Side Request Forgery | Validate/allowlist outbound URLs; block internal metadata endpoints. |
| **API8** | Security Misconfiguration | Secure defaults, hardened headers, no verbose errors, patched deps. |
| **API9** | Improper Inventory Management | Track all API versions/environments; retire old/undocumented endpoints. |
| **API10** | Unsafe Consumption of Third-Party APIs | Validate/sanitize data *from* upstreams; don't blindly trust integrations. |

### 6.2 The three authorization failures (the heart of the list)

- **BOLA (API1):** wrong-object access — `GET /incidents/124` succeeds when you may only see `123`. #1 API risk. Fix: object-level ownership/attribute check at the service, not just a valid token.
- **BFLA (API5):** wrong-function access — a low-privilege user hits `DELETE /users/5` or an admin-only endpoint. Fix: function/role check on *every* operation.
- **BOPLA (API3):** wrong-property access — reading fields you shouldn't (`salary`) or writing fields you shouldn't (**mass assignment** of `isAdmin=true`). Fix: explicit field allowlists on input and output.

A valid token is not authorization — these all pass authentication and fail at the object/function/property check.

### 6.3 Resource consumption & business-flow abuse (API4, API6)

Uncapped requests, large payloads, deep pagination, or expensive queries exhaust capacity (DoS/cost). Controls: **rate limiting**, **quotas**, size/time limits, and — for AI — bounding **model-issued** query volume. API6 adds abuse of legitimate flows at machine speed (scraping, bulk export).

### 6.4 SSRF and third-party trust (API7, API10)

**SSRF:** an attacker makes the server fetch an attacker-chosen URL — often the cloud metadata endpoint (`169.254.169.254`) to steal credentials. Control: allowlist egress, block link-local/internal ranges. **API10:** treat data returned *by* integrations as untrusted input — validate and sanitize it (ties to [[api-standardization]]).

### 6.5 Misconfiguration & inventory (API8, API9)

Secure defaults, minimal surface, hardened TLS/headers, no stack traces to clients, patched dependencies (SBOM). Track every API version/env; **shadow** and **zombie** APIs (undocumented/deprecated-but-live) are prime targets — versioning discipline lives in the `apis` domain.

### 6.6 OWASP LLM Top 10 (M5 tie-in)

The platform exposes MCP tools to agents, adding AI-specific risks:

- **Prompt Injection** — untrusted content (RAG docs, tool output) hijacks the model. Treat all tool/RAG content as untrusted.
- **Excessive Agency** — the agent can do too much. Scope tools, add budgets and human approval for destructive actions.
- **Insecure Output Handling** — downstream trusts model output blindly. Validate structured output before acting.
- **Sensitive Information Disclosure** — model leaks secrets/PII. Redact and authorize per data domain.

These map onto the M5 build and are enforced with the same authz/secrets discipline as the API list; see [[mcp-security]].

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| BOLA | Broken Object-Level Authorization (API1). |
| BFLA | Broken Function-Level Authorization (API5). |
| BOPLA | Broken Object Property-Level Authorization (API3). |
| Mass assignment | Client sets fields it shouldn't (a BOPLA write). |
| SSRF | Server tricked into fetching an attacker URL (API7). |
| Rate limiting / quota | Caps on request rate / total usage (API4). |
| Shadow / zombie API | Undocumented / deprecated-but-live endpoint (API9). |
| Prompt injection | Untrusted content subverting an LLM. |
| Excessive agency | An agent with more capability/autonomy than needed. |
| WAF | Web Application Firewall at the edge. |

## 8. Dependencies

```mermaid
flowchart LR
    O[[[oauth2-and-oidc]]] --> OW[owasp-and-api-security]
    J[[[jwt-and-tokens]]] --> OW
    AZ[[[rbac-abac-zerotrust]]<br/>fixes BOLA/BFLA/BOPLA] --> OW
    OW --> TM[[[threat-modeling-and-platform-security]]<br/>risk enumeration]
    OW --> MCP[[[mcp-security]]<br/>LLM Top 10]
    OW --> STD[[[api-standardization]]<br/>consistent validation]
```

Authorization (RBAC/ABAC) supplies the fix for the top three risks; OWASP feeds the threat model and the MCP/LLM controls, and standardized APIs make validation uniform.

## 9. Design principles

- **A valid token is not authorization** — always check object, function, and property access.
- **Default deny; least privilege** at every boundary.
- **Validate all input at trust boundaries**; allowlist, don't blocklist.
- **Fail safe** — generic errors to clients, details to logs (not stack traces).
- **Enforce at the gateway *and* per service** — defense-in-depth, no single chokepoint trusted.
- **Treat AI tool/RAG content and third-party data as untrusted input.**

## 10. Real-world examples

- **BOLA:** the classic breach — incrementing an `id` in the URL returns other users' records; fixed by a per-object ownership check in the standardization layer before returning data.
- **SSRF → metadata theft:** an image-fetch feature pointed at `169.254.169.254` leaks cloud creds (as in the Capital One breach pattern).
- **Mass assignment:** a profile-update endpoint accepts `role=admin` because it binds the whole request body to the model.
- **LLM prompt injection:** a malicious document in a RAG store instructs the agent to call a destructive tool.

## 11. Best practices

- Enforce **object- and function-level** authz on every request (API1/API5 are the top risks).
- Explicit **field allowlists** for input (anti-mass-assignment) and output (no over-exposure) — API3.
- **Rate-limit + quota** every endpoint, including AI-issued query volume — API4/API6.
- **Allowlist egress**, block link-local/metadata ranges — API7.
- **Secure defaults**, hardened headers, patched deps + SBOM, no verbose errors — API8.
- Maintain an **API inventory**; retire shadow/zombie endpoints — API9.
- For agents: **scope tools**, add **budgets + approval** for destructive actions, validate structured output — LLM Top 10.

## 12. Security considerations

This *is* the API-security chapter; the cross-cutting risks it introduces:

| Risk | Mitigation |
| ---- | ---------- |
| Object/function/property authz bypass | Per-request checks at the service (see [[rbac-abac-zerotrust]]). |
| Resource exhaustion / cost abuse | Rate limits, quotas, size/time caps, pagination. |
| SSRF credential theft | Egress allowlist; block internal/metadata IPs. |
| Misconfiguration / verbose errors | Secure defaults, generic errors, patched deps. |
| Untrusted upstream / tool data | Validate + sanitize all inbound data. |
| Prompt injection / excessive agency | Untrusted-content model, scoped tools, approval gates. |

Detection: audit authz denials and anomalies to the SIEM; threat-model the surface in [[threat-modeling-and-platform-security]].

## 13. Performance considerations

- Object-level checks add a lookup per request → cache ownership/attribute decisions (short TTL).
- Rate limiting itself **protects** capacity; enforce cheaply at the gateway (token bucket) before expensive work.
- SSRF egress validation is a fast allowlist check; DNS-rebinding defenses may add a resolve step.
- Input schema validation at the edge rejects bad requests early, saving downstream cost.

## 14. Common mistakes

- Assuming a valid JWT means the caller is authorized for **this** object (BOLA).
- Protecting the UI-visible endpoints but not admin/bulk/hidden ones (BFLA).
- Binding the whole request body to a model (mass assignment / BOPLA).
- Returning full objects and filtering in the client — sensitive fields leak (BOPLA read).
- No rate limits → trivial DoS and runaway AI query cost.
- Following user-supplied URLs server-side without an allowlist (SSRF).
- Treating LLM/tool output or third-party API data as trusted.

## 15. Practical implementations

**BOLA fix — per-object ownership check (Python/FastAPI):**

```python
@app.get("/v1/incidents/{iid}")
def get_incident(iid: str, user=Depends(current_user)):
    inc = repo.get(iid)
    if inc is None or inc.owner_team not in user.teams:   # API1 object-level check
        raise HTTPException(404)     # 404 not 403 — don't confirm existence
    return public_view(inc)          # API3: filtered fields only
```

**Anti-mass-assignment (BOPLA write) — explicit allowlist:**

```python
ALLOWED = {"title", "severity", "notes"}        # never "owner", "role", "isAdmin"
patch = {k: v for k, v in body.items() if k in ALLOWED}
repo.update(iid, patch)
```

**Rate limiting + egress allowlist (gateway config sketch, YAML):**

```yaml
rate_limit: { requests_per_min: 120, burst: 20 }     # API4
egress_allowlist:                                     # API7 SSRF defense
  - api.partner.example.com
deny_cidr: ["169.254.0.0/16", "10.0.0.0/8"]           # block metadata/internal
error_response: { verbose: false }                    # API8 no stack traces
```

## 16. Hands-on exercises

From `planning/.../exercises/m6-security-integration.md` (E1–E4):

- Map OWASP API + LLM Top 10 to concrete controls in your M5 project (E4).

Micro-drills:

1. Build a deliberately BOLA-vulnerable endpoint, exploit it by id-swap, then fix it with an ownership check.
2. Demonstrate mass assignment (`role=admin`) then add a field allowlist.
3. Add rate limiting and prove requests beyond the cap get `429`.
4. Point a URL-fetch feature at `169.254.169.254`, then block it with an egress allowlist.
5. Craft a RAG document that attempts prompt injection; add an untrusted-content boundary.

## 17. Revision notes

- OWASP API Top 10 (2023) is mostly **authorization** failures: **API1 BOLA** (object), **API5 BFLA** (function), **API3 BOPLA** (property).
- API2 broken auth, API4 resource consumption, API6 business-flow abuse, API7 SSRF, API8 misconfig, API9 inventory, API10 unsafe upstream consumption.
- A valid token ≠ authorization — check object/function/property every request.
- Controls: per-object authz, field allowlists, rate limits/quotas, egress allowlist, secure defaults, API inventory.
- **LLM Top 10** (M5): prompt injection, excessive agency, insecure output handling, sensitive disclosure → untrusted content, scoped tools + approval, output validation, redaction.

## 18. Interview questions

1. What's the #1 API risk, and why is BOLA so common? How do you fix it?
2. Distinguish BOLA, BFLA, and BOPLA with an example of each.
3. What is mass assignment and how do you prevent it?
4. Explain SSRF and how it leads to cloud credential theft; how do you defend it?
5. Why isn't a valid access token sufficient for authorization?
6. Map the OWASP LLM Top 10 onto an agent that calls SIEM tools.
7. How do rate limiting and quotas protect an AI-driven API from cost abuse?
8. What are shadow/zombie APIs and why do they matter (API9)?

## 19. References (official)

- **OWASP API Security Top 10 (2023)** — <https://owasp.org/API-Security/>
- **OWASP Top 10 (web)** — <https://owasp.org/www-project-top-ten/>
- **OWASP Top 10 for LLM Applications** — <https://owasp.org/www-project-top-10-for-large-language-model-applications/>
- **OWASP ASVS** (Application Security Verification Standard) — <https://owasp.org/www-project-application-security-verification-standard/>
- **OWASP Cheat Sheet Series** — <https://cheatsheetseries.owasp.org/>
- Foundations: RFC 6749/6750/7519 (see [[oauth2-and-oidc]], [[jwt-and-tokens]]).

## 20. Completion criteria

- [ ] Recite the OWASP API Security Top 10 (2023) and explain each (C1).
- [ ] Map each API risk to a concrete platform control.
- [ ] Distinguish BOLA / BFLA / BOPLA with fixes.
- [ ] Apply the OWASP LLM Top 10 to the M5 agent/MCP surface (C6).
- [ ] Implement object/function/property authz, rate limiting, and SSRF egress controls.
