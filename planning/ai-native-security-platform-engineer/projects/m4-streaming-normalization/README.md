# M4 Project — Streaming Normalization

> **Milestone:** M4 Data Platforms · **Type:** template with intentional TODOs. You complete it.
> Builds on M3: reuses the canonical event schema + `normalize.py`, adds Kafka transport, a streaming pipeline, and multi-source integrations.

## Goal

Build the **data platform layer**: real-shaped sources → collectors → **Kafka** → **streaming normalization** (parse/transform/normalize/enrich/redact/compress) → SIEM/observability sinks, with a **DLQ** and a **repeatable source-onboarding** path. This is the "scalable ingestion + processing pipelines using Kafka and OpenTelemetry" outcome (`docs/init.md` L1028).

```mermaid
flowchart LR
    S1[syslog] & S2[CloudTrail JSON] & S3[K8s audit] --> COL[Vector/OTel collectors]
    COL --> KR[(Kafka logs.raw)] --> SP[stream normalize + redact + window]
    SP --> KN[(Kafka logs.normalized zstd)] --> SIEM[SIEM index]
    SP -->|invalid| DLQ[(Kafka logs.dlq)]
```

## Scope (W13→W16)

| Week | Add |
| ---- | --- |
| W13 | Kafka topics + producer/consumer group + delivery semantics |
| W14 | Streaming normalization pipeline + DLQ + compression + windowing |
| W15 | Integrate 3 sources (syslog, cloud JSON, K8s audit) via per-source maps |
| W16 | Revision: full source→SIEM+dashboards demo |

## Layout

```text
m4-streaming-normalization/
├── README.md · requirements.md · architecture.md · TODO.md · notes.md
├── src/            # source_maps.py + dedupe (implemented helpers + TODOs); reuse M3 normalize.py
├── tests/          # runnable check (mapping + idempotent dedupe)
├── pipeline/       # Vector/Kafka-Streams config (stubs)
├── samples/        # sample raw logs per source
├── examples/       # evidence (topic lists, consumer output)
├── docs/           # M4 design doc for the assessment
└── docker-compose.yaml  # Kafka/Redpanda + collectors (stub)
```

## Prereqs

- Docker + docker-compose; Kafka/Redpanda; Vector or Kafka Streams/Flink; `python3` + `pytest`.
- Reuse `../m3-log-pipeline-observability/schema/canonical-event.schema.json` + `src/normalize.py`.

## Done when

All checks in `../../assessments/m4-data-platforms.md` Part B pass and `TODO.md` is complete.

## Ground rules

- Normalize once, early, to the canonical schema; never silently drop (DLQ).
- Redact secrets/PII in-pipeline; keep raw + source-namespaced fields for fidelity.
- Onboard sources via the reusable map/template, not one-off scripts.
