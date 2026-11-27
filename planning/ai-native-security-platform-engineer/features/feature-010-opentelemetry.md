# Feature 010 — OpenTelemetry: Logs, Metrics, Traces, OTLP, Collectors, Instrumentation (Week 11)

> **Milestone:** M3 SIEM & Observability · **Week:** 11 · **Source:** `docs/learning_plan.md` L404–L427; depth from `docs/init.md` L457–L501, L861–L872.
> **Week level (source):** **Advanced** — *"Must learn deeply"* (`init.md` L459; `learning_plan.md` L410–L412). Target: *build observability foundations* (L427).

---

## Title & Objectives

**Title:** One standard for all telemetry — OpenTelemetry's signals, semantic conventions, OTLP wire protocol, and the Collector.

**Objectives:**

- Master the three signals (logs, metrics, traces) + context propagation + semantic conventions.
- Understand OTLP, instrumentation (auto/manual), the Collector (receivers→processors→exporters), and exporters.
- Use OTel as the vendor-neutral collection standard feeding both observability platforms and the SIEM.

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Explain the three signals + when to use each |
| C2 | Explain trace context propagation (trace/span IDs) across services |
| C3 | Describe OTLP (gRPC/HTTP) + why a single protocol matters |
| C4 | Configure a Collector: receivers → processors → exporters |
| C5 | Instrument a service (auto + one manual span/metric) |
| C6 | Explain semantic conventions + why they enable portability (link to normalization) |

## Dependencies

- **Prereq:** feature-009 (collection/pipelines), feature-004 (distributed systems, request path), feature-001 (HTTP/OTLP-HTTP).
- **Feeds:** feature-011 (observability platforms consume OTel), M3 project, M4 (OTel → Kafka), the SIEM ingest path (`init.md` L89).

```mermaid
flowchart LR
    F009[Log Analytics] --> F010[OpenTelemetry]
    F004[DistSys] --> F010
    F010 --> F011[Observability Platforms]
    F010 --> SIEM[SIEM ingest]
    F010 --> M4[M4 pipelines]
```

## Concepts covered (from `learning_plan.md` L416–L423)

Logs · Metrics · Traces · Semantic conventions · OTLP · Collectors · Exporters · Instrumentation. (Plus `init.md` L489–L501 tools: Prometheus, Tempo, Loki, Grafana, Jaeger; L861–L872 OTLP/semconv specs.)

---

## 1. Introduction

**OpenTelemetry (OTel)** is a CNCF standard + toolkit for generating, collecting, and exporting telemetry — **logs, metrics, and traces** — in a **vendor-neutral** way. You instrument once (SDKs/auto-instrumentation), emit via **OTLP**, route through the **Collector**, and export to any backend (Prometheus, Tempo/Jaeger, Loki, a SIEM). It ends vendor lock-in for telemetry.

## 2. Why this topic exists

Before OTel, every vendor had its own agents/formats → lock-in + rework. OTel unifies telemetry the way OpenAPI unifies APIs. It's flagged **"must learn deeply"** (`init.md` L459) and sits directly on the SIEM ingest path (`init.md` L89, L944). *Work with OpenTelemetry & event-driven systems* is a stated outcome (`init.md` L1028, L1031).

## 3. Historical background

- **OpenTracing (2016)** + **OpenCensus (2017)** — competing tracing/metrics projects.
- **Merged into OpenTelemetry (2019, CNCF).**
- **Traces GA, then Metrics, then Logs** stabilized; **OTLP** became the canonical protocol.
- **Semantic conventions** stabilized (HTTP, DB, messaging, etc.) → portable telemetry.

## 4. Industry adoption

OTel is the de-facto telemetry standard; supported by Datadog, Grafana, Splunk, AWS, Azure, GCP, Honeycomb, etc. The **Collector** is widely deployed as an agent + gateway. OSS backends in `init.md` L493–L501: Prometheus (metrics), Tempo/Jaeger (traces), Loki (logs), Grafana (viz).

## 5. Core concepts

### 5.1 The three signals

- **Logs:** timestamped records (structured ideally). OTel unifies with trace context.
- **Metrics:** numeric measurements over time (counter, gauge, histogram) — aggregatable, cheap, great for alerting/dashboards.
- **Traces:** causal record of a request across services; a **trace** = tree of **spans** (each span = one operation with start/end + attributes).

Use metrics for "how much/how fast", traces for "where/why slow", logs for "what exactly happened".

### 5.2 Context propagation

A **trace context** (trace ID + span ID, W3C `traceparent` header) is propagated across service calls so spans link into one trace — this is how you follow a request through gateway → mesh → services (feature-004/006). Baggage carries key-value context alongside.

### 5.3 Semantic conventions

