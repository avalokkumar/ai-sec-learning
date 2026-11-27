# Mutual TLS and X.509

> **Domain:** security
> **Target level:** Advanced
> **Source specs:** feature-003 (Week 3) — planning/ai-native-security-platform-engineer/features/feature-003-authn-authz.md
> **Prerequisites:** [[networking-tcp-tls-dns]], [[oauth2-and-oidc]], [[jwt-and-tokens]]
> **Feeds into:** [[rbac-abac-zerotrust]], [[owasp-and-api-security]], [[mcp-security]]

---

## 1. Introduction

Ordinary TLS authenticates only the **server** to the client. **Mutual TLS (mTLS)** makes the **client** present a certificate too, so both ends prove identity during the handshake — strong, cryptographic, per-connection authentication with no bearer token to steal. Certificates are **X.509** (RFC 5280) documents binding a public key to an identity, signed by a Certificate Authority (CA). **RFC 8705** additionally uses the client certificate to *bind* an OAuth2 access token to its holder (certificate-bound tokens), defeating token theft.

## 2. Learning objectives

- Explain how the TLS handshake changes when the client also authenticates (mTLS).
- Read an X.509 certificate: subject, issuer, validity, SAN, key usage, chain to a trusted root (RFC 5280).
- Choose **mTLS** vs bearer tokens for a given scenario (C4) — service-to-service and Zero Trust meshes.
- Describe the certificate **lifecycle**: issue → deploy → rotate → revoke (CRL/OCSP).
- Explain **certificate-bound access tokens** (RFC 8705) and the token-theft class they prevent.

## 3. Why this topic exists

Bearer tokens ([[jwt-and-tokens]]) are only as safe as the transport: steal one and you *are* the caller. For service-to-service traffic — MCP servers, gateways, the SIEM pipeline — there is no user to run an interactive OAuth2 flow, and a leaked static credential is catastrophic. mTLS gives every workload a cryptographic identity that cannot be replayed off-connection, which is exactly what **Zero Trust** ([[rbac-abac-zerotrust]]) demands: verify every principal on every hop. RFC 8705 extends that possession proof up to the token layer.

## 4. Industry adoption

mTLS is the default identity substrate of **service meshes** — Istio, Linkerd, Consul Connect issue and rotate workload certs automatically (**SPIFFE/SPIRE** standardizes the identity as a SVID). Cloud load balancers (AWS ALB/NLB, GCP) support mTLS termination; **cert-manager** on Kubernetes automates X.509 issuance from **Let's Encrypt**/internal CAs (ACME). Financial and open-banking APIs (FAPI) mandate certificate-bound tokens (RFC 8705).

## 5. Architecture overview

In the TLS 1.3 handshake the server sends a `CertificateRequest`; the client responds with its certificate **and** a `CertificateVerify` signed with its private key. Each side validates the other's chain against its trusted CAs.

```mermaid
sequenceDiagram
    participant C as Client (workload)
    participant S as Server (API / MCP)
    C->>S: ClientHello
    S-->>C: ServerHello, Certificate (server), CertificateRequest
    Note over C,S: client validates server chain -> trusted CA
    C->>S: Certificate (client), CertificateVerify (signed w/ client priv key)
    Note over C,S: server validates client chain + checks SAN/identity
    C->>S: Finished
    S-->>C: Finished
    Note over C,S: both authenticated; encrypted channel; identity from cert SAN
    C->>S: HTTP request (identity = cert, no bearer needed)
```

The workload's identity comes from the certificate's **SAN**, not a token — nothing to sniff or replay.

## 6. Core concepts

### 6.1 TLS vs mTLS

- **TLS (one-way):** server proves identity; client is anonymous at the transport layer (authenticated later by a token/password).
- **mTLS (two-way):** both present certs in the handshake; the connection itself is mutually authenticated. Application-layer auth becomes optional or additive.

### 6.2 X.509 certificate anatomy (RFC 5280)

