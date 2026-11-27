# Feature 013 — Data Pipelines: Transformations, Normalization, Parsing, Compression, Chunking, Streaming Architectures (Week 14)

> **Milestone:** M4 Data Platforms · **Week:** 14 · **Source:** `docs/learning_plan.md` L481–L498; depth from `docs/init.md` L385–L389,L746–L780.
> **Week level (source):** **Intermediate** (`learning_plan.md` L487–L489).

---

## Title & Objectives

**Title:** Building the processing layer — turning raw event streams into normalized, compressed, chunked, query-ready data.

**Objectives:**

- Design streaming data pipelines: transform, normalize, parse, compress, chunk.
- Choose streaming vs batch architectures (and hybrids) for security data.
- Consolidate M3 normalization + M4 Kafka into a coherent processing layer.

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Compose a pipeline of stages: parse → transform → normalize → enrich → sink |
| C2 | Explain idempotent, replayable stream processing |
| C3 | Explain compression choices + tradeoffs (throughput vs CPU) |
| C4 | Explain chunking/windowing (size/time/count) + why |
| C5 | Contrast streaming architectures (Kappa vs Lambda) |
| C6 | Handle bad data (DLQ, schema validation, backpressure) |

## Dependencies

- **Prereq:** feature-012 (Kafka), feature-009 (parsing/normalization), feature-010 (OTel Collector as a pipeline).
- **Feeds:** feature-014 (SIEM integrations use these pipelines), M6 unified platform, M4 project.

```mermaid
flowchart LR
    F012[Kafka] --> F013[Data Pipelines]
    F009[Log Analytics] --> F013
    F010[OTel] --> F013
    F013 --> F014[SIEM Integrations]
```

## Concepts covered (from `learning_plan.md` L493–L498)

Transformations · Normalization · Parsing · Compression · Chunking · Streaming architectures. (Plus `init.md` L749–L780: pipelines/transformations/parsers/chunking/indexing/streaming/compression/batch; tools Kafka/Flink/Spark/Cribl/Vector/Fluent Bit.)

---

## 1. Introduction

