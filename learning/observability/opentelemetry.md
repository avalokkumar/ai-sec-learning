# OpenTelemetry — OTLP, the Collector, Instrumentation, and Semantic Conventions

> **Domain:** observability
> **Target level:** Advanced
> **Source specs:** feature-010 (Week 11) — planning/ai-native-security-platform-engineer/features/feature-010-opentelemetry.md
> **Prerequisites:** [[telemetry-signals]], [[http-and-rest]], [[distributed-systems]], [[log-analytics]]
> **Feeds into:** [[observability-platforms]], [[data-pipelines]], [[log-analytics]]

---

## 1. Introduction

**OpenTelemetry (OTel)** is a CNCF project and toolkit for generating, collecting, and exporting the three telemetry signals ([[telemetry-signals]]) — logs, metrics, and traces — in a **vendor-neutral** way. You instrument a service once (SDK + auto-instrumentation), emit over the **OTLP** wire protocol, route through the **Collector** (receivers → processors → exporters), and export to any backend: Prometheus, Tempo/Jaeger, Loki, or a SIEM. OTel is the collection standard that lets you swap backends without touching application code, and it ends per-vendor agent/format lock-in.

## 2. Learning objectives

- Describe **OTLP** (gRPC and HTTP/protobuf transports) and why one protocol for all signals simplifies pipelines.
- Explain the OTel API/SDK split and configure auto- and manual instrumentation.
- Configure a **Collector** pipeline: receivers → processors → exporters, in agent and gateway roles.
- Apply processors for **batching, redaction, and tail-sampling**.
- Tie **semantic conventions** to portability and to SIEM log normalization ([[log-analytics]]).

## 3. Why this topic exists

Before OTel, every observability vendor shipped its own agent and format, so adopting or switching backends meant re-instrumenting everything — lock-in plus rework. OTel unifies telemetry the way OpenAPI unifies APIs: instrument to one standard, route through one pipeline, export anywhere. It is flagged **"must learn deeply"** in the source, and it sits directly on the SIEM ingest path — the same OTel collection layer that feeds the observability stack ([[observability-platforms]]) also feeds the [[log-analytics|SIEM]].

## 4. Industry adoption