| Field | Meaning |
| ----- | ------- |
| **Subject** | Who the cert identifies (DN; for workloads, often in SAN). |
| **Issuer** | The CA that signed it. |
| **Serial** | Unique per issuer; used in revocation. |
| **Validity** | `notBefore` / `notAfter` — the lifetime window. |
| **Public key** | The key bound to this identity. |
| **SAN** (Subject Alternative Name) | The authoritative names/URIs (DNS, IP, SPIFFE URI). **Modern validation uses SAN, not CN.** |
| **Key Usage / EKU** | Allowed uses (e.g. `serverAuth`, `clientAuth`). |
| **Signature** | The CA's signature over the cert. |

### 6.3 Chain of trust

A cert is trusted if it chains — leaf → one or more **intermediate CAs** → a **root CA** in the verifier's trust store — and every link is valid, in-date, and un-revoked. Roots are self-signed and distributed out-of-band. The verifier checks signatures up the chain, validity dates, and name/usage constraints.

### 6.4 Certificate lifecycle

```mermaid
flowchart LR
    G[Generate keypair + CSR] --> I[CA issues cert]
    I --> D[Deploy to workload]
    D --> U[In use: presented in handshakes]
    U --> R[Rotate before notAfter]
    R --> D
    U --> X[Revoke on compromise]
    X --> CRL[CRL / OCSP publishes revocation]
```

- **Issue:** generate a keypair, send a **CSR** (Certificate Signing Request) to the CA; CA validates identity and signs.
- **Deploy:** private key stays on the workload (never leaves; never in a repo).
- **Rotate:** re-issue before `notAfter`. Mesh CAs rotate short-lived certs (hours) automatically.
- **Revoke:** on key compromise, publish to a **CRL** (Certificate Revocation List) or answer **OCSP**; short lifetimes reduce reliance on revocation.

### 6.5 Certificate-bound access tokens (RFC 8705)

The client authenticates to the token endpoint with its cert (`tls_client_auth`); the IdP embeds a hash of the client cert (`cnf.x5t#S256`) in the access token. The Resource Server accepts the token **only** on an mTLS connection presenting the matching cert. A stolen token is useless without the private key — this **sender-constrains** the token (the mTLS alternative to DPoP, RFC 9449; see [[oauth2-and-oidc]]).

### 6.6 Where mTLS fits vs bearer tokens

- **mTLS:** service-to-service, Zero Trust meshes, machine identity, high-value/destructive APIs. No user context.
- **Bearer/JWT:** user-facing and delegated flows, coarse-grained, easy through proxies and browsers.
- **Both:** mTLS for transport identity **+** JWT for user/scope claims — belt and suspenders for high-value paths.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| mTLS | Mutual TLS — both peers present certificates. |
| X.509 | Certificate format binding a key to an identity (RFC 5280). |
| CA | Certificate Authority — signs/issues certs. |
| CSR | Certificate Signing Request — a request to be signed. |
| SAN | Subject Alternative Name — authoritative identity field. |
| Chain of trust | Leaf → intermediates → trusted root. |
| CRL / OCSP | Revocation list / online revocation status. |
| SPIFFE / SVID | Standard workload identity + its cert. |
| cert-bound token | Access token tied to a client cert hash (RFC 8705). |
| EKU | Extended Key Usage — `serverAuth`/`clientAuth`. |

## 8. Dependencies

```mermaid
flowchart LR
    TLS[[[networking-tcp-tls-dns]]<br/>TLS handshake, PKI] --> M[mtls]
    O[[[oauth2-and-oidc]]<br/>token endpoint] --> M
    J[[[jwt-and-tokens]]<br/>cnf claim binding] --> M
    M --> ZT[[[rbac-abac-zerotrust]]<br/>machine identity for Zero Trust]
    M --> MCP[[[mcp-security]]<br/>service-to-service tool auth]
    M --> OW[[[owasp-and-api-security]]<br/>transport hardening]
```

