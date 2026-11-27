# Feature 012 — Kafka: Producers, Consumers, Topics, Scaling, Streaming, Event-Driven Systems (Week 13)

> **Milestone:** M4 Data Platforms · **Week:** 13 · **Source:** `docs/learning_plan.md` L460–L477; depth from `docs/init.md` L33,L93,L447,L699–L716,L770,L1028.
> **Week level (source):** **Intermediate** (`learning_plan.md` L466–L468; `init.md` L891).

---

## Title & Objectives

**Title:** The event backbone — how Kafka moves security + telemetry data reliably at scale.

**Objectives:**

- Understand Kafka's model: topics, partitions, offsets, producers, consumers, consumer groups.
- Reason about scaling, ordering, and delivery semantics for event-driven systems.
- See Kafka as the buffer/backbone already referenced in the SIEM pipeline (feature-008/009).

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Explain topic/partition/offset and why partitions enable parallelism |
| C2 | Produce + consume with a consumer group; observe partition assignment |
| C3 | Explain ordering guarantee (per-partition) + keying |
| C4 | Explain delivery semantics: at-most/at-least/exactly-once |
| C5 | Reason about retention, replication, and consumer lag |
| C6 | Describe event-driven architecture vs request/response |

## Dependencies

- **Prereq:** feature-004 (distributed systems, delivery semantics), feature-009 (Kafka in the log pipeline).
- **Feeds:** feature-013 (pipelines on Kafka), feature-014 (SIEM integrations), M6 unified platform (`init.md` L699).

```mermaid
flowchart LR
    F004[DistSys] --> F012[Kafka]
    F009[Log Analytics] --> F012
    F012 --> F013[Data Pipelines]
    F012 --> F014[SIEM Integrations]
```

## Concepts covered (from `learning_plan.md` L472–L477)

Producers · Consumers · Topics · Scaling · Streaming · Event-driven systems.

---

## 1. Introduction

**Apache Kafka** is a distributed, durable, partitioned **event log**. Producers append records to **topics**; consumers read them at their own pace using **offsets**. It decouples producers from consumers, absorbs spikes, retains data for replay, and scales horizontally — which is why it's the backbone of the SIEM ingestion pipeline (`init.md` L93) and a stated tool for *scalable ingestion pipelines* (`init.md` L1028).

## 2. Why this topic exists

Security + telemetry data arrives in unbounded, bursty streams from thousands of sources. You need a system that ingests reliably, buffers, and lets many independent consumers (SIEM indexer, observability, ML, archival) read the same stream. Kafka is the de-facto answer and appears throughout the target architecture (`init.md` L33, L93, L940).

## 3. Historical background

- **Kafka at LinkedIn (2011)** → open-sourced, Apache.
- **Log-centric design** (Kreps, "The Log") — append-only log as the unifying abstraction.
- **KRaft (2021+)** replaced ZooKeeper for metadata; **Kafka Streams / Connect** added stream processing + integration.
- Alternatives/relatives: Redpanda (Kafka-compatible), Pulsar, AWS Kinesis, NATS.

## 4. Industry adoption

Ubiquitous in data/security platforms; named repeatedly (`init.md` L33,L93,L447,L716,L770). Paired with Cribl/Vector (routing), Flink/Spark (processing), and SIEMs (sinks). OSS-first for this plan: Apache Kafka or Redpanda in docker.

## 5. Core concepts

### 5.1 Topics, partitions, offsets

- **Topic:** a named stream of records.
- **Partition:** an ordered, append-only shard of a topic; the unit of parallelism + ordering.
- **Offset:** a monotonic id of a record within a partition; consumers track their position.

Ordering is guaranteed **only within a partition**. Records with the same **key** go to the same partition (so same-key events stay ordered).

### 5.2 Producers

Append records (key, value, headers) to a topic. Config knobs: `acks` (0/1/all durability), batching/`linger.ms`, compression, idempotent producer (dedupe on retry), partitioner.

### 5.3 Consumers & consumer groups