A **data pipeline** is a composed sequence of processing stages that moves data from sources to sinks while transforming it: **parse** raw bytes → **transform**/enrich → **normalize** to a schema → **compress**/**chunk** for transport + storage. In this role the pipeline is streaming-first (Kafka + stream processor) and is the engine that makes SIEM + observability data usable (`init.md` L1028).

## 2. Why this topic exists

M3 taught *what* normalization/observability need; M4 W13 taught the *transport* (Kafka). This week builds the *processing layer* that connects them — the reusable pipeline abstraction. Pipelines/transformations/chunking/compression are explicitly listed (`init.md` L749–L763).

## 3. Historical background

- **ETL (batch, data warehousing)** → **ELT** (transform in the warehouse).
- **Stream processing (Storm→Flink→Kafka Streams)** — process in motion.
- **Observability pipelines (Cribl, Vector)** — reshape/reduce telemetry before storage.
- **Lambda (batch+speed layers) → Kappa (stream-only)** architectures.

## 4. Industry adoption

Tools (`init.md` L770–L780): Kafka, Flink, Spark, Cribl, Vector, Fluent Bit. Pattern: stream processor consumes Kafka, applies stages, writes to sinks (SIEM/observability/lake). OSS-first: Vector or Kafka Streams/Flink; Spark for batch.

## 5. Core concepts

### 5.1 Pipeline stages

```mermaid
flowchart LR
    RAW[raw bytes] --> PARSE[parse: grok/json/kv]
    PARSE --> XFORM[transform: rename/derive/filter/redact]
    XFORM --> NORM[normalize: canonical schema]
    NORM --> ENRICH[enrich: geo/asset/identity/TI]
    ENRICH --> SINK[sink: SIEM/Loki/lake]
    PARSE -.fail.-> DLQ[(DLQ)]
```

### 5.2 Transformations

Rename/derive fields, filter/drop noise, mask/redact secrets, join lookups (enrichment). Should be declarative + versioned (VRL, SQL, Flink operators).

### 5.3 Normalization (recap + deepen)

Map to the canonical schema (OCSF/ECS) once, early (feature-008/009). This is where the M1/M2/M3 standardization thread converges: same discipline, applied in a reusable streaming stage.

### 5.4 Parsing

Structured (JSON), semi-structured (kv, CSV), unstructured (grok/regex). Robust parsing tolerates malformed input → DLQ, never silent drop.

### 5.5 Compression

Trade CPU for bandwidth/storage. Codecs: **gzip** (ratio), **snappy/lz4** (speed), **zstd** (balanced, tunable). Compress at producer (Kafka) + at rest; batch first (compression loves batches).

### 5.6 Chunking / windowing

- **Chunking:** split large payloads/files into bounded records (avoid oversized messages — feature-012); reassemble downstream. Also relevant for RAG chunking later (M5).
- **Windowing:** group streaming events by time (tumbling/sliding/session) or count for aggregations.

### 5.7 Streaming architectures

- **Kappa:** everything is a stream; reprocess by replaying (simpler; fits Kafka).
- **Lambda:** batch layer (accurate/historical) + speed layer (low latency) merged (complex; legacy).
- **Micro-batch** (Spark Structured Streaming): stream as tiny batches.

### 5.8 Reliability

Idempotent stages (keyed dedupe), replayable (Kafka offsets), backpressure (bounded buffers), schema validation at boundaries, DLQ + metrics for failures.

## 6. Architecture — streaming normalization pipeline

```mermaid
flowchart TD
    KRAW[(Kafka logs.raw)] --> SP[Stream processor: Vector/Flink/Kafka Streams]
    SP --> KNORM[(Kafka logs.normalized zstd)]
    SP -->|invalid| DLQ[(Kafka logs.dlq)]
    KNORM --> SINK1[SIEM index]
    KNORM --> SINK2[Object store / lake]
    SP --> M[metrics: throughput, parse-fail rate, lag]
```

## 7. Components

Sources (Kafka/collectors) · parsers · transform operators · normalizer · enrichment lookups · compressor · chunker/windower · sinks · DLQ · schema registry · metrics.

## 8. Workflows

- **Add a source:** parser + normalization mapping + validation + route to sink.
- **Reduce cost:** filter/drop at the earliest stage; compress; sample low-value events.
- **Reprocess:** replay Kafka through an updated pipeline version (feature-012).

## 9. Design principles

- **Parse/normalize once, early**; keep stages pure + composable.
- **Schema-first + validate at boundaries**; version transforms.
- **Idempotent + replayable**; never silently drop (DLQ).
- **Push work left** (reduce/compress before expensive sinks).

## 10. Best practices

- Declarative transforms (VRL/SQL) over ad-hoc code where possible.
- Batch + compress (zstd) for throughput; right-size chunks.
- Bounded windows/state; watermark late data.
- Emit pipeline metrics (throughput, lag, parse-fail, DLQ rate) — feeds observability (feature-011).
- Redact secrets/PII in-pipeline (feature-003/010).

## 11. Security considerations

- Pipelines see raw sensitive data → redact/mask early; encrypt in transit + at rest.
- DLQ holds raw failures → protect it.
- Enrichment lookups (identity/asset) are sensitive → least privilege.
- Validate/authenticate sources to prevent log injection/poisoning (feature-008).

## 12. Performance considerations

- Compression codec choice = throughput vs CPU (snappy/lz4 fast, zstd balanced, gzip dense).
- Chunk size + batch size drive throughput + latency.
- Parallelism = partitions (feature-012); avoid stateful bottlenecks.
- Window/state size drives memory; bound + spill.

## 13. Real-world examples

- **Cribl/Vector** reducing + reshaping telemetry before Splunk/Elastic.
- **Flink** windowed aggregations for real-time detections.
- **Spark** batch backfill/reprocessing of historical logs.

## 14. Practical implementations

**Vector streaming pipeline (Kafka → normalize → Kafka, compressed) — conceptual:**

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
compression = "zstd"                                    # compress at rest/in transit

[sinks.dlq]
type = "kafka"
inputs = ["route.bad"]
bootstrap_servers = "kafka:9092"
topic = "logs.dlq"
```

**Windowed aggregation (pseudo Kafka Streams / Flink SQL):**

```sql
SELECT user_name, COUNT(*) AS fails, TUMBLE_END(ts, INTERVAL '1' MINUTE) AS win
FROM logs_normalized
WHERE event_action = 'login_failed'
GROUP BY user_name, TUMBLE(ts, INTERVAL '1' MINUTE)
HAVING COUNT(*) >= 5;      -- feeds a detection (feature-008)
```

## 15. Interview questions

1. Name the stages of a normalization pipeline and what each does.
2. Streaming vs batch vs micro-batch — when each? Kappa vs Lambda?
3. Compression codec tradeoffs — how do you choose?
4. What is chunking/windowing and why do you need it?
5. How do you make a pipeline idempotent + replayable?
6. How do you handle malformed records without data loss?
7. Where do redaction + schema validation belong, and why?

## 16. Quiz questions (answers in `quizzes/m4-data-platforms-answers.md`)

- **(F · MCQ)** Which codec favors speed over ratio? (a)gzip (b)snappy/lz4 (c)bzip2 (d)none
- **(I · MCQ)** Kappa architecture means… (a)batch only (b)stream-only + replay (c)no reprocessing (d)request/response
- **(I · Conceptual)** Why normalize once early rather than per-consumer?
- **(A · Scenario)** Design a streaming pipeline (Kafka→normalize→sinks) with DLQ, redaction, compression, and a 1-min window aggregation.
- **(I · Debugging)** Throughput drops + CPU spikes after enabling gzip on every record. Fix.

## 17. Exercises (see `exercises/m4-data-platforms.md` E5–E8)

1. Build a Vector/Kafka Streams pipeline: `logs.raw` → normalize → `logs.normalized` (zstd) + DLQ.
2. Add redaction + schema validation at the boundary; prove bad records go to DLQ.
3. Add a 1-minute tumbling window counting failed logins per user.
4. Benchmark two compression codecs; record throughput/CPU tradeoff.

## 18. Milestone exercises (M4 project)

- Implement the core streaming normalization pipeline for the project.

## 19. References (official)

- **Kafka Streams** — <https://kafka.apache.org/documentation/streams/>
- **Apache Flink** — <https://nightlies.apache.org/flink/flink-docs-stable/>
- **Spark Structured Streaming** — <https://spark.apache.org/docs/latest/structured-streaming-programming-guide.html>
- **Vector (VRL, transforms)** — <https://vector.dev/docs/reference/vrl/>
- **Zstandard** — <https://facebook.github.io/zstd/>

## 20. Revision notes (also `revisions/m4.md`)

- Pipeline stages: parse → transform → normalize → enrich → sink; DLQ for failures.
- Normalize once, early (canonical schema) — the M1–M4 standardization thread.
- Compression: gzip (ratio), snappy/lz4 (speed), zstd (balanced); batch first.
- Chunking (bound payload size) + windowing (tumbling/sliding/session) for aggregations.
- Kappa (stream + replay) vs Lambda (batch+speed) vs micro-batch.
- Idempotent + replayable + backpressure + schema validation = reliable pipelines.

---

## Recommended target level

**Intermediate** (`learning_plan.md` L489). Design + operate streaming pipelines competently; don't need Flink internals or distributed-state expert depth.

## Completion criteria (Week 14)

- [ ] C1–C6 met.
- [ ] Exercises E5–E8 pass.
- [ ] Week-14 quiz ≥ 80%.
- [ ] Core streaming normalization pipeline working in the M4 project.