Builds directly on TLS/PKI; extends OAuth2/JWT via cert-bound tokens; supplies the workload identity that Zero Trust and MCP service auth rely on.

## 9. Design principles

- **Private keys never leave the workload** and never enter a repo — mount from a secrets store / mesh SDS.
- **Short-lived certs, automated rotation** — minimize the window a leaked key is usable; reduces revocation dependence.
- **Validate against SAN**, not CN; pin the trusted root(s); enforce EKU (`clientAuth`).
- **Automate issuance** (cert-manager / mesh CA) — manual PKI does not scale.
- **Bind tokens to certs** (RFC 8705) for destructive or high-value APIs.
- **Fail closed** — reject connections with untrusted, expired, or revoked certs.

## 10. Real-world examples

- **Istio/Linkerd mesh:** every pod gets a short-lived SPIFFE SVID; sidecars mTLS all pod-to-pod traffic automatically.
- **Kubernetes:** the API server and kubelets authenticate each other with X.509; `kubectl` can use a client cert.
- **Open Banking / FAPI:** mandates mTLS client auth and certificate-bound access tokens (RFC 8705).

## 11. Best practices

- Use a **mesh or cert-manager** to issue/rotate certs; target hours-to-days lifetimes.
- Keep private keys in a TPM/HSM/secrets store; never log or commit them.
- Maintain a minimal, explicit **trust store**; separate internal CA from public roots.
- Prefer short lifetimes over heavy CRL/OCSP infrastructure; still support revocation for compromise.
- Combine mTLS (identity) with JWT scopes (authorization) on high-value paths.
- Monitor expiry — an unrotated cert is an outage; alert well before `notAfter`.

## 12. Security considerations

| Threat | Mitigation |
| ------ | ---------- |
| Bearer token theft/replay | mTLS binds identity to the connection; RFC 8705 binds tokens to certs. |
| Private key compromise | Short lifetimes, HSM storage, immediate revoke (CRL/OCSP). |
| Rogue/forged cert | Validate full chain to a pinned trusted root; enforce constraints. |
| Expired-cert acceptance | Enforce `notBefore`/`notAfter`; fail closed. |
| CN spoofing | Validate **SAN**, not legacy CN. |
| Revocation not checked | Use OCSP stapling and/or short lifetimes. |
| Weak/old TLS | Require TLS 1.2+ (prefer 1.3), strong cipher suites. |

Complements OWASP API #8 (misconfiguration) and #2 (broken auth) — see [[owasp-and-api-security]].

## 13. Performance considerations

- mTLS adds client-cert validation to the handshake — a per-connection cost, amortized by **connection reuse/keep-alive** and session resumption (TLS 1.3 0-RTT/PSK).
- **Terminate/originate mTLS at sidecars** (mesh) to offload app code and centralize policy.
- OCSP/CRL lookups add latency → prefer **OCSP stapling** or short-lived certs to avoid per-request checks.
- Certificate rotation is background work; SDS pushes new certs without dropping connections.

## 14. Common mistakes

- Validating **CN instead of SAN** (deprecated; browsers/clients reject CN-only).
- Committing private keys or long-lived certs to repos/images.
- Long-lived certs with no rotation or revocation plan.
- Trusting an over-broad CA (e.g. any public root) for internal service auth.
- Terminating TLS at the edge and running the internal mesh in plaintext ("crunchy shell, soft center").
- Forgetting expiry monitoring → surprise outage when a cert lapses.

## 15. Practical implementations

**Inspect a certificate (OpenSSL):**

```bash
openssl x509 -in server.crt -noout -text | \
  grep -E "Subject:|Issuer:|Not Before|Not After|DNS:|Key Usage"
# check what a server presents:
openssl s_client -connect api.example.com:443 -servername api.example.com </dev/null 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates
```

**Generate a keypair + CSR for a client cert:**

```bash
openssl req -newkey rsa:2048 -nodes -keyout client.key \
  -out client.csr -subj "/CN=siem-mcp" \
  -addext "subjectAltName=URI:spiffe://platform/siem-mcp"
# CA signs client.csr -> client.crt (with clientAuth EKU)
```

