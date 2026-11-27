# observability/ — from telemetry to insight

> **Domain:** observability
> **Target level:** Advanced → Intermediate
> **Source specs:** feature-010 (Week 11), feature-011 (Week 12) — `planning/ai-native-security-platform-engineer/features/`
> **Prerequisites:** [[http-and-rest]], [[distributed-systems]], [[networking-tcp-tls-dns]], [[log-analytics]]
> **Feeds into:** [[data-pipelines]], [[siem-fundamentals]], M3 project, M6 unified platform

This domain is how you *operate* the platforms you build. You instrument services once (OpenTelemetry), route the signals through a vendor-neutral Collector, and land them in backends that turn raw telemetry into monitoring, alerting, dashboards, and distributed tracing. The same collection layer feeds both the observability stack (health/speed) and the [[log-analytics|SIEM]] (attacks) — one pipeline, two intents. Get the signal model and semantic conventions right and every downstream question (Is it healthy? Where is it slow? Are we under attack?) becomes answerable without shipping new code.

## Notes

| Note | Covers | Level | Source |
| ---- | ------ | ----- | ------ |
| [[telemetry-signals]] | Logs vs metrics vs traces, spans, context propagation, semantic conventions, signal correlation | Advanced | feature-010 |
| [[opentelemetry]] | OTLP wire protocol, the Collector (receivers→processors→exporters), SDKs, auto/manual instrumentation, sampling | Advanced | feature-010 |
| [[observability-platforms]] | Monitoring, alerting, dashboards (RED/USE), SLIs/SLOs/error budgets, distributed tracing, Prometheus/Grafana/Tempo/Loki/Jaeger | Intermediate | feature-011 |

## Intra-domain flow

```mermaid
flowchart TD
    TS[telemetry-signals<br/>logs · metrics · traces + semconv] --> OT[opentelemetry<br/>OTLP + Collector + SDKs]
    OT --> OP[observability-platforms<br/>monitor · alert · dashboard · trace]

    TS -.signal model.-> OP
    OT --> DP[[data-pipelines]]
    OT --> SIEM[[log-analytics]]
    OP --> PROJ([M3 project: dashboards + SLO alerts])
```

**Reading order (Week 11 → Week 12):** `telemetry-signals` (the signal model + semantic conventions) → `opentelemetry` (how to emit and route them) → `observability-platforms` (how to consume them for operations). The three build strictly on each other: you cannot reason about a Grafana dashboard until you understand what a metric *is* and how a trace links across services.

## Why the split

- **telemetry-signals** = the *data model* — signal-agnostic vocabulary (span, counter, resource, `traceparent`, semconv) that the rest of the domain assumes.
- **opentelemetry** = the *collection standard* — one protocol (OTLP) and one pipeline (Collector) that carry those signals vendor-neutrally.
- **observability-platforms** = the *operational layer* — Prometheus/LGTM turning signals into SLOs, alerts, dashboards, and RCA.