Consumers in a **group** split partitions among themselves (parallel scale-out); each partition is consumed by exactly one member. Different groups each get the full stream (fan-out). Consumers **commit offsets** to track progress; **lag** = how far behind they are.

### 5.4 Delivery semantics

- **At-most-once:** commit before processing → may lose on crash.
- **At-least-once:** process then commit → may reprocess (default; make consumers **idempotent** — feature-009).
- **Exactly-once:** idempotent producer + transactions (within Kafka); across external sinks, approximate with idempotency keys.

### 5.5 Durability & scaling

- **Replication factor:** copies per partition across brokers (fault tolerance); **ISR** = in-sync replicas.
- **Retention:** by time or size (or compaction for keyed "latest value" topics).
- **Scale:** add partitions (more parallelism) + brokers (more capacity). Choose partition count + key for throughput + ordering needs.

### 5.6 Event-driven systems

Producers emit **events** (facts that happened); consumers react. Contrasts with request/response (feature-001): looser coupling, async, replayable, natural fan-out. Enables CQRS, event sourcing, and streaming pipelines (feature-013).

## 6. Architecture — Kafka in the security pipeline

```mermaid
flowchart TD
    P1[Collectors: Vector/Fluent Bit/OTel] -->|produce| T1[(topic: logs.raw)]
    T1 --> C1[Consumer group: normalizer] -->|produce| T2[(topic: logs.normalized)]
    T2 --> S1[SIEM indexer group]
    T2 --> S2[Observability group]
    T2 --> S3[Archive/ML group]
    C1 -->|parse fail| DLQ[(topic: logs.dlq)]
```

## 7. Components

Brokers · topics/partitions · producers · consumers/groups · offsets · replication/ISR · Kafka Connect (source/sink connectors) · Kafka Streams / ksqlDB · Schema Registry (Avro/Protobuf/JSON — feature-002).

## 8. Workflows

- **Onboard a stream:** create topic (partitions + RF + retention) → produce → consumer group reads → monitor lag.
- **Fan-out:** add a new consumer group to read the same topic without affecting others.
- **Replay/reprocess:** reset a group's offsets to re-consume history (fix a bug across data — feature-009).

## 9. Design principles

- **Key for ordering + locality**; pick partition count for target parallelism.
- **Idempotent consumers** (at-least-once is the realistic default).
- **Schema-governed topics** (Schema Registry + compatibility — ties to feature-002 versioning).
- **Decouple** producers/consumers; let Kafka absorb bursts.

## 10. Best practices

- Idempotent producer + `acks=all` for durability where it matters.
- Right-size partitions (too many = overhead; too few = bottleneck); you can add but not easily remove.
- Monitor consumer lag + under-replicated partitions.
- Use compaction for "current state" topics; time retention for event streams.
- DLQ topic for poison messages (feature-009).

## 11. Security considerations

- **AuthN:** SASL (SCRAM/OAUTHBEARER) or mTLS (feature-003).
- **AuthZ:** ACLs per topic/group (least privilege).
- **Encryption:** TLS in transit; encryption at rest at the storage layer.
- Data may contain secrets/PII → redact upstream (feature-009/010); protect DLQ + topics with sensitive data.

## 12. Performance considerations

- Batching + compression (snappy/zstd) hugely improve throughput.
- Partition count drives max consumer parallelism.
- Consumer lag is the key health metric; scale the group or optimize processing.
- Zero-copy + sequential IO make Kafka fast; keep messages reasonably sized (chunk large ones — feature-013).

## 13. Real-world examples

- SIEM ingestion buffer between Cribl/Vector and the indexer (`init.md` L91–L99).
- OTel Collector Kafka exporter → SIEM (feature-010 §14).
- Event-driven microservices reacting to `incident.created` events.

## 14. Practical implementations

**Produce/consume (Python, `confluent-kafka` or `kafka-python`) — conceptual:**

