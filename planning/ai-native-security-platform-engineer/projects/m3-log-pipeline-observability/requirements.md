# Requirements — M3 Log Pipeline + Observability

## Functional (Must)

- **F1** Canonical event schema (JSON Schema) all sources normalize to.
- **F2** Collector parses ≥2 formats (syslog + JSON app logs) → canonical.
- **F3** Kafka `logs.raw` + `logs.normalized` topics; normalizer in between.
- **F4** DLQ (`logs.dlq`) for unparseable records + a parse-failure metric (never silently drop).
- **F5** Normalized records indexed + searchable (OpenSearch/Elastic or Loki).
- **F6** M1 API auto-instrumented; traces via OTLP to Tempo/Jaeger.
- **F7** OTel Collector routes traces→Tempo, metrics→Prometheus, logs→Loki + Kafka.
- **F8** Redaction (drop secret headers) + tail-sampling (keep errors).
- **F9** Grafana RED dashboard for the M1 API + one SLO + burn-rate alert.
- **F10** metric→trace→log correlation via trace ID demonstrated.

## Functional (Could)

- **S1** Correlation rule producing an "incident" from brute-force→exfil across sources.
- **S2** CEF/LEEF source parsing in addition to syslog+JSON.
- **S3** Reprocess history by replaying a Kafka topic through an updated normalizer.

## Non-Functional

- **Scale-minded:** edge reduction + compression; partitioned Kafka; batch heavy work.
- **Reliability:** at-least-once + idempotent (keyed on event id) ≈ effectively-once; replayable.
- **Security:** redact secrets/PII in-pipeline; TLS on collectors; least-privilege on stores.
- **Cost:** index only frequently searched fields; tail-sample traces; retention tiers.
- **Quality:** `pytest tests/` green; normalized output validates against the schema.

## Out of scope

- A real commercial SIEM (use OpenSearch/Loki as the store; concepts transfer).
- Production-grade HA Kafka/Elastic; single-node docker is fine.
- Detection-content engineering depth (one example rule suffices).
