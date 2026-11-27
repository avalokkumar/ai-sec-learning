# Data Pipelines — the processing layer

> **Domain:** data
> **Target level:** Intermediate (feature-013 / `learning_plan.md` L489)
> **Source specs:** feature-013 (Week 14) — planning/ai-native-security-platform-engineer/features/feature-013-data-pipelines.md
> **Prerequisites:** [[kafka]], [[log-analytics]], [[opentelemetry]]
> **Feeds into:** [[streaming-and-normalization]], [[siem-integrations]]

---

## 1. Introduction

A **data pipeline** is a composed sequence of processing stages that moves data from sources to sinks while transforming it: **parse** raw bytes → **transform**/enrich → **normalize** to a schema → **compress** and **chunk** for transport and storage. In this role the pipeline is streaming-first (Kafka + a stream processor) and is the engine that makes SIEM and observability data usable. It is the reusable abstraction that connects M3 (what to normalize) with M4 (how to transport it — [[kafka]]).

## 2. Learning objectives

- Compose a pipeline of stages: parse → transform → normalize → enrich → sink.
- Explain idempotent, replayable stream processing.
- Choose a compression codec and justify the throughput-vs-CPU tradeoff.
- Explain chunking (bound payload size) and windowing (time/count grouping).
- Contrast batch, micro-batch, and streaming processing.
- Handle bad data with a DLQ, schema validation, and backpressure.

## 3. Why this topic exists

M3 taught *what* normalization and observability need; M4 W13 taught the *transport* (Kafka). This layer is the *processing* that connects them — a reusable, versioned, testable stage abstraction instead of one-off scripts per source. Without it, every consumer re-parses and re-normalizes the same data inconsistently.

## 4. Industry adoption

Named tools: Apache Kafka, Flink, Spark, Cribl, Vector, Fluent Bit. The dominant pattern is a stream processor that consumes Kafka, applies stages, and writes to sinks (SIEM, observability, data lake). Historically: ETL (batch) → ELT (transform in the warehouse) → stream processing (Storm → Flink → Kafka Streams) → observability pipelines (Cribl, Vector) that reshape and reduce telemetry before storage. **OSS-first:** Vector or Kafka Streams/Flink for streaming; Spark for batch.

## 5. Architecture overview

```mermaid
flowchart LR
    RAW[raw bytes] --> PARSE[parse: grok / json / kv]
    PARSE --> XFORM[transform: rename / derive / filter / redact]
    XFORM --> NORM[normalize: canonical schema]
    NORM --> ENRICH[enrich: geo / asset / identity / TI]
    ENRICH --> SINK[sink: SIEM / Loki / lake]
    PARSE -.fail.-> DLQ[(DLQ)]
```

Stages are pure and composable: each takes records in, emits records out. Parse failures branch to a dead-letter queue rather than dropping. Normalization happens once, early, so every downstream sink sees the same canonical shape (see [[streaming-and-normalization]]).

## 6. Core concepts

### 6.1 Pipeline stages

parse → transform → normalize → enrich → sink, with a DLQ branch off any fallible stage. Keep stages pure (no hidden state) and composable so they can be reordered, tested, and reused across sources.

### 6.2 Transformations

Rename/derive fields, filter or drop noise, mask/redact secrets, and join lookups (enrichment). Prefer declarative and versioned definitions (Vector VRL, SQL, Flink operators) over ad-hoc code so changes are reviewable and reproducible.

### 6.3 Normalization (recap)

Map to the canonical schema (OCSF / ECS) once, early. This is where the M1–M4 standardization thread converges — the same discipline as [[api-standardization]], applied as a reusable streaming stage. Deepened in [[streaming-and-normalization]].

### 6.4 Parsing

Structured (JSON), semi-structured (key-value, CSV), unstructured (grok/regex). Robust parsing tolerates malformed input by routing it to a DLQ — never a silent drop, which corrupts detection coverage.

