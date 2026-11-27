# Requirements — M2 Gateway Policy Lab

## Functional (Must)

- **F1** M1 Incidents API deployed on kind: Deployment (≥2 replicas) + Service (ClusterIP).
- **F2** Config via ConfigMap; sensitive values via Secret; both injected as env.
- **F3** Readiness + liveness probes; resource requests/limits.
- **F4** HPA that scales the API on CPU.
- **F5** Gateway routes `/v1/incidents` (all methods) to the API.
- **F6** Gateway validates JWT (JWKS) → 401 on missing/invalid/expired.
- **F7** Gateway per-consumer rate limiting → 429 + `Retry-After`.
- **F8** Gateway request transformer: strip client-supplied `X-User-Id`, inject `X-Correlation-Id`.
- **F9** Second vendor-shaped upstream transformed to the canonical `/v1/incidents` contract.

## Functional (Could)

- **S1** Service mesh with strict mTLS between API replicas/adapters.
- **S2** 90/10 canary split (v1/v2) via mesh or gateway.
- **S3** Edge caching for cacheable GETs (respect ETag/Cache-Control).

## Non-Functional

- **Config-as-code:** all manifests + gateway config in-repo, applied idempotently.
- **Security:** no secrets in manifests committed in plaintext; strip client trust headers; TLS at edge.
- **Observability:** gateway access logs (method/path/status/latency) — foreshadows M3.
- **Reliability:** upstream health checks; gateway fails safe (timeouts, 5xx not hangs).
- **Portability:** runs on a laptop kind cluster; OSS-only.

## Out of scope

- Production TLS certs / real IdP tenancy (use local Keycloak from M1 or static JWKS).
- Multi-cluster, service catalog/portal (that's M6 territory).
- Real vendor credentials — the "vendor" upstream is a local mock.
