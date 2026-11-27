# API Gateways — Patterns, Routing, Policies, Edge Security

> **Domain:** platform
> **Target level:** Advanced (source: `learning_plan.md` L312–L314, `init.md` L896 — patterns + policy enforcement + transformation, not one-product mastery)
> **Source specs:** feature-007 (Week 7) — planning/ai-native-security-platform-engineer/features/feature-007-api-gateways.md
> **Prerequisites:** [[api-engineering]], [[security]], [[kubernetes]], [[platform-engineering]], [[service-mesh]]
> **Feeds into:** [[api-standardization]], [[mcp-security]], [[unified-platform-design]]

---

## 1. Introduction

An **API gateway** is a reverse proxy specialized for API traffic: the single, policy-enforcing entry point that **routes** requests to backends and applies **cross-cutting policies** — authentication, authorization, rate limiting, quotas, CORS, caching, and **request/response transformation**. In this role, the gateway is where hundreds of standardized vendor integrations get **secured and normalized at the edge** (`init.md` L22–L28, L1030). It is the "front door" of the platform.

## 2. Learning objectives

- Explain gateway vs **reverse proxy** vs **service mesh** (north-south vs east-west).
- Configure route matching (host/path/method/header) to backends.
- Attach auth (JWT/key) + rate-limit + CORS policies to a route.
- Perform request/response **transformation** (headers, body, path rewrite).
- Explain **BFF** and gateway **aggregation** patterns.
- Reason about gateway **HA**, failure modes, and observability.

## 3. Why this topic exists

Enforcing auth/rate-limit/transforms in every service is repetitive and error-prone. The gateway **centralizes** these so backends stay focused on business logic and the platform gets **consistent** security + governance. It's the concrete artifact behind "API Gateway" in the capstone architecture (`init.md` L25) and the **edge half** of [[api-standardization]].

## 4. Industry adoption

**Kong**, **Apache APISIX**, **Traefik**, **NGINX**, and Envoy-based gateways dominate OSS; cloud-managed options (AWS API Gateway, Azure APIM, GCP) are ubiquitous. Lineage: reverse proxies (NGINX 2004, HAProxy) → API management (Apigee, Kong 2015, Mulesoft) → cloud gateways → **Envoy** (2016) + the **Kubernetes Gateway API** (2022) standardizing K8s-native ingress. SIEM/observability vendors sit behind gateways; MCP servers ([[mcp-security]]) can be exposed and secured via gateways too.

## 5. Architecture overview

A client (or agent) hits the gateway; a policy chain runs (rate-limit → auth → transform → route) before the request reaches the right backend. Logs/metrics stream to observability.

```mermaid
flowchart TD
    Client[Client / Agent] --> GW[API Gateway]
    subgraph Policies[Gateway policy chain]
      direction LR
      RL[Rate limit] --> AUTH[JWT / Key auth] --> TR[Transform] --> RT[Route match]
    end
    GW --> Policies
    RT --> S1[incidents-api v1]
    RT --> S2[alerts-api]
    RT --> VN[vendor adapter]
    GW -.access logs / metrics.-> OBS[(Observability)]
    RL -.counters.-> RSTORE[(Redis rate-limit store)]
```

## 6. Core concepts

### 6.1 Gateway vs reverse proxy vs mesh

- **Reverse proxy:** terminate TLS + forward (L4/L7 routing).
- **API gateway:** reverse proxy + **API policies** (authn, rate limit, keys, quotas, transforms, analytics) at the **edge (north-south)**.
- **Service mesh:** **east-west** service-to-service (mTLS, retries, telemetry — [[service-mesh]]). Gateways and meshes are complementary.

### 6.2 Routing

Match on **host, path, method, headers, query**; forward to upstreams/services; **path rewrite**; **versioned routing** (`/v1` → `service-v1`). Load-balance across upstream targets with **health checks**.

### 6.3 Policies / plugins

Auth (JWT/key/OAuth2 introspection/mTLS), rate limiting + quotas, CORS, IP allow/deny, request-size limits, caching, logging/analytics, transformations. In **Kong** these are **plugins**; in **APISIX/Envoy** they are **filters**.

### 6.4 Security & authentication at the edge

