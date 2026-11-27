# RBAC, ABAC, and Zero Trust

> **Domain:** security
> **Target level:** Advanced
> **Source specs:** feature-003 (Week 3), feature-021 (Week 21) — planning/ai-native-security-platform-engineer/features/
> **Prerequisites:** [[oauth2-and-oidc]], [[jwt-and-tokens]], [[mtls]]
> **Feeds into:** [[owasp-and-api-security]], [[threat-modeling-and-platform-security]], [[mcp-security]]

---

## 1. Introduction

Authentication ([[oauth2-and-oidc]], [[jwt-and-tokens]]) proves *who* a principal is; **authorization** decides *what* it may do. **RBAC** (Role-Based Access Control) grants permissions via roles; **ABAC** (Attribute-Based Access Control) decides from attributes of subject, resource, action, and context via policy. **Zero Trust** (NIST SP 800-207) is the enclosing model — "never trust, always verify" — where no request is trusted by network position. **Secrets management** (Vault/KMS) supplies the credentials all of this depends on, without ever putting them in code or logs.

## 2. Learning objectives

- Model the same access rule in **RBAC** and in **ABAC**, and state each one's tradeoffs (C5).
- Express authorization as **policy-as-code** (OPA/Rego) and enforce it at a boundary.
- State the tenets of **Zero Trust** (NIST SP 800-207) and one concrete enforcement mechanism each (C6).
- Manage secrets with **Vault/KMS**: no plaintext, rotation, dynamic/short-lived credentials (feature-021 C4).
- Place authorization correctly: coarse scopes at the token, fine-grained object/function checks at the service.

## 3. Why this topic exists

Identity alone is worthless without a decision: an authenticated agent that can call *any* SIEM tool is as dangerous as no auth at all. As the platform grows to hundreds of integrations, users, services, and AI agents, hard-coded `if role == "admin"` checks become unmaintainable and unauditable. RBAC/ABAC externalize and standardize the decision; Zero Trust removes the assumption that "internal" traffic is safe; secrets management removes the static credentials that leak. Together they make **least privilege** enforceable and provable.

## 4. Industry adoption

**RBAC** is native to Kubernetes (`Role`/`RoleBinding`), cloud IAM, and databases. **ABAC** underpins AWS IAM conditions, XACML systems, and modern policy engines. **OPA (Open Policy Agent)** with **Rego** is the de-facto policy-as-code engine (a CNCF graduated project), often run as a sidecar or via the Kubernetes Gatekeeper admission controller. **Zero Trust** is codified by **NIST SP 800-207** and productized by Google BeyondCorp, Cloudflare, Zscaler. **HashiCorp Vault** and cloud **KMS** (AWS/GCP/Azure) are the standard secrets/keys stores named by the role.

## 5. Architecture overview

Authorization splits into a **Policy Decision Point (PDP)** that evaluates policy and a **Policy Enforcement Point (PEP)** at the boundary that calls it and enforces the verdict.

```mermaid
flowchart TD
    C[Client / Agent] -->|request + token| PEP[PEP: gateway / service middleware]
    PEP -->|subject, action, resource, context| PDP[PDP: OPA policy engine]
    POL[(Rego policies)] --> PDP
    PDP -->|allow / deny| PEP
    PEP -->|allow -> proceed| SVC[Protected resource]
    PEP -->|deny -> 403| C
    VAULT[Vault / KMS: dynamic short-lived secrets] --> SVC
    PDP -.->|log decision| AUD[(Audit -> SIEM)]
```

The PEP enforces; the PDP decides; policies are versioned code; every decision is auditable.

## 6. Core concepts

### 6.1 RBAC

Permissions are grouped into **roles**; principals are assigned roles: `user → role → permissions`. Simple, coarse, easy to audit ("who has role X?"). Struggles with contextual rules ("only during business hours", "only records you own") and suffers **role explosion** when fine distinctions multiply.

### 6.2 ABAC

Decisions computed from **attributes** and a policy:

