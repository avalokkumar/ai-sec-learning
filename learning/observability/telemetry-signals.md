# Telemetry Signals — Logs, Metrics, Traces, and Correlation

> **Domain:** observability
> **Target level:** Advanced
> **Source specs:** feature-010 (Week 11) — planning/ai-native-security-platform-engineer/features/feature-010-opentelemetry.md
> **Prerequisites:** [[http-and-rest]], [[distributed-systems]], [[log-analytics]]
> **Feeds into:** [[opentelemetry]], [[observability-platforms]], [[data-pipelines]]

---

## 1. Introduction

A **telemetry signal** is one category of machine output you collect to understand a system's behavior. OpenTelemetry defines three: **logs** (what happened), **metrics** (how much / how fast), and **traces** (where / why). Each answers a different question, and their real power is **correlation** — pivoting from a metric spike to the exemplar trace to the exact log line, all glued together by shared **context** (trace/span IDs) and shared field meaning (**semantic conventions**). This note is the data model the rest of the domain assumes.

## 2. Learning objectives

- Define the three signals and state which question each answers best.
- Explain a trace as a tree of spans and how **context propagation** (W3C `traceparent`) links spans across services.
- Explain metric instrument types (counter, gauge, histogram) and why aggregation makes metrics cheap.
- Explain **semantic conventions** and tie them to log normalization ([[log-analytics]]).
- Correlate a latency symptom → trace → log by trace ID.

## 3. Why this topic exists

In a distributed system ([[distributed-systems]]), no single machine holds the answer to "why was that request slow?" A request crosses a gateway, a mesh, and several services; failure is partial and latency is emergent. You need signals that (a) span services and (b) share a vocabulary so you can join them. Ad-hoc `printf` logging cannot do this. A deliberate three-signal model, plus context propagation and standardized attributes, is what turns scattered output into answerable questions.

## 4. Industry adoption

The "three pillars" framing is industry-standard and predates OpenTelemetry (Prometheus for metrics from 2012, Zipkin/Jaeger for traces, structured logging everywhere). OTel unified them under one data model and one set of **semantic conventions**, now adopted by Datadog, Grafana, Splunk, AWS/Azure/GCP, Honeycomb, and New Relic. W3C **Trace Context** (`traceparent`/`tracestate`) is a Recommendation implemented by every major tracer, which is why cross-vendor traces link at all.

## 5. Architecture overview

The signals share a common substrate — a **Resource** (what produced the telemetry: `service.name`, `deployment.environment`) — and traces carry **context** that lets logs and metrics point back to a specific request.

```mermaid
flowchart TD
    REQ[Incoming request<br/>gateway sets/propagates traceparent] --> SVC[Service A]
    SVC -->|traceparent header| SVCB[Service B]

    subgraph Signals emitted
      T[Trace<br/>tree of spans A→B]
      M[Metrics<br/>counters / histograms]
      L[Logs<br/>records w/ trace_id, span_id]
    end

    SVC --> T
    SVC --> M
    SVC --> L
    SVCB --> T

    RES[[Resource: service.name, env, host]] -.attached to.-> T
    RES -.attached to.-> M
    RES -.attached to.-> L

    T -. trace_id .-> L
    M -. exemplar → trace_id .-> T
```

**Prose:** a metric can attach an **exemplar** (a sample trace ID for a data point), so a latency histogram bucket points at a real slow trace; that trace's ID appears on every log line the request produced. Correlation is not magic — it is these shared identifiers plus a shared Resource.

## 6. Core concepts

### 6.1 The three signals

- **Logs** — timestamped records of discrete events. Ideally **structured** (key/value) not free text. OTel logs carry `trace_id`/`span_id` so a log ties to its request. Best for "what exactly happened / the error message / the payload."
- **Metrics** — numeric measurements aggregated over time. Cheap, low-cardinality, ideal for alerting and dashboards. Best for "how much / how fast / how many."
- **Traces** — the causal record of one request across services. Best for "where is it slow / which service failed / what was the call path."

