# M6 Security & Integration — Quiz (Weeks 21–24)

> Answers + rationale in `m6-security-integration-answers.md`. Tags: (F)/(B)/(I)/(A). Pass ≥ 80% per week.
> Scope strictly from `learning_plan.md` L638–L723 + `init.md` L118–L177,L634–L730,L1008–L1031.

## Week 21 — Security Engineering (Advanced)

1. **(A · MCQ)** The #1 API risk (broken object-level authz) is abbreviated: (a) SSRF (b) BOLA (c) CSRF (d) XXE
2. **(A · MCQ)** Zero trust's core maxim is: (a) trust the network (b) never trust, always verify (c) perimeter only (d) allow by default
3. **(A · MCQ)** Best tool for policy-as-code authz decisions: (a) Vault (b) OPA (c) Kafka (d) Redis
4. **(A · Conceptual)** Why use dynamic, short-lived secrets over static credentials?
5. **(A · Scenario)** Threat-model (STRIDE) an MCP write tool exposed over HTTP; list mitigations.
6. **(A · Debugging)** An agent exfiltrated data via a tool. Which OWASP LLM risks apply and how do you close them?

## Week 22 — API Standardization (Advanced)

1. **(A · MCQ)** Isolating your core model from vendor models is the: (a) facade (b) anti-corruption layer (c) singleton (d) proxy
2. **(A · MCQ)** Which change is backward-compatible? (a) remove a field (b) rename a field (c) add an optional field (d) change a type
3. **(A · MCQ)** Consumers of a standardization layer should depend on: (a) each vendor SDK (b) the unified contract (c) the database (d) raw payloads
4. **(A · Conceptual)** Why is contract-first design central to standardizing hundreds of integrations?
5. **(A · Scenario)** Standardize alerts from CrowdStrike + Splunk + ServiceNow into one model; show severity mapping + fidelity.
6. **(A · Debugging)** A new vendor field silently changed type and broke consumers. What compat/versioning process prevents this?

## Week 23 — Unified Platform Design (Advanced)

1. **(A · MCQ)** In the source's stack, agents reach standardized APIs via: (a) SSH (b) the MCP protocol (c) raw SQL (d) email
2. **(A · MCQ)** Security + observability in a unified platform should be: (a) per-service snowflakes (b) cross-cutting/inherited (c) optional (d) client-side only
3. **(A · Conceptual)** Distinguish a platform capability from its API abstraction.
4. **(A · Scenario)** Design a unified security platform integrating SIEM + MCP + standardization + security + observability.
5. **(A · Debugging)** Teams keep re-implementing auth per integration. What platform mechanism fixes this?

## Week 24 — Architecture Design (Advanced)

1. **(A · MCQ)** Best default for scaling stateless services is: (a) vertical only (b) horizontal behind a LB (c) a bigger DB (d) one giant instance
2. **(A · MCQ)** A pattern that fails fast + protects a caller from a down dependency is a: (a) saga (b) circuit breaker (c) singleton (d) facade
3. **(A · Conceptual)** Why measure (traces/SLOs) before optimizing performance?
4. **(A · Scenario)** Architect the platform for a 10x log-ingestion spike without loss or breaching SLOs.
5. **(A · Debugging)** p99 latency spikes only under load though averages look fine. How do you find + fix the cause?

## Scoring

| Correct / 22 | Verdict |
| ------------ | ------- |
| ≥ 18 | Strong — proceed to capstone |
| 14–17 | Adequate — review weak weeks |
| < 14 | Repeat weak weeks before the M6 assessment |
