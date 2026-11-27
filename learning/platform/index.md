# platform/ — Platform Engineering Domain

> The substrate the whole role runs on: how workloads run (Kubernetes), how raw infra becomes
> self-service capabilities (platform engineering), how services talk securely east-west (service mesh)
> and how traffic enters north-south (API gateways) — assembled into one coherent unified platform.
>
> **Weeks:** W5–W7 (M2 Platform Engineering) + W23 (M6 Security & Integration).
> **Level:** Intermediate → Advanced. Every note follows [`../TOPIC-TEMPLATE.md`](../TOPIC-TEMPLATE.md).

---

## Notes in this domain

| # | Note | Covers | Week | Level |
| - | ---- | ------ | ---- | ----- |
| 1 | [[kubernetes]] | Pods, Deployments, Services, ConfigMaps/Secrets, networking, scaling, service discovery | W5 | Intermediate |
| 2 | [[platform-engineering]] | Platform-as-product, capabilities, abstractions, DevEx, IDPs, golden paths, sidecars | W6 | Advanced |
| 3 | [[service-mesh]] | Sidecars, data/control plane, Envoy/Istio, mTLS, retries, traffic shifting, telemetry | W6 | Advanced |
| 4 | [[api-gateways]] | Gateway patterns, routing, policies, edge authn, transforms, rate limiting, Kong/APISIX/Gateway API | W7 | Advanced |
| 5 | [[unified-platform-design]] | Platform capabilities, API abstractions, composing SIEM/MCP/security/observability | W23 | Advanced |

> `service-mesh` is split out of feature-006 for teaching depth; both it and `platform-engineering` are sourced from Week 6.

## Intra-domain topic flow

```mermaid
flowchart LR
    K8S[kubernetes<br/>W5 · run/scale workloads] --> PE[platform-engineering<br/>W6 · capabilities as product]
    K8S --> SM[service-mesh<br/>W6 · east-west mTLS/telemetry]
    K8S --> GW[api-gateways<br/>W7 · north-south policy edge]
    PE --> SM
    PE --> GW
    PE --> UPD[unified-platform-design<br/>W23 · compose everything]
    SM --> UPD
    GW --> UPD
```

## Where this domain sits

```mermaid
flowchart TD
    F[[distributed-systems]] --> K8S[platform]
    A[[apis]] --> GW2[platform]
    S[[security]] --> GW2
    K8S2[platform] --> SI[[siem]]
    K8S2 --> O[[observability]]
    K8S2 --> M[[mcp]]
```

Platform builds on the [[distributed-systems]] foundations and the [[apis]] / [[security]] domains, and is in turn the
runtime and enforcement layer for [[siem]], [[observability]], and [[mcp]] servers. The domain culminates in
[[unified-platform-design]], which composes all of these into the source's reference stack:
*Users → AI Agents → MCP → Standardized APIs → API Gateway → SIEM/Tools*.

## Suggested order

1. [[kubernetes]] — you can't reason about platforms without the runtime.
2. [[platform-engineering]] — the "why" and the product framing.
3. [[service-mesh]] — east-west cross-cutting concerns.
4. [[api-gateways]] — north-south edge enforcement.
5. [[unified-platform-design]] — synthesis (revisit after M3–M5).

## References (official)

- Kubernetes docs — <https://kubernetes.io/docs/concepts/>
- CNCF Platforms white paper — <https://tag-app-delivery.cncf.io/whitepapers/platforms/>
- Istio docs — <https://istio.io/latest/docs/> · Envoy docs — <https://www.envoyproxy.io/docs>
- Kong Gateway docs — <https://docs.konghq.com/gateway/> · Kubernetes Gateway API — <https://gateway-api.sigs.k8s.io/>