OTel is the de-facto telemetry standard, backed by Datadog, Grafana Labs, Splunk, AWS, Azure, GCP, Honeycomb, and New Relic. **OTLP** is the canonical export protocol every major backend accepts. The **Collector** is widely deployed as a per-node agent and a central gateway, frequently replacing several proprietary vendor agents with one binary. OSS backends downstream: **Prometheus** (metrics), **Tempo**/**Jaeger** (traces), **Loki** (logs), **Grafana** (visualization).

## 5. Architecture overview

OTel splits cleanly into **generation** (SDK/instrumentation in the app), **transport** (OTLP), and **collection/routing** (the Collector). The Collector is the integration point where you batch, redact, sample, and fan out to backends and the SIEM.

```mermaid
flowchart TD
    APP[Instrumented service<br/>SDK + auto-instrumentation] -->|OTLP gRPC/HTTP| AGENT[Collector: agent<br/>per node/pod]
    AGENT -->|OTLP| GW[Collector: gateway<br/>central]
    GW --> TEMPO[Tempo / Jaeger<br/>traces]
    GW --> PROM[Prometheus / Mimir<br/>metrics]
    GW --> LOKI[Loki<br/>logs]
    GW --> KAFKA[(Kafka)]
    KAFKA --> SIEM[[log-analytics]]
    TEMPO --> GRAF[Grafana]
    PROM --> GRAF
    LOKI --> GRAF
```

**Prose:** apps only ever speak OTLP to a nearby agent; the agent forwards to a gateway that owns backend-specific fan-out and buffering. Swapping Jaeger for Tempo, or adding a Kafka→SIEM leg, is a Collector config change — the app is untouched.

## 6. Core concepts

### 6.1 OTLP — the wire protocol

**OTLP (OpenTelemetry Protocol)** is the standard encoding for exporting all three signals. It uses **Protocol Buffers** and runs over two transports:

| Transport | Endpoint (default port) | Notes |
| --------- | ----------------------- | ----- |
| **gRPC** | `4317` | Streaming, efficient; common app→Collector and Collector→Collector |
| **HTTP/protobuf** | `4318` (`/v1/traces`, `/v1/metrics`, `/v1/logs`) | Firewall/proxy-friendly; also supports JSON encoding |

One protocol for logs, metrics, and traces means no per-signal adapters, and it has built-in **backpressure/retry** semantics (partial success responses, `Retry-After` on throttling). This is why the whole pipeline stays simple.

### 6.2 API vs SDK

- **API** — the surface your code calls (`get_tracer`, `start_span`, `create_counter`). Depends only on the API package; a no-op by default so libraries can instrument safely without forcing a backend on their users.
- **SDK** — the implementation you install and configure: providers (`TracerProvider`, `MeterProvider`, `LoggerProvider`), **samplers**, **processors** (batch/simple span processors), **exporters** (OTLP), and the **Resource**.
- **Propagators** — inject/extract context (W3C `traceparent`/`tracestate`, Baggage) across process boundaries; see [[telemetry-signals]].

Configure the SDK once at startup; the rest of the code uses only the API.

### 6.3 Instrumentation: auto vs manual

- **Auto-instrumentation** — agents/instrumentation libraries capture spans and metrics for HTTP servers/clients, DB drivers, and frameworks with **no code change** (e.g., the Java agent via `-javaagent`, Python's `opentelemetry-instrument`, zero-code Node hooks). Start here.
- **Manual instrumentation** — you create custom spans and metrics for business-critical operations the frameworks can't see (e.g., "incident triaged"). Add on top of auto.
- **SDKs per language** — Java, Python, JS/TS, Go, .NET, and more; the API/SDK model is consistent across them.

### 6.4 The Collector

A standalone, vendor-neutral pipeline binary. Three component types plus connectors, wired into named **pipelines** under `service`:

- **Receivers** — ingest data: `otlp`, `prometheus` (scrape), `filelog`, `syslog`, `kafka`, `fluentforward`.
- **Processors** — transform in-flight: `batch` (always), `memory_limiter`, `attributes`/`redaction` (drop or hash sensitive keys), `resource`, `filter`, `tail_sampling`, `transform`.
- **Exporters** — send onward: `otlp`, `otlphttp`, `prometheus`/`prometheusremotewrite`, `loki`, `kafka`, `debug`.
- **Connectors** — join two pipelines (e.g., `spanmetrics` derives RED metrics from spans).

```mermaid
flowchart LR
    R1[receiver: otlp] --> PROC
    R2[receiver: syslog] --> PROC
    R3[receiver: prometheus] --> PROC
    subgraph PROC[processors]
      direction LR
      P1[memory_limiter] --> P2[attributes / redaction] --> P3[tail_sampling] --> P4[batch]
    end
    PROC --> E1[exporter: otlp → Tempo]
    PROC --> E2[exporter: prometheus]
    PROC --> E3[exporter: loki]
    PROC --> E4[exporter: kafka → SIEM]
```

### 6.5 Collector deployment: agent vs gateway

- **Agent** — runs on each host/node (or as a sidecar/DaemonSet), collects local telemetry, does light processing, forwards over OTLP.
- **Gateway** — a central, horizontally scaled tier that owns heavy processing (tail-sampling needs a whole trace in one place), backend fan-out, and buffering (e.g., to Kafka before the SIEM).

The two-tier pattern keeps app-side overhead minimal and centralizes routing policy.

### 6.6 Sampling

- **Head-based** — decide at span start (in the SDK), cheap, but you commit before knowing if the trace is interesting.
- **Tail-based** — decide in the Collector *after* the whole trace is buffered, so you can **keep errors and slow traces** and drop the boring majority. Must run on the gateway (needs all spans of a trace co-located).

Sampling controls trace volume/cost while preserving signal. Metrics and logs are sampled/filtered differently (rate-limit, level).

### 6.7 Semantic conventions

**Semantic conventions (semconv)** are OTel's standardized attribute/metric names and meanings — `http.request.method`, `http.response.status_code`, `server.address`, `url.path`, `db.system.name`, `messaging.system`, and Resource attributes like `service.name`, `deployment.environment.name`. Instrument to semconv and any backend understands your data and telemetry is comparable across services. This is the **same principle as log normalization** in [[log-analytics]]: shared field meaning → portability + correlation. Semconv is versioned and each area carries a **stability** marker (stable / development).

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| OTLP | OpenTelemetry Protocol; protobuf over gRPC (`4317`) or HTTP (`4318`) |
| API | No-op-by-default instrumentation surface your code calls |
| SDK | Configurable implementation: providers, samplers, processors, exporters |
| Provider | Factory for tracers/meters/loggers (`TracerProvider`, etc.) |
| Exporter | SDK/Collector component that sends signals to a destination |
| Receiver | Collector component that ingests signals |
| Processor | Collector component that transforms signals in-flight |
| Connector | Joins two Collector pipelines (e.g., `spanmetrics`) |
| Agent / Gateway | Per-node vs central Collector deployment role |
| Auto-instrumentation | Zero-code capture of framework/HTTP/DB telemetry |
| Head / Tail sampling | Decide at span start vs after full trace buffered |
| Semantic convention | Standardized attribute/metric name + meaning |
| Resource | Attributes describing the producer (`service.name`, env) |
| Propagator | Injects/extracts context across boundaries (W3C, Baggage) |

## 8. Dependencies

```mermaid
flowchart LR
    TS[[telemetry-signals]] --> OT[opentelemetry]
    HTTP[[http-and-rest]] -->|OTLP-HTTP| OT
    DS[[distributed-systems]] --> OT
    LA[[log-analytics]] -->|normalization idea| OT
    OT --> OP[[observability-platforms]]
    OT --> DP[[data-pipelines]]
    OT --> SIEM[[log-analytics]]
```

- **Builds on:** [[telemetry-signals]] (the signals OTel emits), [[http-and-rest]] (OTLP-HTTP transport + `traceparent` headers), [[distributed-systems]] (why context propagation matters), [[log-analytics]] (semconv = normalization).
- **Depended on by:** [[observability-platforms]] (consumes OTel signals), [[data-pipelines]] (Collector routes/buffers), the [[log-analytics|SIEM]] ingest path.

## 9. Design principles

- **Instrument to semantic conventions**, never bespoke names — portability + correlation for free.
- **The Collector is the integration point** — put routing, redaction, and sampling policy there so apps stay backend-agnostic.
- **Propagate context everywhere** — one trace across the whole request path.
- **Auto-instrument first, add manual spans** only for business-critical logic.
- **Sample thoughtfully** — tail-sample to keep errors and outliers, not head-sample blindly.
- **Attach a rich Resource** to every signal — the join key across signals.

## 10. Real-world examples

- **Grafana LGTM stack** (Loki, Grafana, Tempo, Mimir) fed entirely by OTel over OTLP.
- **Jaeger** rendering a distributed trace of a microservice request captured by auto-instrumentation.
- **OTel Collector as the universal agent** replacing multiple proprietary vendor agents on every node.
- **Collector gateway with tail-sampling** keeping 100% of error traces and ~1% of the rest, then fanning logs to Loki + Kafka(→SIEM).

## 11. Best practices

- Use auto-instrumentation to bootstrap; layer manual spans/metrics on business operations.
- **Redact secrets/PII in Collector processors** (drop `Authorization`, hash emails) before export.
- Always include a `batch` processor and a `memory_limiter`; run agent + gateway tiers.
- Correlate signals via `trace_id` and Resource attributes (`service.name`, `deployment.environment.name`).
- Keep metric label cardinality bounded (see [[telemetry-signals]]) to avoid TSDB blowups.
- Secure OTLP endpoints with TLS/mTLS and auth — the Collector is an ingress.
- Pin the semconv version you instrument against and migrate deliberately.

## 12. Security considerations

- **Telemetry leaks secrets/PII** — auth headers, tokens in log bodies, PII in attributes. Use `redaction`/`attributes` processors and follow semconv (sensitive headers are opt-in).
- **OTLP endpoints are ingress** — enforce TLS/mTLS and authentication; unauthenticated Collectors are an injection and DoS surface.
- **Trace data reveals topology** — the service graph and dependencies are sensitive; protect Collector and backend access.
- **SIEM feed discipline** — an OTel log routed to the SIEM becomes a security event; apply the same normalization/redaction rules as [[log-analytics]].
- **Untrusted inbound context/baggage** — treat `traceparent`/baggage from external callers as untrusted; don't trust or propagate secrets in it.

## 13. Performance considerations

- **Batching + tail-sampling** are the primary volume/cost controls; unbatched exports crush backends.
- **Metric cardinality** is the classic footgun — unbounded labels (user IDs, full URLs) multiply series and OOM Prometheus ([[telemetry-signals]]).
- **The gateway can bottleneck** — scale it horizontally; buffer to **Kafka** before the SIEM to absorb spikes.
- **`memory_limiter`** protects the Collector from OOM under load by shedding/refusing data early.
- Tail-sampling requires holding traces in memory until complete — size the gateway for the trace-completion window.

## 14. Common mistakes

- Head-sampling everything, then discovering you dropped the error traces you needed.
- Skipping the `batch` processor → per-span exports overwhelm the backend.
- Putting high-cardinality values on metric labels → cardinality explosion.
- Instrumenting with bespoke attribute names instead of semconv → data isn't portable or comparable.
- Running tail-sampling on agents (spans of a trace are spread across nodes) instead of a gateway.
- Exposing OTLP without TLS/auth, or exporting raw telemetry with secrets un-redacted.
- Configuring an exporter but forgetting to wire it into a `service.pipelines` entry (silently no-ops).

## 15. Practical implementations

**Collector config — receivers → processors → exporters, three pipelines:**

```yaml
receivers:
  otlp:
    protocols:
      grpc: { endpoint: "0.0.0.0:4317" }
      http: { endpoint: "0.0.0.0:4318" }
  syslog:
    tcp: { listen_address: "0.0.0.0:5514" }
    protocol: rfc5424

processors:
  memory_limiter: { check_interval: 1s, limit_percentage: 80 }
  batch: {}
  redaction:                              # drop/scrub sensitive attributes
    allow_all_keys: true
    blocked_values: ["(?i)bearer\\s+[a-z0-9._-]+"]
  attributes/drop-auth:
    actions:
      - { key: http.request.header.authorization, action: delete }
  tail_sampling:                          # keep errors + slow, drop the rest
    policies:
      - { name: errors, type: status_code, status_code: { status_codes: [ERROR] } }
      - { name: slow, type: latency, latency: { threshold_ms: 500 } }

exporters:
  otlp/tempo: { endpoint: "tempo:4317", tls: { insecure: true } }
  prometheus: { endpoint: "0.0.0.0:8889" }
  loki: { endpoint: "http://loki:3100/otlp/v1/logs" }
  kafka: { brokers: ["kafka:9092"], topic: "otel.logs" }   # → SIEM

service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [memory_limiter, tail_sampling, batch]
      exporters: [otlp/tempo]
    metrics:
      receivers: [otlp]
      processors: [memory_limiter, batch]
      exporters: [prometheus]
    logs:
      receivers: [otlp, syslog]
      processors: [memory_limiter, attributes/drop-auth, redaction, batch]
      exporters: [loki, kafka]
```

**Manual instrumentation (Python) — custom span + counter with semconv-style attributes:**

```python
from opentelemetry import trace, metrics

tracer = trace.get_tracer("incidents")
meter = metrics.get_meter("incidents")
created = meter.create_counter("incidents.created")

def create_incident(inc):
    with tracer.start_as_current_span("create_incident") as span:
        span.set_attribute("incident.severity", inc["severity"])  # low-cardinality
        # ... business logic ...
        created.add(1, {"severity": inc["severity"]})
```

**Zero-code auto-instrumentation (shell) — no app changes:**

```bash
# Python: wrap the process; auto-captures HTTP/DB/framework spans + metrics
export OTEL_SERVICE_NAME=incidents-api
export OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4317
opentelemetry-instrument python app.py

# Java: attach the agent, same env vars
java -javaagent:opentelemetry-javaagent.jar -jar incidents-api.jar
```

Outbound HTTP calls automatically inject `traceparent`, so the downstream service's span joins the same trace (see [[telemetry-signals]]).

## 16. Hands-on exercises

Source drills: `planning/ai-native-security-platform-engineer/exercises/m3-siem-observability.md` (E8–E11).

Micro-drills:

1. Auto-instrument the M1 API and export traces via OTLP to Jaeger/Tempo (docker); confirm spans appear.
2. Add one manual span + one custom counter to a business operation.
3. Run a Collector with an OTLP receiver → Tempo + Prometheus + Loki exporters across three pipelines.
4. Add a `redaction` processor + `tail_sampling`; verify a secret header is dropped and error traces are kept.
5. Point the app's `OTEL_EXPORTER_OTLP_ENDPOINT` at an agent, and the agent at a gateway; confirm the two-tier path works.

## 17. Revision notes

- **OTLP** = one protobuf protocol for all signals; gRPC `4317` or HTTP `4318`.
- **API** (no-op default) vs **SDK** (providers/samplers/processors/exporters + Resource); propagators carry context.
- **Auto-instrumentation** first (zero code), manual spans for business logic.
- **Collector**: receivers → processors (memory_limiter, redaction, tail_sampling, batch) → exporters; **agent** (per node) + **gateway** (central).
- **Tail-sampling** runs on the gateway; keeps errors/slow, drops the rest.
- **Semantic conventions** = shared field meaning = same idea as log normalization → portability + correlation.
- Collector is the integration point: swap backends, redact, sample, fan out to backends + SIEM without touching apps.

## 18. Interview questions

1. What is OTLP, which transports does it use, and why does one protocol for all signals simplify the pipeline?
2. Explain the OTel API/SDK split and why the API is a no-op by default.
3. Auto vs manual instrumentation — when do you need each?
4. Walk through Collector receivers/processors/exporters; give a concrete example of each.
5. Agent vs gateway deployment — what work belongs where, and why must tail-sampling run on the gateway?
6. Head vs tail sampling — tradeoffs and failure modes.
7. Why do semantic conventions matter, and how do they relate to SIEM log normalization?
8. How would you feed OTel logs into a SIEM safely (redaction, buffering, auth)?

## 19. References (official)

- OpenTelemetry docs — <https://opentelemetry.io/docs/>
- OpenTelemetry specification — <https://opentelemetry.io/docs/specs/otel/>
- OTLP specification — <https://opentelemetry.io/docs/specs/otlp/>
- Collector — <https://opentelemetry.io/docs/collector/>
- Collector configuration — <https://opentelemetry.io/docs/collector/configuration/>
- Instrumentation / zero-code — <https://opentelemetry.io/docs/concepts/instrumentation/>
- Sampling — <https://opentelemetry.io/docs/concepts/sampling/>
- Semantic conventions — <https://opentelemetry.io/docs/specs/semconv/>
- W3C Trace Context — <https://www.w3.org/TR/trace-context/>

## 20. Completion criteria

- [ ] Describe OTLP transports/ports and why a single protocol matters.
- [ ] Distinguish API vs SDK and configure both auto- and manual instrumentation.
- [ ] Configure a Collector pipeline with receivers, processors (incl. redaction + tail-sampling), and exporters.
- [ ] Explain agent vs gateway roles and place tail-sampling correctly.
- [ ] Route traces→Tempo, metrics→Prometheus, logs→Loki+Kafka(→SIEM) from one Collector.
- [ ] Explain semantic conventions and connect them to SIEM log normalization.
- [ ] Redact secrets/PII in the Collector and secure the OTLP ingress.
