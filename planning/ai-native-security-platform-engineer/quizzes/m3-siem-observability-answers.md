# M3 SIEM & Observability — Answer Key

> Attempt `m3-siem-observability.md` first. Rationale included.

## Week 9 — SIEM Fundamentals

1. **c) event.**
2. **b) normalized fields** — correlation joins on shared field meaning.
3. Failed logins (auth), then a success (auth), then a data export (API) by the same user within a short window correlate into one high-severity incident.
4. Event = one record; alert = event/pattern matching a detection; incident = correlated alerts needing response. Scale: millions of events → thousands of alerts → dozens of incidents.
5. Collect via CloudTrail API + Okta system log + K8s audit webhook → normalize to canonical schema (user/src.ip/action/outcome) → correlate cross-source → raise incidents; enrich with TI/asset/identity.
6. Diagnose: measure the rule's true/false positive rate on historical data; check for over-broad conditions/missing filters; tune thresholds, add context/allowlists, or convert to correlation; re-test before redeploy.

## Week 10 — Log Analytics

1. **b) RFC 5424.**
2. **b) buffering/replay/decoupling.**
3. Schema-on-write (index-time): fields fixed at ingest — fast search, rigid, more storage. Schema-on-read: extract at query time — flexible, cheaper, slower. Choose per field by query frequency.
4. Streaming for low-latency detection/alerting; batch for heavy aggregations, backfills, cost efficiency. Often both.
5. Edge collectors (Fluent Bit/Vector) reduce/normalize → Kafka buffer (partitioned) → stream processor parse+normalize+enrich → tiered store; keep raw for replay; drop noisy fields at edge to cut cost; DLQ for failures.
6. Detect via a parse-success/failure metric + record-count reconciliation (in vs out) + DLQ monitoring; prevent by versioning parsers, testing against a sample corpus in CI, and alerting on parse-failure-rate.

## Week 11 — OpenTelemetry

1. **c) traces.**
2. **c) gRPC or HTTP.**
3. Both define shared field/attribute meaning so data is portable and correlatable across sources/backends; semconv is the OTel equivalent of log normalization schemas (OCSF/ECS).
4. Receiver: OTLP/syslog/Prometheus; Processor: batch/redact/tail-sampling; Exporter: OTLP-to-Tempo/Prometheus/Loki/Kafka.
5. Three pipelines in one Collector: traces→tail_sampling→Tempo; metrics→batch→Prometheus; logs→redact+batch→Loki+Kafka(→SIEM). Redaction processor drops secret headers.
6. High-cardinality label (e.g., user id/request id as a metric label) explodes series count → OOM. Fix: remove unbounded labels, use exemplars/traces for per-request detail, aggregate.

## Week 12 — Observability Platforms

1. **c) Prometheus.**
2. **a) Rate/Errors/Duration.**
3. Error budget = 1 − SLO; the allowed unreliability over a window. Spend on release velocity; when exhausted, freeze risky changes until it recovers.
4. Both consume telemetry (often one pipeline); observability answers "healthy/fast?" for SRE/dev, SIEM answers "under attack?" for security. Different analytics + audiences.
5. SLIs: success rate + p99 latency; SLO: 99.9%/p99<100ms; alerts: multi-window burn-rate; RED dashboard: rate/errors/duration from `http_server_requests_total` + duration histogram.
6. The alert is cause-based/too sensitive (not tied to user-facing SLO). Fix: alert on SLO burn/symptoms, add `for:` duration, raise threshold, or downgrade to a ticket.

## Milestone quiz

1. Diagram must show: sources → OTel/Fluent Bit collectors → router (Cribl/Vector) → Kafka (buffer/replay) → normalize+enrich (redaction) → split to SIEM index (correlation→incidents) and Prometheus/Tempo/Loki (Grafana dashboards/alerts); label at-least-once + idempotency.
2. One collection layer (OTel Collector + Kafka) with fan-out: security-relevant logs → SIEM (normalized to OCSF/ECS, redacted, retained per compliance); ops signals → LGTM. Shared: collection, transport, normalization, redaction. Diverges: analytics (correlation vs SLO), retention, access control. Tradeoffs: cost/duplication vs governance; must not leak PII to ops or lose security fidelity.