Standardized attribute names/values (e.g., `http.request.method`, `server.address`, `db.system`). Same idea as log normalization (feature-009): **shared field meaning → portability + correlation**. Instrument to semconv and any backend understands your data.

### 5.4 OTLP

**OpenTelemetry Protocol** — the standard wire format for exporting all three signals, over **gRPC** or **HTTP/protobuf** (feature-001/002). One protocol for everything → simpler pipelines, no per-signal adapters.

### 5.5 Instrumentation

- **Auto-instrumentation:** agents/libraries capture HTTP/DB/framework spans with no code change.
- **Manual:** create custom spans/metrics for business logic.
- **SDKs** per language (Java/Python/JS — feature-001 stacks).

### 5.6 The Collector

A vendor-neutral pipeline: **receivers** (OTLP, syslog, Prometheus, Fluent Forward) → **processors** (batch, filter, attributes, tail-sampling, redaction) → **exporters** (OTLP, Prometheus, Loki, Kafka, SIEM). Runs as **agent** (per node) and/or **gateway** (central). This is where OTel meets the log pipeline (feature-009).

```mermaid
flowchart LR
    R1[OTLP receiver] --> PROC[processors: batch, attributes, redact, sample]
    R2[syslog receiver] --> PROC
    R3[prometheus receiver] --> PROC
    PROC --> E1[exporter: Tempo/Jaeger]
    PROC --> E2[exporter: Prometheus/Mimir]
    PROC --> E3[exporter: Loki]
    PROC --> E4[exporter: Kafka -> SIEM]
```

### 5.7 Sampling

Head-based (decide at start) vs **tail-based** (decide after seeing the whole trace — keep errors/slow ones). Controls trace volume/cost while keeping signal.

## 6. Architecture — OTel feeding observability + SIEM

```mermaid
flowchart TD
    APP[Instrumented services] -->|OTLP| AGENT[OTel Collector agent]
    AGENT -->|OTLP| GW[OTel Collector gateway]
    GW --> TEMPO[Tempo/Jaeger traces]
    GW --> PROM[Prometheus metrics]
    GW --> LOKI[Loki logs]
    GW --> KAFKA[(Kafka)] --> SIEM[SIEM]
    TEMPO & PROM & LOKI --> GRAF[Grafana dashboards]
```

## 7. Components

SDKs/auto-instrumentation · OTLP · Collector (receivers/processors/exporters) · backends (Prometheus/Tempo/Jaeger/Loki) · Grafana · propagators (W3C TraceContext).

## 8. Workflows

- **Instrument:** add SDK/auto-instrumentation → emit OTLP → verify spans/metrics.
- **Collect + route:** Collector batches, redacts, samples, exports to backends + SIEM.
- **Investigate:** dashboard shows latency spike → jump to traces → find slow span → correlate logs by trace ID.

## 9. Design principles

- **Instrument to semantic conventions** (portability + correlation).
- **Collector as the integration point** (swap backends without touching apps).
- **Propagate context everywhere** (one trace across the whole request path).
- **Sample thoughtfully** (keep errors/outliers).

## 10. Best practices

- Use auto-instrumentation first; add manual spans for business-critical operations.
- Redact secrets/PII in Collector processors (feature-003/009).
- Batch + compress exports; run agent + gateway tiers.
- Correlate signals via trace ID/resource attributes (service.name, deployment.environment).
- Keep cardinality under control (metrics labels) to avoid blowups.

## 11. Security considerations

- Telemetry can leak secrets/PII → redaction processors; scrub headers/bodies.
- Secure OTLP endpoints (TLS/mTLS, auth) — it's an ingress.
- Trace data reveals system topology → protect access.
- For SIEM feed: OTel logs become security events — same normalization/redaction discipline (feature-009).

## 12. Performance considerations

- Batching + tail-sampling control volume/cost.
- Metrics cardinality is the classic footgun (avoid unbounded label values like user IDs).
- Collector gateway can be a bottleneck — scale horizontally; use Kafka for buffering to SIEM.

## 13. Real-world examples

- **Grafana LGTM stack** (Loki, Grafana, Tempo, Mimir) fed by OTel.
- **Jaeger** for distributed tracing of a microservice request.
- **OTel Collector** as the universal agent replacing multiple vendor agents.

## 14. Practical implementations

**Collector config (receivers → processors → exporters):**

