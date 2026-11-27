# M1 Foundations — Quizzes (Weeks 1–4)

> Levels: Foundation → Basic → Intermediate → Advanced. Answers in `m1-foundations-answers.md` (check only after attempting).
> Types per the plan: MCQ, debugging, conceptual, scenario, architecture.
> Tag format: `(Level · Type)` e.g. `(F · MCQ)` = Foundation MCQ.

## Week 1 quiz — HTTP/REST/JSON/YAML

1. **(F · MCQ)** Correct status for a successful DELETE with no body? (a)200 (b)201 (c)204 (d)404
2. **(B · MCQ)** Which method is NOT idempotent? (a)GET (b)PUT (c)POST (d)DELETE
3. **(F · MCQ)** 4xx codes indicate… (a)server error (b)client error (c)redirect (d)success
4. **(I · Conceptual)** Why must GET be *safe*, and what breaks if a GET mutates state?
5. **(I · Debugging)** An API returns 200 + empty body on creation and never returns the new ID/Location. What's the design flaw and the fix?
6. **(B · Conceptual)** Give two reasons to prefer YAML over JSON for API specs, and one YAML footgun.
7. **(A · Scenario)** Design the status codes + headers for an async SIEM search: submit → poll → fetch results.

## Week 2 quiz — API Engineering

1. **(B · MCQ)** Which is a NON-breaking change? (a)rename a field (b)add an optional field (c)change a type (d)remove an endpoint
2. **(I · MCQ)** Which rate-limit algorithm best absorbs short bursts? (a)fixed window (b)token bucket (c)leaky bucket (d)none
3. **(B · Conceptual)** When would you pick gRPC over REST? GraphQL over REST?
4. **(I · Debugging)** Consumers see duplicate resources after network blips. Diagnose and fix (client + server side).
5. **(I · Conceptual)** Why is cursor pagination more robust than offset at scale?
6. **(A · Scenario)** You must evolve a public API used by 50 consumers you can't force-upgrade. Design versioning + deprecation.

## Week 3 quiz — AuthN/AuthZ

1. **(B · MCQ)** Best grant for service-to-service? (a)implicit (b)authcode (c)client-credentials (d)device-code
2. **(I · MCQ)** A JWT with `alg: none` should be… (a)accepted (b)rejected (c)re-signed (d)ignored
3. **(B · Conceptual)** List the JWT validation checks. What happens if you skip `aud`?
4. **(I · Debugging)** Locally-validated JWTs mean a revoked user keeps access for 30 min. Explain + mitigate.
5. **(B · Conceptual)** RBAC vs ABAC — model "analysts read, owners close".
6. **(A · Scenario)** Design authz for an AI agent that may query the SIEM but must never delete data or quarantine hosts.

## Week 4 quiz — Linux/Networking/Distributed Systems

1. **(F · MCQ)** Connection-oriented, reliable transport? (a)UDP (b)TCP (c)ICMP (d)ARP
2. **(I · MCQ)** Under a network partition, CAP forces a choice between… (a)C and A (b)latency and cost (c)TCP and UDP (d)nothing
3. **(F · Conceptual)** Process vs thread — one difference that matters for crash isolation.
4. **(I · Conceptual)** Why do timeouts and idempotency belong together?
5. **(B · Conceptual)** LB vs reverse proxy vs API gateway — one responsibility unique to each.
6. **(A · Scenario)** A service intermittently produces duplicate side effects after deploys. Enumerate distributed causes and fixes.

## Milestone quiz (M1 architecture-level)

1. **(A · Architecture)** Sketch (diagram) the full path of an authenticated, rate-limited, paginated request from an AI agent to a backend, labeling where each M1 concept applies.
2. **(A · Design)** You must standardize 3 vendor incident APIs into one model. Describe contracts, transformations, auth normalization, and failure handling.

## Scoring

- Pass threshold per week: **80%**.
- Milestone quiz is reviewed qualitatively as part of `assessments/m1-foundations.md`.
