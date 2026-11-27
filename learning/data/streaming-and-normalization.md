# Streaming & Normalization — architectures and the canonical-schema stage

> **Domain:** data
> **Target level:** Intermediate (feature-013 / `learning_plan.md` L489)
> **Source specs:** feature-013 (Week 14) — planning/ai-native-security-platform-engineer/features/feature-013-data-pipelines.md
> **Prerequisites:** [[kafka]], [[data-pipelines]], [[log-analytics]]
> **Feeds into:** [[siem-integrations]], [[api-standardization]]

---

## 1. Introduction

This note picks up where [[data-pipelines]] stops: it chooses the **streaming architecture** the pipeline runs inside (Kappa vs Lambda vs micro-batch), pins the **delivery guarantee** (at-least-once vs exactly-once vs at-most-once), and defines the **canonical-schema normalization stage** that turns heterogeneous source records into one shape the SIEM can index. Streaming is the default here because security and telemetry data arrives as unbounded, bursty streams; normalization-to-canonical is where the M1–M4 standardization thread finally converges.

## 2. Learning objectives

- Contrast **Kappa**, **Lambda**, and **micro-batch** architectures and pick one for security data.
- Distinguish **at-most-once / at-least-once / exactly-once** and explain what "exactly-once" actually guarantees.
- Design a **canonical-schema** (OCSF/ECS) normalization stage and map source fields into it once, early.
- Explain how **replay** (Kafka offsets) + **idempotent** writes make a stream reprocessable and correct.
- Justify where normalization belongs in the pipeline for consistent SIEM ingest.

## 3. Why this topic exists

Every downstream consumer — SIEM detections, dashboards, the data lake — needs the same field, in the same place, meaning the same thing. If each consumer re-parses and re-normalizes, they drift. Normalize **once**, early, to a canonical schema and everyone reads the same records. Separately, "which architecture / which delivery semantic" is a decision you make once and live with: get it wrong and you either drop events (missed detections) or double-count them (false alerts, inflated metrics).

## 4. Industry adoption

- **Kappa** (stream-only, replay to reprocess) — the modern default; fits Kafka naturally. Coined by Jay Kreps (Confluent).
- **Lambda** (batch layer + speed layer merged) — legacy; still seen where an accurate historical batch view coexists with a low-latency approximate view.
- **Micro-batch** — Spark Structured Streaming; a stream processed as tiny batches.
- **Canonical schemas**: **OCSF** (Open Cybersecurity Schema Framework, backed by AWS/Splunk and others) and **Elastic Common Schema (ECS)** are the two dominant security-event schemas SIEMs normalize to.
- **Tools**: Kafka Streams, Flink, Spark for processing; Vector / Fluent Bit / Cribl for reshape-and-reduce before storage. OSS-first: Vector or Kafka Streams/Flink.

## 5. Architecture overview

Kappa streaming normalization pipeline — one code path, replayable from the raw topic:

```mermaid
flowchart TD
    subgraph Sources
        A[collectors: Fluent Bit / OTel]
    end
    A --> KRAW[(Kafka logs.raw<br/>immutable, retained)]
    KRAW --> SP[Stream processor<br/>Vector / Flink / Kafka Streams]
    SP -->|valid, canonical| KNORM[(Kafka logs.normalized<br/>zstd)]
    SP -->|parse/validate fail| DLQ[(Kafka logs.dlq)]
    KNORM --> SIEM[SIEM index]
    KNORM --> LAKE[Object store / lake]
    SP --> MET[metrics: throughput · lag · parse-fail · dlq-rate]
    KRAW -. replay from offset .-> SP
```

Prose: sources land raw on `logs.raw` (retained, immutable — the source of truth). The stream processor parses, transforms, and **normalizes to the canonical schema**, writing good records to `logs.normalized` (compressed) and failures to a DLQ. Sinks consume the normalized topic. Reprocessing = replay `logs.raw` from an earlier offset through an updated processor — the essence of Kappa.

## 6. Core concepts

### 6.1 Streaming architectures