```yaml
receivers:
  otlp:
    protocols: { grpc: {}, http: {} }
  syslog:
    tcp: { listen_address: "0.0.0.0:5514" }
    protocol: rfc5424
processors:
  batch: {}
  attributes/redact:
    actions:
      - { key: http.request.header.authorization, action: delete }   # redact secrets
  tail_sampling:
    policies: [{ name: errors, type: status_code, status_code: { status_codes: [ERROR] } }]
exporters:
  otlp/tempo: { endpoint: tempo:4317, tls: { insecure: true } }
  prometheus: { endpoint: "0.0.0.0:8889" }
  loki: { endpoint: "http://loki:3100/otlp/v1/logs" }
  kafka: { brokers: ["kafka:9092"], topic: "otel.logs" }   # -> SIEM
service:
  pipelines:
    traces:  { receivers: [otlp], processors: [batch, tail_sampling], exporters: [otlp/tempo] }
    metrics: { receivers: [otlp], processors: [batch], exporters: [prometheus] }
    logs:    { receivers: [otlp, syslog], processors: [attributes/redact, batch], exporters: [loki, kafka] }
```

**Manual instrumentation (Python) — a custom span + counter:**

```python
from opentelemetry import trace, metrics
tracer = trace.get_tracer("incidents")
meter = metrics.get_meter("incidents")
created = meter.create_counter("incidents.created")

def create_incident(inc):
    with tracer.start_as_current_span("create_incident") as span:
        span.set_attribute("incident.severity", inc["severity"])  # semconv-style attribute
        # ... business logic ...
        created.add(1, {"severity": inc["severity"]})
```

**Propagate context across an HTTP call (concept):** inject `traceparent` header on outbound requests (auto-instrumentation does this) so the downstream span joins the same trace.

## 15. Interview questions

1. The three signals — when do you reach for each?
2. What is a trace/span, and how does context propagation link services?
3. What is OTLP and why does a single protocol simplify pipelines?
4. Collector receivers/processors/exporters — give an example of each.
5. Head vs tail sampling — tradeoffs.
6. Why do semantic conventions matter (tie to log normalization)?
7. How would you feed OTel logs into a SIEM safely?

## 16. Quiz questions (answers in `quizzes/m3-siem-observability-answers.md`)

- **(F · MCQ)** Which signal best answers "where is the request slow?" (a)metrics (b)logs (c)traces (d)events
- **(I · MCQ)** OTLP can be transported over… (a)only gRPC (b)only HTTP (c)gRPC or HTTP (d)only Kafka
- **(I · Conceptual)** Explain how semantic conventions relate to log normalization (feature-009).
- **(A · Scenario)** Design a Collector pipeline feeding traces→Tempo, metrics→Prometheus, logs→Loki+SIEM, with redaction + sampling.
- **(A · Debugging)** Metric cardinality explodes and Prometheus OOMs. Root cause + fix.

## 17. Exercises (see `exercises/m3-siem-observability.md` E8–E11)

1. Auto-instrument the M1 API; export traces via OTLP to Jaeger/Tempo (docker).
2. Add one manual span + one custom counter to a business operation.
3. Run an OTel Collector with OTLP receiver → Tempo + Prometheus + Loki exporters.
4. Add a redaction processor + tail-sampling; verify secrets are dropped and errors kept.

## 18. Milestone exercises (M3 project)

- Add OTel Collector to the pipeline: logs → Loki + Kafka(→SIEM); metrics/traces → Prometheus/Tempo.

## 19. References (official)

- **OpenTelemetry docs** — <https://opentelemetry.io/docs/>
- **OTel specification** — <https://opentelemetry.io/docs/specs/otel/>
- **OTLP specification** — <https://opentelemetry.io/docs/specs/otlp/>
- **Semantic conventions** — <https://opentelemetry.io/docs/specs/semconv/>
- **OTel Collector** — <https://opentelemetry.io/docs/collector/>
- **W3C Trace Context** — <https://www.w3.org/TR/trace-context/>

## 20. Revision notes (also `revisions/m3.md`)

- Three signals: metrics (how much/fast), traces (where/why), logs (what).
- Trace = tree of spans; context propagation (W3C traceparent) links services.
- OTLP = one protocol (gRPC/HTTP) for all signals.
- Collector: receivers → processors (batch/redact/sample) → exporters; agent + gateway tiers.
- Semantic conventions = shared field meaning (portability + correlation) — same idea as log normalization.
- Sampling: head vs tail (keep errors/outliers); watch metric cardinality.

---

## Recommended target level

**Advanced / deep** (`init.md` L459 "must learn deeply", L890). This is one of the highest-priority topics — invest here. Depth: instrument, run the Collector, route to multiple backends + SIEM, reason about sampling/cardinality/redaction.

## Completion criteria (Week 11)

- [ ] C1–C6 met.
- [ ] Exercises E8–E11 pass.
- [ ] Week-11 quiz ≥ 80%.
- [ ] OTel Collector integrated into the M3 pipeline (logs→Loki+Kafka, metrics/traces→Prometheus/Tempo).