Rule of thumb: **metrics** tell you *something* is wrong, **traces** tell you *where*, **logs** tell you *what exactly*.

### 6.2 Traces and spans

- A **trace** is a tree (DAG) of **spans**. Each span = one operation with a start time, end time (→ duration), a name, a **SpanKind** (SERVER, CLIENT, INTERNAL, PRODUCER, CONSUMER), a status (UNSET/OK/ERROR), attributes, and **events** (timestamped points within the span).
- Every span has a **trace ID** (shared across the whole trace) and its own **span ID**; a child span records its **parent span ID**. That parent/child chain reconstructs the tree.
- **Span links** relate spans in *different* traces (e.g., a batch job processing many source requests).

### 6.3 Context propagation

**Context** carries the active trace ID + span ID (and flags) across boundaries so a downstream span joins the same trace. Over HTTP this is the **W3C Trace Context** header:

```
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
             │  └── trace-id (16 bytes) ──────┘ └─ parent span-id ─┘ └ flags (sampled)
             version
```

- `tracestate` carries vendor-specific key/values alongside it.
- **Baggage** is a separate propagator: arbitrary user-defined key/values (e.g., `tenant.id`) travelling with the request context — *not* the same as span attributes, and it crosses process boundaries.
- Propagation is usually automatic (auto-instrumentation injects/extracts headers); see [[opentelemetry]].

### 6.4 Metric instruments

| Instrument | Shape | Example |
| ---------- | ----- | ------- |
| **Counter** | monotonic, only increases | `http.server.request.count` |
| **UpDownCounter** | can go up/down | queue depth |
| **Gauge** | current value, sampled | memory in use, temperature |
| **Histogram** | distribution into buckets | request duration (enables p50/p99) |

Metrics are **aggregatable** (sum/quantile over time and across instances) — that is what makes them cheap versus storing every event. Attributes (a.k.a. labels/dimensions) split a metric by, e.g., `http.response.status_code`.

### 6.5 Semantic conventions

**Semantic conventions** are OTel's standardized names and meanings for attributes and metrics — e.g. `http.request.method`, `http.response.status_code`, `server.address`, `url.path`, `db.system.name`, `service.name`. Instrument to semconv and *any* backend understands your data, and telemetry from different services is directly comparable.

This is the **same idea as log normalization** in [[log-analytics]]: shared field meaning → portability + correlation. Semantic conventions are versioned and organized by area (HTTP, database, messaging, RPC, cloud, gen-ai) with a **stability** marker (stable / development).

### 6.6 Resource and scope

- A **Resource** is the immutable set of attributes describing the entity producing telemetry: `service.name`, `service.version`, `deployment.environment.name`, `host.name`, `k8s.pod.name`. It is attached to *all three* signals and is the primary join key for correlation.
- **Instrumentation scope** identifies the library/module that emitted a signal (name + version), so you can tell framework spans from your own.

### 6.7 Correlation — the payoff

```mermaid
sequenceDiagram
    participant D as Dashboard (metrics)
    participant Tr as Traces
    participant Lg as Logs
    D->>D: p99 latency alert fires
    D->>Tr: follow exemplar → trace_id
    Tr->>Tr: find slowest span (service B, DB call)
    Tr->>Lg: query logs by trace_id
    Lg-->>Tr: exact error / slow query text
```

Correlation works only because all three share `trace_id` and Resource attributes. Design for it from the start.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Signal | A category of telemetry: log, metric, or trace |
| Span | One timed operation; node in a trace |
| Trace | Tree of spans for one request |
| SpanKind | SERVER/CLIENT/INTERNAL/PRODUCER/CONSUMER |
| Trace ID / Span ID | 16-byte / 8-byte identifiers linking spans |
| Context propagation | Passing active context across process boundaries |
| `traceparent` | W3C Trace Context header carrying trace/span IDs + flags |
| Baggage | Propagated user-defined key/values (not span attributes) |
| Attribute | Key/value on a span/metric/log (a.k.a. label/dimension) |
| Instrument | Metric API: counter, gauge, histogram, up-down-counter |
| Exemplar | A sample trace ID attached to a metric data point |
| Semantic convention | Standardized attribute/metric name + meaning |
| Resource | Attributes describing the producer (service.name, env) |
| Cardinality | Number of distinct attribute-value combinations |

