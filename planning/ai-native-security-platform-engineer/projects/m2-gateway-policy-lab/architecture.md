# Architecture — M2 Gateway Policy Lab

## Topology

```mermaid
flowchart TD
    Client[Client / Agent] --> GW[API Gateway<br/>Kong/APISIX]
    subgraph GW policies
      RL[rate-limiting] --> JWT[jwt] --> RT[request-transformer] --> ROUTE[route]
    end
    GW --> SVC[Service: incidents-api ClusterIP]
    SVC --> P1[Pod]
    SVC --> P2[Pod]
    GW --> VSVC[Service: vendor mock]
    VSVC --> VADP[transform -> canonical Incident]
    HPA[HPA] -. scales .-> SVC
    IDP[Keycloak / static JWKS] -. JWKS .-> JWT
```

## Decisions (fill in as you build)

| Decision | Options | Choice | Why |
| -------- | ------- | ------ | --- |
| Gateway | Kong / APISIX / Traefik | TODO | |
| Rate-limit store | local / redis | local (lab) | avoid extra dep; redis is the prod path |
| Mesh (stretch) | none / Linkerd / Istio | TODO | |
| Vendor normalization | at gateway / in adapter service | TODO | edge transform vs sidecar adapter |

## Where each concern lives (feature-006/007)

| Concern | Location | Rationale |
| ------- | -------- | --------- |
| TLS termination | gateway (edge) | one place, offload backends |
| AuthN (JWT) | gateway | protect backends early |
| AuthZ (object-level) | service | business context, defense in depth |
| Rate limiting | gateway | central abuse control |
| mTLS service-to-service | mesh (stretch) | east-west, language-agnostic |
| Autoscaling | K8s HPA | load-driven |

## Failure modes

| Failure | Handling |
| ------- | -------- |
| Backend not ready | readiness probe removes from Service; gateway retries other target |
| Rate-limit store down | `local` policy avoids hard dependency in lab; prod needs HA redis |
| Gateway down | HA replicas; clients see fast 5xx, not hangs (timeouts) |

## Ponytail notes

- `ponytail:` rate-limit `local` policy — ceiling: per-node counters, not cluster-global; upgrade: redis policy.
- `ponytail:` static JWKS/local Keycloak — ceiling: not a real IdP tenancy; upgrade: managed IdP.