- **Subject** attributes: role, department, clearance, team.
- **Resource** attributes: owner, sensitivity, type.
- **Action**: read/write/close/delete.
- **Context/environment**: time, location, device posture, request risk.

Flexible and fine-grained, expresses rules RBAC can't, but harder to reason about and test. In practice systems blend both (roles *are* just one subject attribute).

| Dimension | RBAC | ABAC |
| --------- | ---- | ---- |
| Decision basis | Role assignment | Attributes + policy |
| Granularity | Coarse | Fine, contextual |
| Auditability | Easy (list role holders) | Harder (evaluate policy) |
| Failure mode | Role explosion | Policy complexity |
| Fits | Stable org structures | Dynamic, contextual, per-object rules |

### 6.3 Policy-as-code (OPA / Rego)

Externalize authorization into declarative, versioned, **testable** policies evaluated by OPA. The service (PEP) sends `input` (subject, action, resource, context); OPA returns `allow`/`deny`. Benefits: decisions are decoupled from app code, reviewable, unit-tested, and uniformly enforced across services. Rego expresses both RBAC and ABAC.

### 6.4 Scope vs fine-grained authorization

- **Scopes** (from the token, [[oauth2-and-oidc]]) are **coarse** — "this token may touch the incidents API at all".
- **Object-level (BOLA)** and **function-level (BFLA)** checks are **fine-grained** — "may *this* subject *close* *this specific* incident?" These live at the service/PDP, not the token. Confusing the two is the #1 API risk ([[owasp-and-api-security]]).

### 6.5 Zero Trust (NIST SP 800-207)

Core maxim: **never trust, always verify** — no implicit trust from network location. Tenets applied here:

- **Strong identity for every principal** — users, services, **and agents** (OIDC tokens, mTLS certs).
- **Least privilege / per-session access** — minimal scopes, roles, and tool grants.
- **Verify explicitly, continuously** — authenticate + authorize + encrypt *every* request; short-lived tokens.
- **Micro-segmentation** — mTLS service-to-service ([[mtls]]); no flat trusted network.
- **Assume breach** — limit blast radius, log everything, monitor for misuse (feed the SIEM).

### 6.6 Secrets management (Vault / KMS)

Secrets never live in code, repos, images, env-in-repo, or logs. A secrets manager provides:

- **Centralized encrypted storage** with audited, authorized access.
- **Dynamic secrets** — short-lived, on-demand DB/cloud credentials that auto-expire (no static passwords).
- **Rotation** — automatic, scheduled or on compromise.
- **Encryption-as-a-service / KMS** — keys managed in an HSM-backed store; apps encrypt without holding raw keys.

MCP servers and integration adapters fetch **scoped, short-lived** creds at runtime — key to avoiding the confused-deputy problem ([[mcp-security]]).

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| RBAC | Access via role→permission assignments. |
| ABAC | Access decided from attributes + policy. |
| PDP / PEP | Policy Decision Point / Policy Enforcement Point. |
| Policy-as-code | Authorization as versioned, testable code (Rego). |
| Scope | Coarse permission carried in a token. |
| BOLA / BFLA | Broken object- / function-level authorization. |
| Zero Trust | "Never trust, always verify"; no network-based trust (SP 800-207). |
| Least privilege | Minimal rights needed for the task. |
| Dynamic secret | Short-lived, on-demand credential that auto-expires. |
| KMS | Key Management Service — HSM-backed key store. |
| Confused deputy | A privileged service tricked into misusing its authority. |

## 8. Dependencies

```mermaid
flowchart LR
    O[[[oauth2-and-oidc]]<br/>scopes + identity] --> AZ[rbac-abac-zerotrust]
    J[[[jwt-and-tokens]]<br/>claims as policy input] --> AZ
    M[[[mtls]]<br/>machine identity] --> AZ
    AZ --> OW[[[owasp-and-api-security]]<br/>BOLA/BFLA controls]
    AZ --> TM[[[threat-modeling-and-platform-security]]<br/>defense-in-depth]
    AZ --> MCP[[[mcp-security]]<br/>per-tool authz + scoped secrets]
```