**Call an mTLS-protected API with the client cert:**

```bash
curl --cert client.crt --key client.key --cacert ca.crt \
  https://api.example.com/v1/incidents
```

**Kubernetes cert-manager Certificate (auto-issue + auto-rotate):**

```yaml
apiVersion: cert-manager.io/v1
kind: Certificate
metadata: { name: siem-mcp-tls }
spec:
  secretName: siem-mcp-tls        # key+cert land here, rotated automatically
  duration: 24h                   # short-lived
  renewBefore: 8h
  issuerRef: { name: internal-ca, kind: ClusterIssuer }
  dnsNames: ["siem-mcp.platform.svc"]
  usages: ["client auth", "server auth"]
```

## 16. Hands-on exercises

Micro-drills:

1. Stand up a local CA (OpenSSL), issue server + client certs, and complete an mTLS `curl` call.
2. Inspect a public site's cert chain with `s_client` and identify root/intermediate/leaf.
3. Present an expired or wrong-CA client cert and confirm the server **rejects** it.
4. On a kind cluster, install cert-manager and issue a short-lived Certificate; watch it rotate.
5. Configure a Resource Server to require a certificate-bound token (RFC 8705) and verify a token fails on a mismatched connection.

## 17. Revision notes

- TLS authenticates the **server**; **mTLS** authenticates **both** — client sends cert + `CertificateVerify`.
- X.509 (RFC 5280): subject/issuer/validity/**SAN**/key-usage/signature; trust = chain to a pinned root.
- Validate **SAN**, not CN; enforce validity dates + EKU + revocation (CRL/OCSP).
- Lifecycle: keypair+CSR → CA signs → deploy (key stays local) → rotate → revoke. Prefer short-lived + automation (mesh/cert-manager).
- **RFC 8705** cert-bound tokens (`cnf.x5t#S256`) sender-constrain access tokens — mTLS analogue of DPoP.
- Use mTLS for service-to-service / Zero Trust machine identity; pair with JWT for user scopes.

## 18. Interview questions

1. How does the TLS handshake change under mTLS? What does `CertificateVerify` prove?
2. Walk an X.509 chain of trust from leaf to root. What is validated at each step?
3. Why validate SAN instead of CN?
4. Describe the certificate lifecycle and why short-lived certs beat heavy revocation infra.
5. What are certificate-bound access tokens (RFC 8705), and what attack do they stop?
6. mTLS vs bearer tokens — when do you choose each, and when both?
7. How does a service mesh provide and rotate workload identities at scale?
8. A private key leaks. What limits the damage, and how do you respond?

## 19. References (official)

- **RFC 5280** X.509 PKI Certificate and CRL Profile — <https://www.rfc-editor.org/rfc/rfc5280>
- **RFC 8705** OAuth 2.0 Mutual-TLS Client Auth & Certificate-Bound Access Tokens — <https://www.rfc-editor.org/rfc/rfc8705>
- **RFC 8446** TLS 1.3 — <https://www.rfc-editor.org/rfc/rfc8446>
- **RFC 6960** OCSP — <https://www.rfc-editor.org/rfc/rfc6960>
- **RFC 2986** PKCS#10 Certification Request (CSR) — <https://www.rfc-editor.org/rfc/rfc2986>
- **SPIFFE** workload identity — <https://spiffe.io/docs/latest/spiffe-about/overview/>

## 20. Completion criteria

- [ ] Explain the mTLS handshake and how client identity is proven.
- [ ] Read an X.509 cert (subject/issuer/validity/SAN/usage) and validate a chain (RFC 5280).
- [ ] Choose mTLS vs bearer for a scenario (C4) and justify it.
- [ ] Describe issue → deploy → rotate → revoke and the role of CRL/OCSP.
- [ ] Explain certificate-bound tokens (RFC 8705) and the theft class they defeat.