### 6.5 Compression

Trade CPU for bandwidth and storage. Codecs: **gzip** (best ratio), **snappy / lz4** (fastest), **zstd** (balanced, tunable level). Compress at the producer (Kafka) and at rest; batch records first because compression works far better on batches than single records.

### 6.6 Chunking and windowing

- **Chunking:** split oversized payloads/files into bounded records (avoid oversized Kafka messages — see [[kafka]]) and reassemble downstream. Also relevant to RAG chunking later (M5).
- **Windowing:** group streaming events by time (**tumbling** / **sliding** / **session**) or by count for aggregations.

### 6.7 Reliability

Idempotent stages (keyed dedupe), replayable via Kafka offsets, backpressure with bounded buffers, schema validation at boundaries, and DLQ + metrics for every failure class.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Stage | One processing step (parse, transform, …). |
| VRL | Vector Remap Language — declarative transform DSL. |
| DLQ | Dead-letter queue for unprocessable records. |
| Tumbling window | Fixed, non-overlapping time buckets. |
| Sliding window | Overlapping windows advancing by a step. |
| Session window | Window defined by a gap of inactivity. |
| Watermark | Marker for how far event-time has progressed (handles late data). |
| Backpressure | Slowing intake when downstream can't keep up. |
| Codec | Compression algorithm (gzip / snappy / lz4 / zstd). |
| Idempotent | Reprocessing a record has no additional effect. |

## 8. Dependencies

Builds on [[kafka]] (transport + partitions = parallelism), [[log-analytics]] (parsing/normalization concepts), and [[opentelemetry]] (the OTel Collector is itself a pipeline). Feeds [[streaming-and-normalization]] and [[siem-integrations]].

```mermaid
flowchart LR
    K[[kafka]] --> DP[Data Pipelines]
    LA[[log-analytics]] --> DP
    OT[[opentelemetry]] --> DP
    DP --> SN[[streaming-and-normalization]]
    DP --> SI[[siem-integrations]]
```

## 9. Design principles

- **Parse and normalize once, early;** keep stages pure and composable.
- **Schema-first;** validate at boundaries and version every transform.
- **Idempotent and replayable;** never silently drop — DLQ everything that fails.
- **Push work left:** reduce, filter, and compress before expensive sinks.

## 10. Real-world examples

- Cribl / Vector reducing and reshaping telemetry before Splunk or Elastic.
- Flink windowed aggregations powering real-time detections.
- Spark batch backfill / reprocessing of historical logs.

## 11. Best practices

- Declarative transforms (VRL / SQL) over ad-hoc code where possible.
- Batch + compress (zstd) for throughput; right-size chunks.
- Bounded windows and state; watermark late data.
- Emit pipeline metrics (throughput, lag, parse-fail rate, DLQ rate) — feeds [[opentelemetry]].
- Redact secrets/PII in-pipeline, at the earliest stage that has the field.

## 12. Security considerations

- Pipelines see raw sensitive data → redact/mask early; encrypt in transit and at rest.
- The DLQ holds raw failures → protect it with the same controls as the primary stream.
- Enrichment lookups (identity, asset inventory) are sensitive → least privilege.
- Validate and authenticate sources to prevent log injection/poisoning.

## 13. Performance considerations

- Codec choice = throughput vs CPU (snappy/lz4 fast, zstd balanced, gzip dense).
- Chunk size and batch size drive throughput and latency together.
- Parallelism is capped by Kafka partition count; avoid stateful bottlenecks.
- Window/state size drives memory — bound it and spill to disk when needed.

## 14. Common mistakes

- Normalizing per-consumer instead of once early → inconsistent, duplicated work.
- gzip on every single record → CPU spikes, throughput collapse (batch first, or use zstd/snappy).
- Silent drop of malformed records → invisible detection gaps.
- Unbounded window state → memory blowup.
- Stateful, non-idempotent stages that break on replay.