## 8. Dependencies

```mermaid
flowchart LR
    HTTP[[http-and-rest]] --> TS[telemetry-signals]
    DS[[distributed-systems]] --> TS
    LA[[log-analytics]] -->|normalization idea| TS
    TS --> OT[[opentelemetry]]
    TS --> OP[[observability-platforms]]
    TS --> DP[[data-pipelines]]
```

- **Builds on:** [[http-and-rest]] (headers carry `traceparent`), [[distributed-systems]] (why cross-service context matters), [[log-analytics]] (normalization is the same concept as semconv).
- **Depended on by:** [[opentelemetry]] (emits these signals over OTLP), [[observability-platforms]] (consumes them), [[data-pipelines]] (routes them).

## 9. Design principles

- **Instrument to semantic conventions**, not bespoke names — portability + correlation for free.
- **Propagate context everywhere** — one broken hop fragments the trace.
- **Attach a rich Resource** (`service.name`, `env`, version) to every signal — it is the join key.
- **Prefer structured logs** with `trace_id`, over free text.
- **Choose the cheapest signal that answers the question** — a metric before a trace before a log.
- **Keep metric cardinality bounded** — attributes must be low-cardinality by design.

## 10. Real-world examples

- **W3C `traceparent`** flowing through an API gateway → service mesh → three services, reconstructing a single trace in Jaeger/Tempo.
- **RED metrics** (`http.server.*` counters + a duration histogram) driving a p99 latency alert, whose exemplar links to the slow trace.
- **`service.name` + `deployment.environment.name`** used identically across metrics, traces, and logs so a Grafana drilldown pivots between all three ([[observability-platforms]]).

## 11. Best practices

- Set a stable, unique `service.name` per service and never overload it.
- Add manual spans for business-critical operations; let auto-instrumentation handle HTTP/DB.
- Put high-cardinality identifiers (user ID, request ID) on **spans/logs**, never on **metric labels**.
- Log in structured form and include `trace_id`/`span_id` so logs join traces.
- Record span status = ERROR and capture the exception as a span event.
- Pin the semconv version you instrument against; migrate deliberately.

## 12. Security considerations

- Signals can **leak secrets/PII** — auth headers in span attributes, tokens in log bodies, emails in baggage. Follow semconv guidance (sensitive headers are opt-in) and redact in the Collector ([[opentelemetry]]).
- **Baggage crosses trust boundaries** — never put secrets in it; treat inbound baggage as untrusted input.
- **Trace data reveals topology** (service graph, dependencies) — protect access.
- When signals feed the [[log-analytics|SIEM]], the same redaction/normalization discipline applies — an OTel log becomes a security event.

## 13. Performance considerations

- **Metric cardinality** is the classic blowup: an unbounded label (user ID, full URL, container ID) multiplies time series and OOMs the TSDB. Bound label values by design.
- **Traces are the expensive signal** — one per request is a lot of data; control volume with sampling (see [[opentelemetry]]) rather than by not tracing.
- **Log volume** dominates cost at scale; structure and level appropriately, sample noisy debug logs.
- Histograms cost more than counters (per-bucket series) — pick bucket boundaries deliberately.

## 14. Common mistakes

- Putting request IDs / user IDs in **metric labels** → cardinality explosion.
- Free-text logs with no `trace_id` → cannot correlate; the pillars stay siloed.
- Dropping context propagation across a queue or thread pool → traces break at the boundary.
- Inventing attribute names instead of using semconv → data isn't portable or comparable.
- Confusing **baggage** (propagated across services) with **span attributes** (local to a span).
- Treating logs, metrics, and traces as three unrelated systems instead of correlated views.

## 15. Practical implementations

**Manual instrumentation (Python) — a custom span + counter, semconv-style attributes:**