| Architecture | Shape | Reprocess | Complexity | Use when |
| --- | --- | --- | --- | --- |
| **Kappa** | Single stream path; raw topic retained | Replay Kafka offsets through new code | Low | Default for security streams; Kafka-native |
| **Lambda** | Batch layer (accurate) + speed layer (fast) merged at query | Recompute batch layer | High (two codebases) | Legacy; need exact historical + fast approximate |
| **Micro-batch** | Stream as small batches (e.g. Spark) | Re-run batches | Medium | Existing Spark estate; batch semantics acceptable |

Kappa wins here because Kafka already retains the raw stream; replay replaces the batch layer.

### 6.2 Delivery semantics (at-most / at-least / exactly-once)

| Semantic | Meaning | Failure behaviour | Cost |
| --- | --- | --- | --- |
| **At-most-once** | 0 or 1 delivery | May **drop** on failure | Cheapest; unacceptable for security events |
| **At-least-once** | 1 or more | May **duplicate** on retry | Default; requires idempotent/dedupe downstream |
| **Exactly-once** | Effectively 1 | No loss, no dup | Highest; needs transactions + idempotence |

Key truth: **exactly-once is "effectively once"**, achieved by at-least-once delivery + **idempotent** processing/writes (or Kafka transactions binding consume→process→produce atomically). It holds within the Kafka boundary; a non-transactional external sink degrades it back to at-least-once. For SIEM ingest, **at-least-once + keyed dedupe** is the pragmatic target — never at-most-once (a dropped event is a missed detection).

### 6.3 Idempotence & replay

- **Idempotent stage:** processing the same record twice yields the same result (keyed dedupe on a stable event ID; upsert sinks).
- **Replay:** because `logs.raw` is retained, rewind consumer offsets to reprocess historical data through updated normalization — backfills a new field, fixes a parser bug, onboards a new detection. Only safe if writes are idempotent.

### 6.4 Canonical schema & the normalization stage

Normalization maps every source's fields onto **one** canonical schema (OCSF or ECS) so consumers are source-agnostic.

- **Once, early:** do it in the shared stream stage, not per consumer — the single point that guarantees consistency.
- **Mapping:** source field → canonical field (e.g. `srcip` / `client_addr` / `remote_ip` → `source.ip`); enumerations normalized (e.g. status → `event.outcome` = `success|failure`).
- **Validate at the boundary:** records that don't parse or fail schema validation go to the DLQ — never silently dropped, never half-normalized downstream.
- **Enrich after normalize:** geo/asset/identity/TI lookups attach to canonical fields.

### 6.5 Windowing (recap)

Grouping for streaming aggregations: **tumbling** (fixed, non-overlapping), **sliding** (overlapping), **session** (activity-gap bounded). Watermarks bound how long you wait for late data. See [[data-pipelines]] for chunking vs windowing.

## 7. Important terminologies

| Term | Meaning |
| --- | --- |
| **Kappa** | Stream-only architecture; reprocess by replaying the retained raw stream |
| **Lambda** | Batch + speed layers merged at query time |
| **Canonical schema** | One target schema (OCSF/ECS) all sources normalize to |
| **OCSF** | Open Cybersecurity Schema Framework — vendor-neutral security event schema |
| **ECS** | Elastic Common Schema — Elastic's common field model |
| **At-least-once** | Every event delivered ≥1 time; may duplicate |
| **Exactly-once** | Effectively-once: at-least-once + idempotence/transactions |
| **Idempotent** | Reprocessing a record changes nothing beyond the first time |
| **Replay** | Rewinding Kafka offsets to reprocess history |
| **DLQ** | Dead-letter queue for unparseable/invalid records |
| **Watermark** | Event-time threshold bounding how long to await late data |

## 8. Dependencies

```mermaid
flowchart LR
    KAFKA[[kafka]] -->|transport + offsets/replay| SN[streaming-and-normalization]
    DP[[data-pipelines]] -->|stage abstraction| SN
    LA[[log-analytics]] -->|parsers + raw event shapes| SN
    APISTD[[api-standardization]] -->|schema discipline| SN
    SN -->|canonical events| SIEM[[siem-integrations]]
```

