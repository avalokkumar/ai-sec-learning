# Feature 007 — API Gateways: Patterns, Routing, Policies, Security, Transformations (Week 7)

> **Milestone:** M2 Platform Engineering · **Week:** 7 · **Source:** `docs/learning_plan.md` L306–L329; depth from `docs/init.md` L25, L315, L697, L724–L730, L1030.
> **Week level (source):** **Advanced** (`learning_plan.md` L312–L314). Target: *understand enterprise integrations* (L329).

---

## Title & Objectives

**Title:** The front door of the platform — where routing, auth, rate limiting, and request transformation are enforced centrally.

**Objectives:**

- Understand API gateway patterns and where the gateway sits in the platform (`init.md` L22–L28 puts it directly under "Standardized APIs").
- Configure routing, policies, security (authn), rate limiting, and request/response transformations.
- Connect the gateway to the role's core: it's the enforcement point for standardized, secured vendor integrations.

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Explain what a gateway does vs a reverse proxy vs a mesh |
| C2 | Configure route matching (host/path/method/header) to backends |
| C3 | Attach auth (JWT/key) + rate-limit + CORS policies to a route |
| C4 | Perform request/response transformation (headers, body, path rewrite) |
| C5 | Explain BFF and gateway aggregation patterns |
| C6 | Reason about gateway HA, failure modes, and observability |

## Dependencies

- **Prereq:** feature-002 (rate limiting, versioning, transforms), feature-003 (authn), feature-005 (k8s ingress), feature-006 (gateway as platform capability), feature-004 (reverse proxy/LB).
- **Feeds:** M6 API standardization (W22) + unified platform (W23); the capstone's "API Gateway" + "API Standardization Layer" (`init.md` L25, L1008).

```mermaid
flowchart LR
    F002[API Eng] --> F007[API Gateways]
    F003[AuthN] --> F007
    F006[Platform Eng] --> F007
    F007 --> W22[M6 API Standardization]
    F007 --> CAP[Capstone Gateway Layer]
```

## Concepts covered (from `learning_plan.md` L318–L325)

Kong · API Gateway patterns · Routing · Policies · Security · Authentication · Request transformations · Rate limiting. (Tools context `init.md` L724–L730: NGINX, Kong, APISIX, Traefik, Envoy.)

---

## 1. Introduction

An **API gateway** is a reverse proxy specialized for API traffic: it's the single, policy-enforcing entry point that **routes** requests to backends and applies **cross-cutting policies** — authentication, authorization, rate limiting, quotas, CORS, caching, and **request/response transformation**. In this role, the gateway is where hundreds of standardized vendor integrations get **secured and normalized at the edge** (`init.md` L22–L28, L1030).

## 2. Why this topic exists

Enforcing auth/rate-limit/transforms in every service is repetitive and error-prone. The gateway **centralizes** these so backends stay focused on business logic, and the platform gets **consistent** security + governance. It's the concrete artifact behind "API Gateway" in the capstone architecture (`init.md` L25).

## 3. Historical background

- **Reverse proxies (NGINX 2004, HAProxy)** → routing/TLS.
- **API management era (Apigee, Kong 2015, Mulesoft)** → policies, keys, quotas, analytics.
- **Cloud gateways (AWS API Gateway, Azure APIM).**
- **Envoy (2016)** + **Gateway API (K8s, 2022)** → programmable, K8s-native edge; APISIX/Traefik/Kong ingress controllers.

## 4. Industry adoption

Kong, APISIX, Traefik, NGINX, Envoy-based gateways, plus cloud-managed (AWS/Azure/GCP) are ubiquitous. The **Kubernetes Gateway API** is standardizing ingress config. SIEM/observability vendors sit behind gateways; MCP servers (M5) can be exposed/secured via gateways too.

## 5. Core concepts

### 5.1 Gateway vs reverse proxy vs mesh (recap + sharpen)

- **Reverse proxy:** terminate + forward (feature-004).
- **API gateway:** reverse proxy + **API policies** (authn, rate limit, keys, quotas, transforms, analytics) at the **edge (north-south)**.
- **Service mesh:** **east-west** service-to-service (mTLS, retries, telemetry — feature-006). Gateways and meshes are complementary.

### 5.2 Routing

Match on **host, path, method, headers, query**; route to upstreams/services; path rewrite; versioned routing (`/v1` → service-v1). Load-balance across upstream targets with health checks.

### 5.3 Policies / plugins

Auth (JWT/key/OAuth2 introspection/mTLS), rate limiting + quotas, CORS, IP allow/deny, request-size limits, caching, logging/analytics, transformations. In Kong these are **plugins**; in APISIX/Envoy, **filters**.

### 5.4 Security & authentication at the edge

Validate JWT (JWKS) or API key **before** hitting backends; strip/inject headers (e.g., add `X-User-Id`, remove client-supplied trust headers); enforce TLS; WAF-style protections. (Ties to feature-003; OWASP API in feature-021.)

### 5.5 Request/response transformation

Rewrite paths, add/remove/rename headers, transform bodies (e.g., vendor payload → canonical), inject correlation IDs, map status codes. This is the **edge half** of API standardization (feature-002 §5.9, W22).

### 5.6 Patterns

- **BFF (Backend for Frontend):** a gateway/edge per client type.
- **Aggregation/composition:** one edge call fans out to several backends.
- **Strangler fig:** route legacy vs new incrementally.
- **Offloading:** TLS, auth, caching at edge.

## 6. Architecture — gateway in the platform

```mermaid
flowchart TD
    Client[Client / Agent] --> GW[API Gateway]
    subgraph GW policies
      RL[Rate limit] --> AUTH[JWT/Key auth] --> TR[Transform] --> RT[Route]
    end
    GW --> S1[incidents-api v1]
    GW --> S2[alerts-api]
    GW --> VN[vendor adapter]
    GW -.logs/metrics.-> OBS[(Observability M3)]
```