Validate **JWT (via JWKS)** or **API key** *before* the request hits backends; strip/inject headers (add verified `X-User-Id`, remove client-supplied trust headers); enforce TLS; WAF-style protections. Ties to [[security]]; OWASP API Top 10 covered in the security domain.

### 6.5 Request/response transformation

Rewrite paths, add/remove/rename headers, transform bodies (vendor payload → canonical), inject correlation IDs, map status codes. This is the **edge half of [[api-standardization]]**.

### 6.6 Patterns

- **BFF (Backend for Frontend):** a gateway/edge tailored per client type.
- **Aggregation / composition:** one edge call fans out to several backends.
- **Strangler fig:** route legacy vs new incrementally during migration.
- **Offloading:** TLS, auth, caching handled at the edge.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| North-south / east-west | Edge (client↔cluster) vs internal (service↔service) traffic |
| Route | A match rule (host/path/method/header) → upstream |
| Upstream / service | The backend target the gateway forwards to |
| Plugin / filter | A policy unit (auth, rate limit, transform) attached to a route |
| JWKS | JSON Web Key Set endpoint the gateway uses to verify JWT signatures |
| Rate limiting / quota | Requests-per-window / longer-term cap; 429 on excess |
| Transformation | Rewrite of headers/body/path/status at the edge |
| BFF | Backend for Frontend — a client-specific edge |
| Aggregation | One edge call composing multiple backend calls |
| Gateway API | K8s vendor-neutral CRD standard for ingress routing |
| decK | Kong's declarative config-as-code tool |

## 8. Dependencies

**Builds on:** [[api-engineering]] (rate limiting, versioning, transforms, ETag/caching), [[security]] (JWT/OAuth authn), [[kubernetes]] (ingress, Services), [[platform-engineering]] (gateway is a platform capability), [[service-mesh]] (complementary east-west).
**Depended on by:** [[api-standardization]] (edge transforms normalize vendors), [[mcp-security]] (MCP servers fronted by the gateway), [[unified-platform-design]] (the gateway is the reference-stack edge).

```mermaid
flowchart LR
    API[[api-engineering]] --> GW[api-gateways]
    SEC[[security]] --> GW
    PE[[platform-engineering]] --> GW
    GW --> STD[[api-standardization]]
    GW --> MCP[[mcp-security]]
    GW --> UPD[[unified-platform-design]]
```

## 9. Design principles

- **Edge for north-south concerns**, mesh for east-west; don't duplicate.
- **Declarative config** (decK / CRDs / GitOps) — versioned, reviewable, testable.
- **Fail safe:** gateway outages degrade predictably (HA, timeouts, health checks).
- **Thin gateway:** policy + routing, **not** business logic.

## 10. Real-world examples

- **Kong** declarative config (`kong.yml` + decK) with plugins.
- **AWS API Gateway** usage plans + API keys + Lambda authorizers.
- **K8s Gateway API / Traefik / APISIX** ingress with CRD-based routes.
- **Envoy** as the underlying proxy for many gateways and meshes.

## 11. Best practices

- Validate tokens + size-limit + rate-limit **at the edge, early**.
- Strip client-supplied trust headers; inject **verified** identity.
- Per-consumer rate limits + quotas; return **429 + `Retry-After`** ([[api-engineering]]).
- Config as code (decK / Gateway API); test in CI.
- Emit structured access logs + metrics ([[observability]]).

## 12. Security considerations

- Central authn, but **don't skip authz in services** (defense in depth; BOLA/BFLA).
- **Protect the gateway admin API** — it's a keys-to-the-kingdom surface.
- TLS termination + re-encryption to backends (or mTLS via [[service-mesh]]).
- Rate limiting / quotas as **DoS and abuse controls**.
- Beware **SSRF** via transformation/routing to attacker-influenced upstreams.
- Ship access logs to [[siem-fundamentals]] for detection.

## 13. Performance considerations

- Gateway adds a hop — keep plugins lean; **cache JWKS and auth decisions**.
- Connection reuse to upstreams; enable HTTP/2.
- Edge caching for cacheable GETs (ETag / Cache-Control — [[api-engineering]]).
- Rate-limit store latency (Redis) sits on the hot path — size it.

## 14. Common mistakes