Consumes identity (OIDC/JWT/mTLS) as decision input; supplies the enforcement model that OWASP controls, threat modeling, and MCP tool authorization all build on.

## 9. Design principles

- **Least privilege everywhere** — tokens, roles, secrets, and tool grants minimal by default.
- **Externalize policy** (OPA) — testable, auditable, not hard-coded.
- **Centralize authentication, distribute enforcement** — each service is a PEP.
- **Verify explicitly, assume breach** — short-lived credentials; log every decision to the SIEM.
- **Coarse at the token, fine at the service** — scopes gate the API; object/function checks gate the record.
- **No static secrets** — dynamic, rotated, audited.

## 10. Real-world examples

- **Kubernetes RBAC:** `Role` grants verbs on resources; `RoleBinding` assigns it to a subject (user/group/service account).
- **AWS IAM:** RBAC-ish managed policies plus ABAC via `Condition` blocks on tags/attributes.
- **OPA/Gatekeeper:** admission policies deny non-compliant workloads cluster-wide.
- **Vault dynamic secrets:** DB creds issued per-request with a short lease, rotated automatically.

## 11. Best practices

- Enforce **object- and function-level** authz per request (BOLA/BFLA are the top API risks).
- Write Rego policies with **default deny**; unit-test allow *and* deny cases.
- Give agents/MCP tools **narrow, per-tool** scopes; separate read tools from destructive ones and gate the latter with approval.
- Store all secrets in **Vault/KMS**; prefer **dynamic** creds; rotate; **never log** tokens/keys.
- Keep short-lived tokens + mTLS between services; segment the network.
- **Audit every authorization decision** to the SIEM for detection.

## 12. Security considerations

| Threat | Mitigation |
| ------ | ---------- |
| BOLA (object-level bypass) | Ownership/attribute check per object at the PDP. |
| BFLA (function-level bypass) | Enforce action/role checks on every function, incl. admin. |
| Over-broad scopes / tool grants (agents) | Minimal per-tool scopes; approval gates for destructive actions. |
| Static/leaked secrets | Vault/KMS dynamic secrets, rotation, no secrets in code/logs. |
| Implicit network trust | Zero Trust: mTLS + per-request authz; micro-segmentation. |
| Confused deputy | Scoped, short-lived, per-caller credentials (not shared service creds). |
| Policy drift / untested rules | Policy-as-code with CI tests + review. |

Directly addresses OWASP API #1 (BOLA), #3 (BOPLA), #5 (BFLA) — see [[owasp-and-api-security]].

## 13. Performance considerations

- Run OPA **in-process or as a sidecar** for sub-millisecond decisions; avoid a remote PDP hop per request where latency matters.
- **Cache policy decisions** and token validations with short TTLs; cache Vault leases and refresh before expiry.
- Keep policy `input` small; precompute derived attributes.
- Dynamic-secret issuance must be low-latency — pool/cache leases rather than minting per call.
- mTLS + policy checks add latency (see [[mtls]]) — amortize with connection reuse.

## 14. Common mistakes

- Treating **scopes as fine-grained authz** — they're coarse; object checks must happen at the service.
- Checking authorization only on the "happy path", missing admin or bulk endpoints (BFLA).
- Role explosion: minting a new role per edge case instead of using attributes (ABAC).
- Hard-coding authorization in app logic — unauditable, untestable, inconsistent.
- Static credentials in env vars/config committed to a repo.
- Trusting internal/east-west traffic implicitly (perimeter thinking).
- Not logging deny decisions — losing detection signal.

## 15. Practical implementations

**Same rule in RBAC and ABAC (Rego):**

```rego
package authz
default allow := false

# RBAC: responders may close incidents
allow if {
    input.action == "close"
    input.subject.role == "responder"
}

# ABAC: any subject may close an incident they own, during a shift
allow if {
    input.action == "close"
    input.resource.type == "incident"
    input.resource.owner == input.subject.id
    input.context.on_shift == true
}
```

**PEP calling the PDP (Python sketch):**

