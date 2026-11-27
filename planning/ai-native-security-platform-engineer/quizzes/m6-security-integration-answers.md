# M6 Security & Integration — Answer Key + Rationale

> For `m6-security-integration.md`. Rationale cites `learning_plan.md` L638–L723 + `init.md` L118–L177,L634–L730.

## Week 21 — Security Engineering

1. **(b) BOLA.** Broken Object Level Authorization is #1 on the OWASP API Security Top 10 — authorize per object, not just per endpoint (feature-021 §5.1).
2. **(b) never trust, always verify.** Zero trust removes implicit network trust; verify every principal, least privilege, assume breach (NIST SP 800-207; feature-021 §5.4).
3. **(b) OPA.** Open Policy Agent externalizes authz as testable policy-as-code (Rego); Vault=secrets, Kafka=streaming, Redis=cache (feature-021 §5.6).
4. Dynamic/short-lived secrets shrink the exposure window (auto-expire), enable rotation without redeploys, are audited, and reduce blast radius if leaked — unlike static creds sitting in config indefinitely.
5. STRIDE on the tool: Spoofing→OAuth + mTLS; Tampering→input validation + TLS; Repudiation→audit log to SIEM; Information disclosure→least-privilege creds + redaction; DoS→rate limit/quota; Elevation→server-side per-tool authz (OPA) + approval gate + idempotency.
6. LLM risks: prompt injection (esp. indirect), excessive agency, sensitive-info disclosure, insecure output handling. Close them: treat retrieved/tool text as untrusted, scope tools + budgets + approvals, restrict retrievable/egress data + redact, validate structured output, audit + detect via SIEM.

## Week 22 — API Standardization

1. **(b) anti-corruption layer.** The ACL isolates the core unified model from external vendor models/quirks (feature-022 §5.6).
2. **(c) add an optional field.** Additive/optional = backward-compatible; removing, renaming, or retyping breaks consumers (feature-022 §5.4).
3. **(b) the unified contract.** Consumers depend only on the contract; adapters absorb vendor differences (feature-022 §5.1).
4. Contract-first makes the unified contract the single source of truth: consumers code once against it, adapters conform to it, changes are validated against it, and hundreds of integrations "behave similarly" (`init.md` L153–L164).
5. One `Alert{id, source, severity, entities, created_at, raw}`; each vendor adapter maps its fields; severities normalized via an explicit map (CrowdStrike 1–5, Splunk low/high, SNOW P1–P4 → one enum); raw vendor payload kept under `raw`/namespace for fidelity.
6. Contract-first + a compatibility checker in CI (removing/renaming/retyping = breaking) + explicit versioning (support N/N-1) + contract tests against vendor sample payloads + deprecation on telemetry — a silent type change is caught before release.

## Week 23 — Unified Platform Design

1. **(b) the MCP protocol.** Users→AI Agents→MCP→Standardized APIs→Gateway→SIEM/tools (`init.md` L12–L39).
2. **(b) cross-cutting/inherited.** Security + observability are platform-wide concerns every capability inherits, not per-service reinventions (feature-023 §5.3, §5.6).
3. A **capability** is what the platform does (e.g., "alerts", "search"); its **API abstraction** is the stable contract through which consumers use it without touching the implementation (feature-023 §5.1–5.2).
4. Gateway + unified standardized APIs (feature-022) over composable capabilities: SIEM/data (M3/M4), MCP tool surface (M5), integration adapters; security platform (IAM/OPA/Vault/mTLS) + observability (OTel/SLOs) cross-cutting; capability registry for discovery.
5. A shared **security platform** capability (central IAM + gateway authn + OPA authz + Vault secrets) that every capability inherits — teams stop hand-rolling auth per integration (feature-023 §5.3, §5.7).

## Week 24 — Architecture Design

1. **(b) horizontal behind a LB.** Stateless services scale out horizontally behind a load balancer (feature-024 §5.2).
2. **(b) circuit breaker.** Fails fast + protects the caller from a failing dependency; pair with bulkheads + timeouts (feature-024 §5.6).
3. Optimizing without measurement wastes effort on the wrong bottleneck; traces/SLOs reveal the real hot path and tail latency (p99) so you fix what actually matters and can verify improvement (feature-024 §5.7).
4. Kafka partitions + consumer-group autoscale to absorb the surge (at-least-once + idempotency, no loss), backpressure/DLQ, cache hot reads, stateless normalizers scaled horizontally; watch SLOs/error budgets; degrade gracefully if needed.
5. Averages hide tail latency; investigate p99 with traces under load — likely GC pauses, lock/queue contention, cache stampede, or a saturated downstream. Fix: add capacity/partitioning, cache with jitter, tune pools, circuit-break the slow dependency; re-verify p99.

## Grading

Count correct / 22. MCQ = exact letter; conceptual/scenario/debugging = key points present.