## 15. Practical implementations

Vector streaming pipeline (Kafka → normalize → Kafka, compressed) — conceptual:

```toml
[sources.kafka_raw]
type = "kafka"
bootstrap_servers = "kafka:9092"
group_id = "normalizer"
topics = ["logs.raw"]

[transforms.pipeline]
type = "remap"
inputs = ["kafka_raw"]
source = '''
  parsed, err = parse_json(.message)
  if err != null { .__dlq = true } else {
    .event = { "category": parsed.category, "action": parsed.action,
               "outcome": downcase(parsed.status) }   # normalize
    del(.authorization)                                 # redact
  }
'''

[transforms.route]
type = "route"
inputs = ["pipeline"]
route.bad = '.__dlq == true'

[sinks.normalized]
type = "kafka"
inputs = ["route._unmatched"]
bootstrap_servers = "kafka:9092"
topic = "logs.normalized"
compression = "zstd"                                    # compress at rest / in transit

[sinks.dlq]
type = "kafka"
inputs = ["route.bad"]
bootstrap_servers = "kafka:9092"
topic = "logs.dlq"
```

Windowed aggregation (Flink SQL / Kafka Streams pseudo):

```sql
SELECT user_name, COUNT(*) AS fails, TUMBLE_END(ts, INTERVAL '1' MINUTE) AS win
FROM logs_normalized
WHERE event_action = 'login_failed'
GROUP BY user_name, TUMBLE(ts, INTERVAL '1' MINUTE)
HAVING COUNT(*) >= 5;      -- feeds a detection
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m4-data-platforms.md` (E5–E8).

- **Drill 1:** Build a Vector/Kafka Streams pipeline: `logs.raw` → normalize → `logs.normalized` (zstd) + DLQ.
- **Drill 2:** Add redaction + schema validation at the boundary; prove bad records go to the DLQ.
- **Drill 3:** Add a 1-minute tumbling window counting failed logins per user.
- **Drill 4:** Benchmark two codecs (e.g. gzip vs zstd); record the throughput/CPU tradeoff.

## 17. Revision notes

- Stages: parse → transform → normalize → enrich → sink; DLQ for failures.
- Normalize once, early (canonical schema) — the M1–M4 standardization thread.
- Compression: gzip (ratio), snappy/lz4 (speed), zstd (balanced); batch first.
- Chunking bounds payload size; windowing (tumbling/sliding/session) enables aggregation.
- Idempotent + replayable + backpressure + schema validation = reliable pipelines.

## 18. Interview questions

1. Name the stages of a normalization pipeline and what each does.
2. Streaming vs batch vs micro-batch — when each?
3. Compression codec tradeoffs — how do you choose?
4. What is chunking vs windowing, and why do you need each?
5. How do you make a pipeline idempotent and replayable?
6. How do you handle malformed records without data loss?
7. Where do redaction and schema validation belong, and why?

## 19. References

- Kafka Streams — <https://kafka.apache.org/documentation/streams/>
- Apache Flink — <https://nightlies.apache.org/flink/flink-docs-stable/>
- Spark Structured Streaming — <https://spark.apache.org/docs/latest/structured-streaming-programming-guide.html>
- Vector (VRL, transforms) — <https://vector.dev/docs/reference/vrl/>
- Fluent Bit — <https://docs.fluentbit.io/manual>
- Zstandard — <https://facebook.github.io/zstd/>

## 20. Completion criteria

- [ ] Compose a parse → transform → normalize → enrich → sink pipeline.
- [ ] Explain idempotent, replayable stream processing.
- [ ] Justify a compression codec choice.
- [ ] Explain chunking and windowing.
- [ ] Contrast streaming vs batch vs micro-batch.
- [ ] Handle bad data via DLQ, schema validation, backpressure.
- [ ] Exercises E5–E8 pass; Week-14 quiz ≥ 80%.