```python
def authorize(subject, action, resource, context):
    decision = opa.query("data.authz.allow", input={
        "subject": subject, "action": action,
        "resource": resource, "context": context,
    })
    if not decision:                 # default deny
        raise Forbidden(403)
    audit.log("authz", subject, action, resource, decision)  # -> SIEM
```

**Kubernetes RBAC (read-only incidents role):**

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata: { name: incident-reader, namespace: siem }
rules:
  - apiGroups: [""]
    resources: ["incidents"]
    verbs: ["get", "list", "watch"]   # no create/delete = least privilege
```

**Vault dynamic secret (no static creds):**

```bash
vault read database/creds/siem-readonly   # short-lived, auto-expiring DB creds
# -> username/password with a lease TTL; rotate by re-reading, revoke on lease revoke
```

## 16. Hands-on exercises

From `planning/.../exercises/m1-foundations.md` (E9–E12) and `m6-security-integration.md` (E1–E4):

- Add scope/role (RBAC) checks to write endpoints (E10); write + integrate an OPA policy for one endpoint (E11).
- Write OPA/Rego per-tool authz policies; test allow/deny (M6 E2). Move all secrets to Vault (M6 E3).

Micro-drills:

1. Express "analysts read, owners close" in both RBAC and ABAC; note where each strains.
2. Write a Rego policy with `default deny` and unit-test an allow and a deny case.
3. Issue a Vault dynamic DB credential, use it, and watch the lease expire.
4. Add a per-object ownership check to fix a deliberately BOLA-vulnerable endpoint.

## 17. Revision notes

- AuthZ = what you may do (RBAC/ABAC); AuthN = who you are (OIDC/JWT/mTLS).
- **RBAC** = role→permissions (coarse, easy audit, role explosion). **ABAC** = attributes+policy (fine, contextual, harder to reason).
- **PDP decides, PEP enforces**; OPA/Rego = policy-as-code (default deny, tested, audited).
- Scopes are coarse (token); **object/function** checks are fine (service) — BOLA/BFLA are the top API risks.
- **Zero Trust** (SP 800-207): strong identity per principal, least privilege, verify every request, mTLS segmentation, assume breach.
- **Secrets**: Vault/KMS, dynamic + short-lived + rotated + audited; never in code/logs.

## 18. Interview questions

1. Model "analysts can read, owners can close" in RBAC and in ABAC. What are the tradeoffs?
2. Where do scopes end and object-level authorization begin? Tie it to BOLA/BFLA.
3. Why externalize authorization to OPA instead of hard-coding it?
4. State the Zero Trust tenets (SP 800-207) and one enforcement mechanism for each.
5. How do dynamic, short-lived secrets beat static credentials? What is the confused-deputy problem?
6. PDP vs PEP — what runs where, and how do you keep the decision fast?
7. How would you authorize an AI agent that may query the SIEM but must never delete data?
8. What's role explosion and how does ABAC address it?

## 19. References (official)

- **NIST SP 800-207** Zero Trust Architecture — <https://csrc.nist.gov/pubs/sp/800/207/final>
- **NIST SP 800-162** ABAC — <https://csrc.nist.gov/pubs/sp/800/162/upd2/final>
- **NIST RBAC / INCITS 359** overview — <https://csrc.nist.gov/projects/role-based-access-control>
- **Open Policy Agent / Rego** — <https://www.openpolicyagent.org/docs/>
- **Kubernetes RBAC** — <https://kubernetes.io/docs/reference/access-authn-authz/rbac/>
- **HashiCorp Vault** — <https://developer.hashicorp.com/vault/docs>
- **OWASP API Security Top 10** — <https://owasp.org/API-Security/>

## 20. Completion criteria

- [ ] Model the same rule in RBAC and ABAC and state the tradeoffs (C5).
- [ ] Write and enforce an OPA/Rego policy at a boundary (default deny, tested).
- [ ] State Zero Trust tenets (SP 800-207) with a concrete mechanism each (C6).
- [ ] Manage secrets via Vault/KMS: dynamic, rotated, no plaintext in code/logs.
- [ ] Distinguish coarse scopes from fine-grained object/function authorization.
