# M1 Foundations — Milestone Assessment (Gate to M2)

> Pass this to unlock M2 (Platform Engineering). Combines design, implementation, and troubleshooting per the plan's assessment model.
> Time budget: ~one buffer day. Self-scored with the rubric; be honest — depth over breadth.

## Part A — Written / Design (30 pts)

1. **(10)** Draw the full request path for an authenticated, rate-limited, paginated call from an AI agent to a backend service. Label where each M1 concept lives (DNS, TCP/TLS, LB, gateway, authn/authz, pagination, retries). *(Mermaid or hand-drawn.)*
2. **(10)** You must standardize **3 vendor incident APIs** (different auth, schemas, rate limits) into one model. Describe: canonical schema, transformations, auth normalization, failure handling. Name the tradeoffs.
3. **(10)** Explain why idempotency + timeouts + correct status codes are prerequisites for safely exposing SIEM tools to AI agents (tie to `docs/init.md` L1025–L1027).

## Part B — Implementation (40 pts)

Deliver the M1 project (`projects/m1-unified-api-client/`) meeting:

| Requirement | Pts | Check |
| ----------- | --- | ----- |
| REST API with correct methods/status codes (GET/POST/PUT/DELETE) | 8 | curl transcript |
| OpenAPI 3.1 spec that validates | 6 | validator output |
| Cursor pagination | 5 | stable pages demo |
| Token-bucket rate limiting (429 + Retry-After) | 5 | burst test |
| OAuth2 client-credentials + full JWT validation | 8 | rejects alg:none/expired/wrong-aud |
| One RBAC or ABAC(OPA) policy on a mutating endpoint | 4 | denied/allowed cases |
| Retry+backoff+timeout+circuit breaker in the client | 4 | breaker opens under failures |

## Part C — Troubleshooting (30 pts)

Given (or simulate) these broken scenarios, diagnose + fix with a written root cause:

1. **(10)** Client creates duplicate incidents after a network blip. *(Expect: non-idempotent retry → idempotency key.)*
2. **(10)** A revoked user still accesses the API for minutes. *(Expect: local JWT validation + no revocation → short TTL/introspection/denylist.)*
3. **(10)** An endpoint "hangs" intermittently after deploys. *(Expect: missing timeouts / partition / connection pool exhaustion.)*

## Scoring rubric

| Total | Verdict |
| ----- | ------- |
| 85–100 | Advanced — proceed to M2 confidently |
| 70–84 | Intermediate — proceed; revisit weak areas in W8 revision |
| 55–69 | Basic — repeat weak weeks using buffer days before M2 |
| < 55 | Restart M1 topics with focus on failures |

## Completion checklist

- [ ] Part A submitted (design doc in `projects/m1-unified-api-client/docs/`).
- [ ] Part B project passes all implementation checks.
- [ ] Part C root-cause writeups complete.
- [ ] `progress-tracker.md` M1 gate marked passed.
- [ ] Weak areas logged in the catch-up table.