```python
from kafka import KafkaProducer, KafkaConsumer
import json

producer = KafkaProducer(
    bootstrap_servers="localhost:9092",
    key_serializer=lambda k: k.encode(),
    value_serializer=lambda v: json.dumps(v).encode(),
    acks="all", enable_idempotence=True,          # durable + dedupe on retry
)
# key = user -> same user's events keep per-partition order
producer.send("logs.normalized", key="alice", value={"event": {"action": "login_failed"}})
producer.flush()

consumer = KafkaConsumer(
    "logs.normalized",
    bootstrap_servers="localhost:9092",
    group_id="siem-indexer",                       # group = scale-out; other groups fan-out
    enable_auto_commit=False,                       # commit AFTER processing = at-least-once
    value_deserializer=lambda b: json.loads(b),
)
for msg in consumer:
    index(msg.value)          # must be idempotent (keyed on an event id)
    consumer.commit()
```

**Create a topic (CLI):**

```bash
kafka-topics.sh --create --topic logs.normalized \
  --partitions 6 --replication-factor 3 \
  --config retention.ms=604800000 --bootstrap-server localhost:9092
```

## 15. Interview questions

1. Topic vs partition vs offset — and what ordering Kafka guarantees.
2. How do consumer groups scale reads? What's fan-out vs scale-out?
3. Delivery semantics — how do you achieve effectively-once end to end?
4. What does the partition key control? Tradeoffs of many vs few partitions.
5. Retention vs compaction — when each?
6. How do you secure a Kafka cluster (authn/authz/encryption)?
7. Why is Kafka a good fit for a SIEM ingestion backbone?

## 16. Quiz questions (answers in `quizzes/m4-data-platforms-answers.md`)

- **(F · MCQ)** Kafka guarantees ordering… (a)across a topic (b)within a partition (c)globally (d)never
- **(I · MCQ)** Two consumer groups on one topic will… (a)split records (b)each get all records (c)conflict (d)deduplicate
- **(I · Conceptual)** How do you make at-least-once safe for a SIEM indexer?
- **(A · Scenario)** Design topics/partitions/keys for multi-source security logs with per-user ordering + high throughput.
- **(I · Debugging)** Consumer lag grows unbounded on one partition. Likely causes + fixes.

## 17. Exercises (see `exercises/m4-data-platforms.md` E1–E4)

1. Run Kafka/Redpanda (docker); create `logs.raw`, `logs.normalized`, `logs.dlq`.
2. Produce keyed events; consume with a group; observe partition assignment + offsets.
3. Add a second consumer group; show both get the full stream (fan-out).
4. Simulate a crash mid-processing; prove at-least-once + idempotent consumer = no loss/dupes.

## 18. Milestone exercises (M4 project)

- Stand up the Kafka topics the streaming-normalization project will use.

## 19. References (official)

- **Apache Kafka docs** — <https://kafka.apache.org/documentation/>
- **Kafka design (the log)** — <https://kafka.apache.org/documentation/#design>
- **Kafka Connect** — <https://kafka.apache.org/documentation/#connect>
- **Confluent Schema Registry** — <https://docs.confluent.io/platform/current/schema-registry/index.html>
- **Redpanda docs (Kafka-compatible)** — <https://docs.redpanda.com/>

## 20. Revision notes (also `revisions/m4.md`)

- Kafka = distributed append-only log; topic → partitions → offsets.
- Ordering only within a partition; key routes same-key records together.
- Consumer group = scale-out (split partitions); separate groups = fan-out (full stream each).
- Delivery: at-least-once default → idempotent consumers ≈ effectively-once.
- Retention (time/size) vs compaction (latest per key); replication for durability; watch lag.
- Event-driven = decoupled, async, replayable; backbone of the SIEM pipeline.

---

## Recommended target level

**Intermediate** (`learning_plan.md` L468, `init.md` L891). Operate Kafka confidently as a platform backbone (produce/consume, groups, keys, delivery, lag) — not broker internals/tuning at expert depth.

## Completion criteria (Week 13)

- [ ] C1–C6 met.
- [ ] Exercises E1–E4 pass.
- [ ] Week-13 quiz ≥ 80%.
- [ ] Project Kafka topics running.