Builds on: [[kafka]] (retention, offsets, transactions), [[data-pipelines]] (stages), [[log-analytics]] (parsing), the M1–M2 standardization thread ([[api-standardization]]). Depended on by: [[siem-integrations]] (consumes canonical events).

## 9. Design principles

- **Normalize once, early** — one shared stage, canonical schema; never per-consumer.
- **Prefer Kappa** — retain raw, replay to reprocess; avoid two codebases (Lambda).
- **At-least-once + idempotent** — the practical route to correct-once for SIEM ingest.
- **Validate at boundaries, DLQ failures** — never silently drop, never half-normalize.
- **Raw topic is the source of truth** — immutable, retained; all derived state is rebuildable from it.

## 10. Real-world examples

- **OCSF normalization** in AWS Security Lake — heterogeneous findings mapped to one schema before query.
- **Kafka Streams / Flink** consuming `logs.raw`, emitting canonical `logs.normalized` with keyed dedupe (effectively-once).
- **Vector VRL** remap stage normalizing to ECS fields, routing failures to a DLQ topic.
- **Spark Structured Streaming** micro-batch backfill replaying historical logs through updated normalization.

## 11. Best practices

- Version the schema and the normalization mappings; test mappings against real samples.
- Use a stable **event key** for dedupe/upsert so replays stay idempotent.
- Compress the normalized topic (**zstd**) — batch first (see [[data-pipelines]]).
- Emit pipeline metrics (throughput, consumer lag, parse-fail rate, DLQ rate) → feeds observability.
- Watermark late data; bound window state and spill.
- Prefer Kafka **transactions** for consume→process→produce when exactly-once inside the cluster matters.

## 12. Security considerations

- The normalization stage sees **raw sensitive data** → redact/mask secrets and PII before the normalized topic; encrypt in transit and at rest.
- The **DLQ holds raw failed records** → protect it as sensitive data.
- Enrichment lookups (identity/asset/TI) are sensitive → least privilege.
- Authenticate/validate sources to prevent **log injection / poisoning** of the canonical stream.
- Replay can re-expose old sensitive data — apply current redaction rules on reprocess.

## 13. Performance considerations

- **Exactly-once/transactions add latency** (commit coordination) — use only where correctness demands it.
- Dedupe state (keyed) costs memory — bound it, key on a bounded window.
- Parallelism = Kafka partitions (see [[kafka]]); avoid stateful bottlenecks that force repartition.
- Replay/backfill competes with live traffic for processor and broker throughput — throttle or isolate.
- Compression codec = throughput vs CPU (snappy/lz4 fast, zstd balanced, gzip dense).

## 14. Common mistakes

- Choosing **at-most-once** for security events → silent event loss → missed detections.
- Assuming exactly-once holds across a **non-transactional external sink** — it degrades to at-least-once.
- Normalizing **per consumer** → schema drift across dashboards and detections.
- Replaying with **non-idempotent** sinks → duplicated records/alerts.
- Silently dropping unparseable records instead of routing to a DLQ.
- Lambda's two codebases drifting apart — batch and speed layers disagree.

## 15. Practical implementations

**Vector: normalize to canonical (ECS-style) + DLQ, exactly-once-ish via keyed dedupe upstream — conceptual:**

```toml
[sources.kafka_raw]
type = "kafka"
bootstrap_servers = "kafka:9092"
group_id = "normalizer"
topics = ["logs.raw"]

[transforms.normalize]
type = "remap"
inputs = ["kafka_raw"]
source = '''
  parsed, err = parse_json(.message)
  if err != null {
    .__dlq = true
  } else {
    # map heterogeneous source fields -> one canonical schema
    .source = { "ip": parsed.srcip }
    .event  = { "category": parsed.category,
                "action":   parsed.action,
                "outcome":  downcase(parsed.status) }   # success|failure
    del(.authorization)                                  # redact before sink
  }
'''

[transforms.route]
type = "route"
inputs = ["normalize"]
route.bad = '.__dlq == true'

[sinks.normalized]
type = "kafka"
inputs = ["route._unmatched"]
bootstrap_servers = "kafka:9092"
topic = "logs.normalized"
compression = "zstd"

[sinks.dlq]
type = "kafka"
inputs = ["route.bad"]
bootstrap_servers = "kafka:9092"
topic = "logs.dlq"
```

