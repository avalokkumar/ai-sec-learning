# M3 Project — Log Pipeline + Observability

> **Milestone:** M3 SIEM & Observability · **Type:** template with intentional TODOs. You complete it.
> Builds on M1/M2: instruments the Incidents API and normalizes its (and other) logs into a SIEM-style pipeline + observability stack.

## Goal

Build a **large-scale-style log pipeline** (collect → normalize → buffer → index) plus an **observability stack** (metrics/traces/logs → dashboards/alerts), from **one collection layer** that could feed both a SIEM and observability — the exact convergence in `docs/init.md` L78–L102, L1026.

```mermaid
flowchart LR
    SRC[syslog + JSON app logs + M1 API] --> COL[Vector/Fluent Bit + OTel Collector]
    COL --> KRAW[(Kafka: logs.raw)]
    KRAW --> NORM[normalize -> canonical schema]
    NORM --> KNORM[(Kafka: logs.normalized)]
    KNORM --> IDX[OpenSearch/Loki index+search]
    COL --> PROM[Prometheus] & TEMPO[Tempo]
    IDX & PROM & TEMPO --> GRAF[Grafana dashboards + alerts]
    NORM -->|bad| DLQ[(logs.dlq)]
```

## Scope (W9→W12)

| Week | Add |
| ---- | --- |
| W9 | Define canonical event schema (`schema/canonical-event.schema.json`) |
| W10 | Collector config + Kafka topics + normalizer + DLQ + search |
| W11 | OTel Collector: traces→Tempo, metrics→Prometheus, logs→Loki+Kafka; redaction + sampling |
| W12 | Grafana RED dashboard + SLO + burn-rate alert; metric→trace→log drilldown |

## Layout

```text
m3-log-pipeline-observability/
├── README.md · requirements.md · architecture.md · TODO.md · notes.md
├── schema/           # canonical event JSON Schema (define in W9)
├── pipeline/         # Vector/Fluent Bit config (stubs)
├── otel/             # OTel Collector config (stub)
├── src/              # normalizer (implemented helpers + TODOs)
├── tests/            # runnable check for the normalizer
├── dashboards/       # Grafana dashboards + Prometheus rules (stubs)
├── examples/         # sample logs + evidence
├── docs/             # M3 design doc for the assessment
└── docker-compose.yaml  # local stack (stub)
```

## Prereqs

- Docker + docker-compose; the M1 API image; `python3` + `pytest` for the normalizer check.
- OSS stack: Kafka, Vector/Fluent Bit, OpenSearch or Loki, OTel Collector, Prometheus, Tempo, Grafana.

## Done when

All checks in `../../assessments/m3-siem-observability.md` Part B pass and `TODO.md` is complete.

## Ground rules

- Normalize once, early, to the canonical schema; never silently drop records (use the DLQ).
- Redact secrets/PII in the pipeline — no tokens/PII in stored telemetry.
- Config-as-code; keep raw for replay per a stated retention policy.
