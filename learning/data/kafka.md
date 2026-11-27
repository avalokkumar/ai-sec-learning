# Kafka — the event backbone

> **Domain:** data
> **Target level:** Intermediate (feature-012 / `learning_plan.md` L468)
> **Source specs:** feature-012 (Week 13) — planning/ai-native-security-platform-engineer/features/feature-012-kafka.md
> **Prerequisites:** [[distributed-systems]], [[log-analytics]]
> **Feeds into:** [[data-pipelines]], [[streaming-and-normalization]], [[siem-integrations]]

---

## 1. Introduction

Apache Kafka is a distributed, durable, partitioned **event log**. Producers append records to **topics**; consumers read them at their own pace using **offsets**. It decouples producers from consumers, absorbs traffic spikes, retains data for replay, and scales horizontally by adding partitions and brokers. That is why it sits as the buffer/backbone of the SIEM ingestion pipeline between collectors and the indexer.

## 2. Learning objectives

- Explain topic / partition / offset and why partitions are the unit of both parallelism and ordering.
- Produce and consume with a consumer group and reason about partition assignment.
- State the ordering guarantee (per-partition) and how keying controls it.
- Distinguish at-most-once, at-least-once, and exactly-once delivery.
- Reason about retention, replication (ISR), and consumer lag.
- Contrast event-driven architecture with request/response.

## 3. Why this topic exists

Security and telemetry data arrives in unbounded, bursty streams from thousands of sources. You need a system that ingests reliably, buffers spikes so downstream systems are not overrun, and lets many independent consumers (SIEM indexer, observability, ML, archival) read the same stream without interfering. A shared append-only log solves all four at once; Kafka is the de-facto implementation.

## 4. Industry adoption

Ubiquitous across data and security platforms. Kafka (originated at LinkedIn, 2011; now Apache) is paired with routing/shaping layers (Cribl, Vector), stream processors (Flink, Spark, Kafka Streams), and SIEM sinks. Kafka-compatible and adjacent systems: Redpanda (Kafka API, C++), Apache Pulsar, AWS Kinesis, NATS. **OSS-first for this plan:** Apache Kafka or Redpanda in Docker.

## 5. Architecture overview

```mermaid
flowchart TD
    P1[Collectors: Vector / Fluent Bit / OTel] -->|produce| T1[(topic: logs.raw)]
    T1 --> C1[Consumer group: normalizer] -->|produce| T2[(topic: logs.normalized)]
    T2 --> S1[SIEM indexer group]
    T2 --> S2[Observability group]
    T2 --> S3[Archive / ML group]
    C1 -->|parse fail| DLQ[(topic: logs.dlq)]
```

Collectors produce raw events to `logs.raw`. A normalizer consumer group reads, reshapes, and re-produces to `logs.normalized`. Independent consumer groups (SIEM, observability, archive) each read the full normalized stream — fan-out with no coordination. Poison messages land in a dead-letter topic instead of being silently dropped. Kafka absorbs bursts so no downstream system has to.

## 6. Core concepts

### 6.1 Topics, partitions, offsets

- **Topic:** a named stream of records.
- **Partition:** an ordered, append-only shard of a topic — the unit of parallelism and ordering.
- **Offset:** a monotonic id of a record within a partition; each consumer tracks its own position.