**Kafka Streams: exactly-once processing config (transactions bind consume→process→produce):**

```java
Properties props = new Properties();
props.put(StreamsConfig.APPLICATION_ID_CONFIG, "normalizer");
props.put(StreamsConfig.BOOTSTRAP_SERVERS_CONFIG, "kafka:9092");
// effectively-once inside the cluster: at-least-once + idempotence + txns
props.put(StreamsConfig.PROCESSING_GUARANTEE_CONFIG,
          StreamsConfig.EXACTLY_ONCE_V2);

StreamsBuilder b = new StreamsBuilder();
b.stream("logs.raw")
 .mapValues(Normalizer::toCanonical)   // pure, idempotent
 .to("logs.normalized");
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m4-data-platforms.md` (E5–E8). Micro-drills:

1. Take three source log samples (differently named IP fields) and write mappings onto one canonical `source.ip` / `event.outcome`.
2. Enable `EXACTLY_ONCE_V2` in a Kafka Streams app; describe what changes vs the default.
3. Replay `logs.raw` from an earlier offset through an updated mapping; prove no duplicates land in an idempotent sink.
4. Force a malformed record and confirm it lands in `logs.dlq`, not `logs.normalized`.

## 17. Revision notes

- **Kappa** (stream + replay) is the default; **Lambda** (batch+speed) is legacy; **micro-batch** is stream-as-tiny-batches.
- Delivery: at-most-once **drops**, at-least-once **duplicates**, exactly-once = at-least-once + **idempotence/transactions**.
- Exactly-once is **effectively-once** and holds only within the transactional boundary.
- **Normalize once, early** to a canonical schema (OCSF/ECS) — the M1–M4 convergence point.
- Raw topic is the immutable source of truth → replay to reprocess; requires idempotent writes.
- Validate at boundaries → DLQ; never silent drop, never half-normalize.

## 18. Interview questions

1. Kappa vs Lambda vs micro-batch — when would you pick each for security data?
2. Explain at-most/at-least/exactly-once. What does exactly-once actually guarantee, and where does it break?
3. How do at-least-once + idempotence combine into effectively-once?
4. Why normalize to a canonical schema once and early rather than per consumer?
5. What is OCSF/ECS and why does a SIEM normalize to it?
6. How does Kafka replay enable reprocessing, and what must be true for it to be safe?
7. Where do redaction and schema validation belong in the stream, and why?
8. Your normalized topic shows duplicate events after a replay. Diagnose.

## 19. References (official)

- **Kafka — Exactly-Once Semantics / transactions** — <https://kafka.apache.org/documentation/#semantics>
- **Kafka Streams** — <https://kafka.apache.org/documentation/streams/>
- **Apache Flink** — <https://nightlies.apache.org/flink/flink-docs-stable/>
- **Spark Structured Streaming** — <https://spark.apache.org/docs/latest/structured-streaming-programming-guide.html>
- **Vector (VRL, transforms)** — <https://vector.dev/docs/reference/vrl/>
- **OCSF — Open Cybersecurity Schema Framework** — <https://schema.ocsf.io/>
- **Elastic Common Schema (ECS)** — <https://www.elastic.co/guide/en/ecs/current/index.html>
- **Zstandard** — <https://facebook.github.io/zstd/>

## 20. Completion criteria

- [ ] Can contrast Kappa / Lambda / micro-batch and justify a choice for security streams (C5).
- [ ] Can explain the three delivery semantics and why exactly-once is "effectively-once".
- [ ] Can design a canonical-schema normalization stage mapping ≥3 sources into one schema (C1).
- [ ] Can explain idempotent, replayable stream processing and when replay is safe (C2).
- [ ] Can route bad data to a DLQ with schema validation at the boundary (C6).
- [ ] Week-14 quiz ≥ 80%.
