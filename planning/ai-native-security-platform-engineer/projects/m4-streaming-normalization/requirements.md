# Requirements — M4 Streaming Normalization

## Functional (Must)

- **F1** Kafka topics `logs.raw`, `logs.normalized`, `logs.dlq`.
- **F2** Producer + consumer group; offsets committed AFTER processing (at-least-once).
- **F3** Streaming normalization: raw → canonical schema (reuse M3 `normalize.py`), compressed (zstd).
- **F4** DLQ for unparseable/invalid records + a parse-failure metric (never silently drop).
- **F5** Redaction of secrets/PII in-pipeline.
- **F6** 1-minute tumbling window: failed-login count per user (feeds a detection).
- **F7** Integrate 3 sources (syslog, CloudTrail-shaped JSON, K8s audit) via per-source maps.
- **F8** Field-conflict resolution to one canonical schema + source-namespaced raw fields.
- **F9** Idempotent sink keyed on a dedupe key (replays don't duplicate).

## Functional (Could)

- **S1** Schema Registry + compatibility checks on topics.
- **S2** Reprocess history by replaying `logs.raw` through an updated pipeline.
- **S3** CEF/LEEF source parsing.

## Non-Functional

- **Reliability:** at-least-once + idempotent ≈ effectively-once; replayable via offsets; backpressure.
- **Scale:** partition by key; batch + compress; bounded window state.
- **Security:** TLS/auth on Kafka + collectors; source-aware redaction; protect DLQ.
- **Quality:** `pytest tests/` green; normalized output validates vs the M3 schema.
- **Repeatability:** onboarding a source = add a map + test, not a bespoke script.

## Out of scope

- Multi-broker HA Kafka; single-node/Redpanda is fine.
- Flink cluster ops depth; a single stream processor suffices.
- A real commercial SIEM sink (OpenSearch/Loki or a topic stands in).