```python
from opentelemetry import trace, metrics

tracer = trace.get_tracer("incidents")
meter = metrics.get_meter("incidents")
created = meter.create_counter("incidents.created")   # counter instrument

def create_incident(inc):
    with tracer.start_as_current_span("create_incident") as span:
        span.set_attribute("incident.severity", inc["severity"])  # low-cardinality
        # ... business logic ...
        created.add(1, {"severity": inc["severity"]})             # low-cardinality label
```

**A structured log line carrying trace context (concept):**

```json
{ "ts": "2026-07-15T10:02:11Z", "level": "ERROR", "service.name": "incidents-api",
  "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736", "span_id": "00f067aa0ba902b7",
  "msg": "db timeout", "db.system.name": "postgresql" }
```

**Reading a `traceparent` (concept):** the downstream service extracts the header, adopts the trace ID, and starts a child span with the inbound span ID as its parent — that is how two services land in one trace. Injection/extraction is automatic under auto-instrumentation ([[opentelemetry]]).

## 16. Hands-on exercises

Source drills: `planning/ai-native-security-platform-engineer/exercises/m3-siem-observability.md` (E8–E11).

Micro-drills:

1. Decode the `traceparent` above: identify version, trace ID, parent span ID, and the sampled flag.
2. For "checkout is slow for 1% of users," write which signal you'd reach for first, second, third — and why.
3. List three attributes you must **not** put on a metric, and where they belong instead.
4. Add one manual span + one counter to a business operation and confirm the span carries `service.name`.

## 17. Revision notes

- Three signals: **metrics** (how much/fast), **traces** (where/why), **logs** (what exactly).
- Trace = tree of **spans**; each span has trace ID + span ID + parent span ID; SpanKind + status + events.
- Context propagation = W3C **`traceparent`**; **baggage** ≠ span attributes.
- Metric instruments: counter / up-down-counter / gauge / histogram; metrics are aggregatable → cheap.
- **Semantic conventions** = shared field meaning = same idea as log normalization → portability + correlation.
- **Resource** (`service.name`, env) is attached to all signals and is the join key.
- Correlation path: metric exemplar → trace → logs by `trace_id`.
- Watch **cardinality** on metric labels; traces are the pricey signal (sample them).

## 18. Interview questions

1. The three signals — when do you reach for each, and why is that the cheapest-first order?
2. What is a span, and how do trace ID / span ID / parent span ID reconstruct a trace?
3. Walk through W3C Trace Context propagation across an HTTP call. What breaks a trace?
4. Baggage vs span attributes — difference and a safe use of each.
5. Why do semantic conventions matter? Tie them to log normalization in a SIEM.
6. Which attributes cause metric cardinality blowups, and where should those values live instead?
7. Given a p99 latency alert, describe the exact correlation path to the offending log line.
8. What is a Resource, and why is it the primary join key across signals?

## 19. References (official)

- OpenTelemetry — signals overview — <https://opentelemetry.io/docs/concepts/signals/>
- OpenTelemetry specification — <https://opentelemetry.io/docs/specs/otel/>
- Traces data model — <https://opentelemetry.io/docs/specs/otel/trace/api/>
- Metrics data model — <https://opentelemetry.io/docs/specs/otel/metrics/data-model/>
- Logs data model — <https://opentelemetry.io/docs/specs/otel/logs/data-model/>
- Semantic conventions — <https://opentelemetry.io/docs/specs/semconv/>
- W3C Trace Context — <https://www.w3.org/TR/trace-context/>
- W3C Baggage — <https://www.w3.org/TR/baggage/>

## 20. Completion criteria

- [ ] Name each signal and the question it answers; justify a cheapest-first triage order.
- [ ] Decode a `traceparent` and explain parent/child span linkage.
- [ ] Distinguish the four metric instrument types and give an example of each.
- [ ] Explain semantic conventions and connect them to SIEM log normalization.
- [ ] Explain a metric→trace→log correlation using shared IDs + Resource.
- [ ] Identify a cardinality footgun and the correct placement for the offending value.