Ordering is guaranteed **only within a partition**. Records with the same **key** are routed to the same partition, so same-key events (e.g. one user's logins) stay ordered.

### 6.2 Producers

Append records `(key, value, headers)` to a topic. Key knobs: `acks` (0 / 1 / all — durability vs latency), batching + `linger.ms`, compression codec, idempotent producer (dedupe on retry), and the partitioner (which chooses a partition, by key hash by default).

### 6.3 Consumers and consumer groups

Consumers in a **group** split the topic's partitions among themselves for parallel scale-out; each partition is consumed by exactly one member of a group. Different groups each receive the full stream (fan-out). Consumers **commit offsets** to record progress; **lag** = latest offset minus committed offset = how far behind a group is.

### 6.4 Delivery semantics

- **At-most-once:** commit before processing → data may be lost on crash.
- **At-least-once:** process, then commit → data may be reprocessed on crash (the realistic default; make consumers **idempotent**, keyed on an event id).
- **Exactly-once:** idempotent producer + transactions within Kafka; across external sinks, approximate with idempotency keys ("effectively-once").

### 6.5 Durability and scaling

- **Replication factor:** copies of each partition across brokers for fault tolerance; **ISR** = the set of in-sync replicas.
- **Retention:** by time or size; or **compaction** for keyed "latest value" topics.
- **Scale:** add partitions for more parallelism, add brokers for more capacity. You can add partitions but not easily remove them, so right-size up front.

### 6.6 Event-driven systems

Producers emit **events** (facts that happened); consumers react. Versus request/response, this gives looser coupling, async processing, replayability, and natural fan-out — the foundation for streaming pipelines ([[data-pipelines]]) and patterns like event sourcing.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Broker | A Kafka server node holding partitions. |
| Topic | Named stream of records. |
| Partition | Ordered append-only shard; unit of parallelism + ordering. |
| Offset | Position of a record within a partition. |
| Key | Field that routes a record to a partition (same key → same partition). |
| Consumer group | Set of consumers that split partitions (scale-out). |
| Lag | How far a group is behind the log head. |
| ISR | In-sync replicas — replicas caught up to the leader. |
| Compaction | Retention that keeps only the latest value per key. |
| DLQ | Dead-letter topic for messages that cannot be processed. |
| KRaft | Kafka's built-in metadata quorum (replaced ZooKeeper). |

## 8. Dependencies

Builds on [[distributed-systems]] (partial failure, delivery semantics, consistency) and appears inside the [[log-analytics]] pipeline as the ingestion buffer. Feeds [[data-pipelines]] and [[streaming-and-normalization]] (which run on Kafka topics) and [[siem-integrations]] (Kafka as source/sink).

```mermaid
flowchart LR
    DS[[distributed-systems]] --> K[Kafka]
    LA[[log-analytics]] --> K
    K --> DP[[data-pipelines]]
    K --> SN[[streaming-and-normalization]]
    K --> SI[[siem-integrations]]
```

## 9. Design principles

- **Key for ordering + locality;** choose partition count for target parallelism.
- **Assume at-least-once;** make consumers idempotent.
- **Schema-govern topics** (Schema Registry + compatibility rules — ties to [[api-standardization]]).
- **Decouple** producers and consumers; let Kafka absorb bursts rather than backpressuring sources.

## 10. Real-world examples

- SIEM ingestion buffer between Cribl/Vector and the indexer.
- OTel Collector Kafka exporter → SIEM ([[opentelemetry]]).
- Event-driven microservices reacting to an `incident.created` event.

## 11. Best practices

- Idempotent producer + `acks=all` where durability matters.
- Right-size partitions: too many = overhead + rebalance cost, too few = throughput bottleneck.
- Monitor consumer lag and under-replicated partitions as primary health signals.
- Use compaction for "current state" topics, time retention for event streams.
- Route poison messages to a DLQ topic; never silently drop.

## 12. Security considerations

- **AuthN:** SASL (SCRAM / OAUTHBEARER) or mTLS.
- **AuthZ:** ACLs per topic and per group (least privilege).
- **Encryption:** TLS in transit; encryption at rest at the storage layer.
- Topics may carry secrets/PII → redact upstream in the pipeline; protect the DLQ and any sensitive-data topics with the same rigor as the primary stream (log injection/poisoning risk feeds detection quality).

## 13. Performance considerations

- Batching + compression (snappy / lz4 for speed, zstd for balance) sharply improve throughput.
- Partition count sets the ceiling on consumer parallelism within a group.
- Consumer lag is the key metric — scale the group (up to partition count) or speed up processing.
- Zero-copy transfer and sequential IO make Kafka fast; keep messages reasonably sized (chunk oversized payloads — see [[data-pipelines]]).

## 14. Common mistakes

- Too few partitions → a group cannot scale past that count.
- No message key where per-entity ordering is required → interleaved, out-of-order processing.
- Committing offsets before processing → silent data loss on crash.
- Assuming exactly-once end-to-end without idempotency at the sink.
- Ignoring lag until a partition is hours behind.

## 15. Practical implementations

Produce and consume (Python, `kafka-python`) — conceptual:

```python
from kafka import KafkaProducer, KafkaConsumer
import json

producer = KafkaProducer(
    bootstrap_servers="localhost:9092",
    key_serializer=lambda k: k.encode(),
    value_serializer=lambda v: json.dumps(v).encode(),
    acks="all", enable_idempotence=True,        # durable + dedupe on retry
)
# key = user -> same user's events keep per-partition order
producer.send("logs.normalized", key="alice",
              value={"event": {"action": "login_failed"}})
producer.flush()

consumer = KafkaConsumer(
    "logs.normalized",
    bootstrap_servers="localhost:9092",
    group_id="siem-indexer",                    # group = scale-out; other groups fan-out
    enable_auto_commit=False,                    # commit AFTER processing = at-least-once
    value_deserializer=lambda b: json.loads(b),
)
for msg in consumer:
    index(msg.value)          # must be idempotent (keyed on an event id)
    consumer.commit()
```

Create a topic (CLI):

```bash
kafka-topics.sh --create --topic logs.normalized \
  --partitions 6 --replication-factor 3 \
  --config retention.ms=604800000 --bootstrap-server localhost:9092
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m4-data-platforms.md` (E1–E4).

- **Drill 1:** Run Kafka/Redpanda in Docker; create `logs.raw`, `logs.normalized`, `logs.dlq`.
- **Drill 2:** Produce keyed events; consume with a group; observe partition assignment + offsets.
- **Drill 3:** Add a second consumer group; show both get the full stream (fan-out).
- **Drill 4:** Kill a consumer mid-processing; prove at-least-once + idempotent consumer = no loss, no dupes.

## 17. Revision notes

- Kafka = distributed append-only log; topic → partitions → offsets.
- Ordering only within a partition; the key routes same-key records together.
- Consumer group = scale-out (split partitions); separate groups = fan-out (full stream each).
- Delivery: at-least-once by default → idempotent consumers ≈ effectively-once.
- Retention (time/size) vs compaction (latest per key); replication (ISR) for durability; watch lag.
- Event-driven = decoupled, async, replayable — the backbone of the SIEM pipeline.

## 18. Interview questions

1. Topic vs partition vs offset — and what ordering Kafka guarantees.
2. How do consumer groups scale reads? Fan-out vs scale-out?
3. Delivery semantics — how do you achieve effectively-once end to end?
4. What does the partition key control? Tradeoffs of many vs few partitions.
5. Retention vs compaction — when each?
6. How do you secure a Kafka cluster (authn / authz / encryption)?
7. Why is Kafka a good fit for a SIEM ingestion backbone?
8. A consumer group's lag grows unbounded on one partition — likely causes and fixes?

## 19. References

- Apache Kafka documentation — <https://kafka.apache.org/documentation/>
- Kafka design ("the log") — <https://kafka.apache.org/documentation/#design>
- Kafka Connect — <https://kafka.apache.org/documentation/#connect>
- Confluent Schema Registry — <https://docs.confluent.io/platform/current/schema-registry/index.html>
- Redpanda docs (Kafka-compatible) — <https://docs.redpanda.com/>

## 20. Completion criteria

- [ ] Explain topic/partition/offset and why partitions enable parallelism.
- [ ] Produce + consume with a consumer group and observe partition assignment.
- [ ] Explain per-partition ordering and keying.
- [ ] Explain at-most / at-least / exactly-once delivery.
- [ ] Reason about retention, replication, and consumer lag.
- [ ] Describe event-driven architecture vs request/response.
- [ ] Exercises E1–E4 pass; Week-13 quiz ≥ 80%.
