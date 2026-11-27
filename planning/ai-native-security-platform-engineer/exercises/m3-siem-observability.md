# M3 SIEM & Observability — Exercises (Weeks 9–12)

> Acceptance-checked, hands-on. Build in `projects/m3-log-pipeline-observability/`.
> Tags: (F)oundation (B)asic (I)ntermediate (A)dvanced. OSS-first (Elastic/OpenSearch, Vector, Fluent Bit, Kafka, OTel, Grafana/Prometheus/Loki/Tempo).

## Week 9 — SIEM Fundamentals

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E1 | Map 3 raw logs (auth/API/cloud) to the canonical event schema | B | All 3 produce valid canonical JSON with same field meanings |
| E2 | Write a threshold + a correlation rule (pseudocode) for brute-force→exfil | I | Rules produce one incident from the multi-step scenario |
| E3 | Diagram the SIEM pipeline for your sources with normalization points | F | Diagram labels collect→normalize→correlate→incident |

## Week 10 — Log Analytics

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E4 | Vector/Fluent Bit config: parse syslog + JSON → canonical schema | I | Structured, normalized records emitted |
| E5 | Kafka (docker) with `logs.raw` + `logs.normalized`; produce/consume | I | Messages flow raw→processor→normalized |
| E6 | Add a DLQ + parse-failure-rate metric | A | Bad records go to DLQ; metric increments; nothing silently dropped |
| E7 | Same search in two dialects (ES-DSL + LogQL) | B | Both return the failed-login count |

## Week 11 — OpenTelemetry

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E8 | Auto-instrument M1 API; export traces (OTLP) to Jaeger/Tempo | I | Traces visible; spans across gateway→api |
| E9 | Add one manual span + one custom counter | I | Custom span/metric appear in backend |
| E10 | OTel Collector: OTLP receiver → Tempo + Prometheus + Loki | I | All three signals land in their backends |
| E11 | Add redaction processor + tail-sampling | A | Authorization header dropped; error traces kept, others sampled |

## Week 12 — Observability Platforms

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E12 | docker-compose Grafana+Prometheus+Tempo+Loki fed by OTel | I | Unified Grafana with all data sources |
| E13 | RED dashboard for M1 API + one SLO + burn-rate alert | I | Dashboard shows rate/errors/duration; alert fires on injected errors |
| E14 | Latency issue → metric→trace→log drilldown → root cause writeup | A | RCA doc links the three signals via trace ID |

## Definition of "done"

- Configs + dashboards committed; evidence (screenshots/queries) in project `examples/`.
- One-line reflection per exercise in project `notes.md`.
- Redaction verified on any exercise touching real headers/payloads (no secrets in stored telemetry).
