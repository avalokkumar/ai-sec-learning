# TODO — M3 Log Pipeline + Observability

## Week 9 — SIEM fundamentals

- [ ] Finalize `schema/canonical-event.schema.json` (extend fields as needed) (E1)
- [ ] Write threshold + correlation rules (pseudocode) in `docs/` (E2)
- [ ] Pipeline diagram with normalization points in `docs/` (E3)

## Week 10 — Log analytics

- [ ] `pipeline/vector.toml`: parse syslog + JSON → canonical (E4)
- [ ] `src/normalize.py`: write per-source PARSERS that feed `to_canonical()` (E4)
- [ ] Kafka topics `logs.raw` + `logs.normalized`; produce/consume (E5)
- [ ] DLQ topic `logs.dlq` + parse-failure metric (E6)
- [ ] Index to OpenSearch/Loki; run failed-login search in 2 dialects (E7)
- [ ] `pytest tests/` passes (normalizer check)

## Week 11 — OpenTelemetry

- [ ] Auto-instrument M1 API; OTLP → Jaeger/Tempo (E8)
- [ ] One manual span + one custom counter (E9)
- [ ] `otel/collector.yaml`: OTLP → Tempo + Prometheus + Loki (E10)
- [ ] Redaction processor + tail-sampling (E11)
- [ ] Logs exporter → Kafka (feeds SIEM path)

## Week 12 — Observability platforms

- [ ] `docker-compose.yaml`: Grafana + Prometheus + Tempo + Loki (E12)
- [ ] `dashboards/`: RED dashboard for M1 API + SLO + burn-rate alert (E13)
- [ ] metric→trace→log drilldown; RCA writeup in `docs/` (E14)

## Assessment prep

- [ ] Evidence in `examples/` (kubectl/curl/queries/screenshots)
- [ ] Design doc in `docs/` (Part A)
- [ ] Troubleshooting writeups (Part C)
- [ ] No secrets/PII in stored telemetry (redaction verified)
- [ ] Update `../../progress-tracker.md`