- Putting business logic in the gateway (fat gateway).
- Trusting client-supplied headers (`X-User-Id`) instead of injecting verified identity.
- Relying on gateway authn alone and dropping service-level authz.
- No HA / single gateway instance → single point of failure.
- Rate-limit misconfig (e.g., unreachable Redis) turning every request into a 500.
- Duplicating auth/retries at both gateway and mesh.

## 15. Practical implementations

**Kong declarative config (routing + JWT + rate limit + transform + CORS):**

```yaml
_format_version: "3.0"
services:
  - name: incidents
    url: http://incidents-api.default.svc.cluster.local:80
    routes:
      - name: incidents-v1
        paths: ["/v1/incidents"]
        methods: [GET, POST, PUT, DELETE]
    plugins:
      - name: jwt                                   # validate JWT at edge (security)
      - name: rate-limiting
        config: { minute: 60, policy: redis }       # 60 rpm/consumer -> 429 on excess
      - name: request-transformer
        config:
          add:    { headers: ["X-Gateway: kong"] }
          remove: { headers: ["X-User-Id"] }        # strip client-supplied trust header
      - name: cors
        config: { origins: ["https://app.example.com"], methods: [GET, POST] }
```

**Kubernetes Gateway API (vendor-neutral routing):**

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: { name: incidents }
spec:
  parentRefs: [{ name: platform-gateway }]
  rules:
    - matches: [{ path: { type: PathPrefix, value: /v1/incidents } }]
      backendRefs: [{ name: incidents-api, port: 80 }]
```

**Verify rate limiting:**

```bash
for i in $(seq 1 70); do curl -s -o /dev/null -w "%{http_code}\n" \
  -H "Authorization: Bearer $TOKEN" https://gw.local/v1/incidents; done | sort | uniq -c
# expect a mix of 200 then 429 once the per-minute limit trips
```

## 16. Hands-on exercises

Source labs: `planning/ai-native-security-platform-engineer/exercises/m2-platform.md` (E8–E11).

1. Run Kong (or APISIX) in front of the M1 API; route `/v1/incidents`.
2. Add JWT auth + per-consumer rate limiting; verify 401/429 behavior.
3. Add a request-transformer: strip client trust headers, inject a correlation ID.
4. Add a second (vendor-shaped) upstream and transform it to the canonical `/v1/incidents` contract.

**Micro-drills:** cache JWKS and confirm reduced auth latency; break the Redis rate-limit store and observe the failure mode; add a header-based canary route to `v2`.

## 17. Revision notes

- Gateway = reverse proxy + API policies at the **edge (north-south)**; mesh = east-west.
- Routing: host/path/method/header → upstream; path rewrite; versioned routing.
- Policies/plugins: authn (JWT/key), rate limit + quota, CORS, size limits, cache, transform, logging.
- Edge authn, but **keep authz in services** (defense in depth).
- Transformations at the edge = half of [[api-standardization]].
- Config-as-code (decK / Gateway API); protect the admin API; HA + fail-safe.

## 18. Interview questions

1. Gateway vs reverse proxy vs service mesh — responsibilities and overlap.
2. Which concerns belong at the gateway vs in the service? Why keep authz in both?
3. How do you standardize three different vendor APIs at the gateway (auth + transform + rate limit)?
4. How do you protect the gateway itself?
5. BFF vs a single gateway — when each?
6. How does edge caching interact with ETag / Cache-Control?
7. How do you roll out `v2` safely via the gateway?

## 19. References (official)

- Kong Gateway docs — <https://docs.konghq.com/gateway/>
- Apache APISIX docs — <https://apisix.apache.org/docs/apisix/getting-started/>
- Traefik Proxy docs — <https://doc.traefik.io/traefik/>
- Envoy docs — <https://www.envoyproxy.io/docs>
- Kubernetes Gateway API — <https://gateway-api.sigs.k8s.io/>

## 20. Completion criteria

- [ ] Explain gateway vs reverse proxy vs mesh.
- [ ] Configure route matching (host/path/method/header) to backends.
- [ ] Attach JWT/key auth + rate-limit + CORS to a route.
- [ ] Perform request/response transformation (headers, body, path rewrite).
- [ ] Explain BFF and aggregation patterns.
- [ ] Reason about gateway HA, failure modes, and observability.
- [ ] Gateway-policy-lab fronts the M1 API with routing+auth+rate-limit+transform (config-as-code); exercises E8–E11 pass.