## 7. Components

Gateway (Kong/APISIX/Traefik/Envoy) · route/service/plugin config · JWKS/IdP (feature-003) · rate-limit store (Redis) · upstream health checks · analytics/telemetry sink.

## 8. Workflows

- **Publish an API:** define upstream/service → route(s) → attach plugins (auth, rate limit) → test.
- **Onboard a vendor:** route + auth normalization + transform to canonical schema.
- **Canary/version:** header/weight routing to v2.
- **Incident:** inspect gateway logs/metrics; trip rate limits; block abusive IPs.

## 9. Design principles

- **Edge for north-south concerns**, mesh for east-west; don't duplicate.
- **Declarative config** (decK/CRDs/GitOps) — versioned, reviewable.
- **Fail safe:** gateway outages must degrade predictably (HA, timeouts).
- **Thin gateway:** policy + routing, not business logic.

## 10. Best practices

- Validate tokens + size-limit + rate-limit at the edge, early.
- Strip client-supplied trust headers; inject verified identity.
- Per-consumer rate limits + quotas; return 429 + `Retry-After` (feature-002).
- Config as code (decK/Gateway API); test in CI.
- Emit structured access logs + metrics (M3).

## 11. Security considerations

- Central authn but **don't skip authz in services** (defense in depth; BOLA/BFLA — feature-021).
- Protect the gateway admin API (it's a keys-to-the-kingdom surface).
- TLS termination + re-encryption to backends (or mTLS via mesh).
- Rate limiting/quotas as DoS/abuse controls.
- Beware SSRF via transformation/routing to attacker-influenced upstreams.

## 12. Performance considerations

- Gateway adds a hop — keep plugins lean; cache JWKS + auth decisions.
- Connection reuse to upstreams; enable HTTP/2.
- Edge caching for cacheable GETs (ETag/Cache-Control — feature-001).
- Rate-limit store latency (Redis) affects hot path.

## 13. Real-world examples

- **Kong** declarative config (`kong.yml` + decK) with plugins.
- **AWS API Gateway** usage plans + API keys + Lambda authorizers.
- **K8s Gateway API / Traefik / APISIX** ingress with CRD-based routes.

## 14. Practical implementations

**Kong declarative config (routing + JWT + rate limit + transform):**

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
      - name: jwt                                   # validate JWT at edge (feature-003)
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

## 15. Interview questions

1. Gateway vs reverse proxy vs service mesh — responsibilities and overlap.
2. Which concerns belong at the gateway vs in the service? Why keep authz in both?
3. How do you standardize 3 different vendor APIs at the gateway (auth + transform + rate limit)?
4. How do you protect the gateway itself?
5. BFF vs single gateway — when each?
6. How does edge caching interact with ETag/Cache-Control?
7. How do you roll out v2 safely via the gateway?

## 16. Quiz questions (answers in `quizzes/m2-platform-answers.md`)

- **(F · MCQ)** An API gateway primarily handles which traffic direction? (a)east-west (b)north-south (c)storage (d)none
- **(I · MCQ)** Where is a JWT best first validated to protect backends? (a)in each service only (b)at the gateway (c)in the database (d)client-side
- **(I · Conceptual)** Why keep authorization in services even with gateway authn?
- **(I · Debugging)** After adding a rate-limit plugin, all requests 500. Likely cause (hint: policy store)?
- **(A · Scenario)** Design gateway routes+plugins to expose 2 vendor incident APIs as one standardized `/v1/incidents`.

## 17. Exercises (see `exercises/m2-platform.md` E8–E11)

1. Run Kong (or APISIX) in front of the M1 API; route `/v1/incidents`.
2. Add JWT auth + per-consumer rate limiting; verify 401/429 behavior.
3. Add a request-transformer: strip client trust headers, inject a correlation ID.
4. Add a second (vendor-shaped) upstream and transform it to the canonical `/v1/incidents` contract.

## 18. Milestone exercises (M2 project → gateway-policy-lab)

- Build the gateway policy lab that fronts the M1 API with routing + auth + rate limit + transform, config-as-code.

## 19. References (official)

- **Kong Gateway docs** — <https://docs.konghq.com/gateway/>
- **Apache APISIX docs** — <https://apisix.apache.org/docs/apisix/getting-started/>
- **Traefik Proxy docs** — <https://doc.traefik.io/traefik/>
- **Envoy docs** — <https://www.envoyproxy.io/docs>
- **Kubernetes Gateway API** — <https://gateway-api.sigs.k8s.io/>

## 20. Revision notes (also `revisions/m2.md`)

- Gateway = reverse proxy + API policies at the **edge (north-south)**; mesh = east-west.
- Routing: host/path/method/header → upstream; path rewrite; versioned routing.
- Policies/plugins: authn (JWT/key), rate limit + quota, CORS, size limits, cache, transform, logging.
- Edge authn, but keep authz in services (defense in depth).
- Transformations at the edge = half of API standardization (→ W22).
- Config-as-code (decK/Gateway API); protect the admin API; HA + fail-safe.

---

## Recommended target level

**Advanced** (`learning_plan.md` L314, `init.md` L896 API Standardization). Focus on *patterns + policy enforcement + transformation* (the standardization link), not vendor-specific mastery of one product.

## Completion criteria (Week 7)

- [ ] C1–C6 met.
- [ ] Exercises E8–E11 pass.
- [ ] Week-7 quiz ≥ 80%.
- [ ] Gateway-policy-lab fronts M1 API with routing+auth+rate-limit+transform (config-as-code).
- [ ] **M2 milestone gate:** complete W8 revision + M2 assessment (`assessments/m2-platform.md`).
