# Feature 009 — Log Analytics: Ingestion, Normalization, Parsing, Indexing, Pipelines, Streaming (Week 10)

> **Milestone:** M3 SIEM & Observability · **Week:** 10 · **Source:** `docs/learning_plan.md` L377–L400; depth from `docs/init.md` L88–L99, L393–L418, L826–L841.
> **Week level (source):** **Advanced** (`learning_plan.md` L383–L385). Target: *understand large-scale log processing* (L400).

---

## Title & Objectives

**Title:** Turning raw log firehoses into searchable, normalized signal — the engine room of the SIEM.

**Objectives:**

- Understand the log lifecycle: ingest → parse → normalize → enrich → index → search.
- Contrast streaming vs batch processing and where each fits.
- Design a large-scale pipeline (collectors → router → buffer → processing → store) with backpressure + reliability.

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Parse an unstructured log line into structured fields |
| C2 | Normalize disparate sources to one schema (map vendor fields → canonical) |
| C3 | Explain indexing vs search-time extraction tradeoffs |
| C4 | Contrast streaming vs batch + when to use each |
| C5 | Design a pipeline with a buffer (Kafka) + backpressure + at-least-once delivery |
| C6 | Explain log formats: Syslog (RFC 5424), CEF, LEEF, JSON |

## Dependencies

- **Prereq:** feature-008 (why normalize/correlate), feature-004 (distributed systems, delivery semantics), feature-001 (JSON).
- **Feeds:** feature-010 (OpenTelemetry as a collection standard), M4 Kafka + data pipelines (W13–W15), M5 SIEM MCP (queries the indexed store).

```mermaid
flowchart LR
    F008[SIEM Fundamentals] --> F009[Log Analytics]
    F004[DistSys/delivery] --> F009
    F009 --> F010[OpenTelemetry]
    F009 --> M4[M4 Kafka/Pipelines]
    F009 --> MCP[M5 SIEM MCP search]
```

## Concepts covered (from `learning_plan.md` L389–L396)

Log ingestion · Log normalization · Parsing · Search · Indexing · Pipelines · Streaming · Batch processing. (Plus `init.md` L396–L417 formats: Syslog/CEF/LEEF/OTel/Windows/Linux/audit/K8s/cloud logs; L826–L841 syslog RFCs.)

---

## 1. Introduction

**Log analytics** is the discipline of collecting logs at massive scale, **parsing** them into structured fields, **normalizing** them to a common schema, **indexing** for fast search, and processing them via **streaming** or **batch** pipelines. It's the machinery that makes the SIEM's correlation (feature-008) and the observability platform (feature-011) possible.

## 2. Why this topic exists

Raw logs are heterogeneous (syslog, CEF, JSON, key-value, free text), high-volume (TB/day), and useless until structured + normalized. Large-scale log processing is a named target (`init.md` L400) and a success criterion: *understand and normalize logs from multiple security and observability systems* (`init.md` L1026). This is the core platform-engineering work of the role.

## 3. Historical background

- **syslog (1980s; RFC 3164 → RFC 5424, 2009)** — the original log transport/format.
- **Vendor formats:** **CEF** (ArcSight), **LEEF** (QRadar) — normalized-ish security event formats.
- **Elasticsearch/Logstash/Kibana (ELK, ~2010)** — index + search + visualize at scale.
- **Streaming era (Kafka 2011, Flink, Spark Streaming)** — decouple + process in motion.
- **Observability pipelines (Cribl, Vector, Fluent Bit)** — route/shape/reduce before storage.

## 4. Industry adoption

Tools in `init.md` L430–L443, L774–L778: Splunk, Elastic, Datadog, Cribl, Fluent Bit, Vector, Spark. Pattern: **collect at the edge → route/reduce → buffer (Kafka) → process → index → search**. OSS-first for this plan: Elastic/OpenSearch, Fluent Bit, Vector, Kafka.

## 5. Core concepts

### 5.1 Ingestion

Pull (poll APIs) or push (agents/syslog/HTTP). Collectors: **Fluent Bit**, **Vector**, **OTel Collector** (feature-010), vendor agents. Edge concerns: batching, compression, retries, buffering on disk when downstream is down.

### 5.2 Parsing

Extract fields from raw lines: grok/regex, JSON, key-value, CSV, delimited. Turn `"Jan 15 09:12:33 host sshd[123]: Failed password for alice from 203.0.113.9"` into structured fields (`process=sshd`, `action=failed_password`, `user=alice`, `src_ip=203.0.113.9`).

### 5.3 Normalization

Map parsed fields to a **canonical schema** (OCSF/ECS): `src_ip`→`source.ip`, `user`→`user.name`, normalize timestamps to UTC, unify enums (`FAIL`/`failure`/`denied` → `failure`). This is what makes cross-source correlation (feature-008) and unified search possible. It's the same standardization skill as feature-002/007, applied to logs.

### 5.4 Indexing vs search-time extraction

- **Index-time:** structure/fields computed on ingest → fast search, higher storage + rigid.
- **Search-time (schema-on-read, Splunk-style):** extract at query time → flexible, cheaper storage, slower queries. Choose per field by query frequency.

### 5.5 Search

Query languages: SPL (Splunk), KQL (Sentinel/Kusto), Lucene/ES-DSL (Elastic), LogQL (Loki). Filtering, aggregation, time-bucketing, joins/lookups (enrichment), stats.

### 5.6 Pipelines: streaming vs batch

- **Streaming:** process records as they arrive (low latency; detections, alerts). Kafka + stream processors.
- **Batch:** process bounded chunks periodically (backfills, heavy aggregations, cost-efficient).
- Most SIEMs are **streaming-first** for detection, batch for analytics/retention.

### 5.7 Reliability at scale

- **Buffer (Kafka):** absorbs spikes, decouples producers/consumers, enables replay.
- **Backpressure:** slow consumer must not drop data uncontrolled — buffer + flow control.
- **Delivery:** at-least-once + **idempotent** processing ≈ effectively-once (feature-004); dedupe on an event id.

### 5.8 Log formats (`init.md` L396–L417, L826–L841)

- **Syslog** RFC 5424 (structured header + message); transport TLS (RFC 5425) / UDP (RFC 5426).
- **CEF/LEEF** — security vendor formats (ArcSight/QRadar); no open RFC → vendor docs.
- **JSON** — increasingly the default (feature-001).
- Sources: Windows events, Linux/audit logs, K8s logs, AWS/Azure/GCP logs.

## 6. Architecture — large-scale log pipeline

```mermaid
flowchart TD
    subgraph Edge
      A[Fluent Bit / Vector / OTel Collector] 
    end
    A -->|route/reduce| R[Cribl/Vector router]
    R --> K[(Kafka topic: raw)]
    K --> P[Stream processor: parse+normalize+enrich]
    P --> KN[(Kafka topic: normalized)]
    KN --> IDX[Index/store: Elastic/OpenSearch/Loki]
    IDX --> Q[Search + detections]
    P -->|dead-letter| DLQ[(DLQ topic)]
```

## 7. Components

Collectors (Fluent Bit/Vector/OTel) · router/shaper (Cribl/Vector) · buffer (Kafka) · stream processor (Vector/Flink/Spark) · parsers/normalizers · index/store (Elastic/OpenSearch/Loki) · search engine · dead-letter queue.

## 8. Workflows

- **Onboard a log source:** sample → write parser → map to canonical → validate coverage → route to index.
- **Reduce volume/cost:** drop noisy fields/events at the edge (Cribl/Vector) before indexing.
- **Reprocess:** replay a Kafka topic through an updated normalizer (fix a parsing bug across history).

## 9. Design principles

- **Parse + normalize as early as feasible**, once (not per-consumer).
- **Schema-first** (OCSF/ECS); validate normalized output.
- **Buffer + replay** (Kafka) for resilience + reprocessing.
- **Reduce at the edge** (volume = cost); keep raw for forensics per retention policy.

## 10. Best practices

- Idempotent processing keyed on an event id; DLQ for unparseable records (never silently drop).
- UTC timestamps; preserve original timestamp + ingest timestamp.
- Version your parsers/normalizers; test against sample corpora.
- Tier storage (hot/warm/cold) by age + value.
- Redact secrets/PII during normalization (feature-003).

## 11. Security considerations

- Logs carry credentials/PII → mask/redact in the pipeline; least-privilege on the store.
- Integrity: sign/verify source; detect log gaps (evasion — feature-008).
- Transport security: TLS syslog (RFC 5425), authenticated collectors.
- DLQ may contain sensitive raw data → protect it too.

## 12. Performance considerations

- Edge reduction + compression cut downstream cost dramatically.
- Partition Kafka by a good key (e.g., source) for parallelism + ordering where needed.
- Index only what you search often; use search-time extraction for the rest.
- Batch heavy aggregations; stream only what needs low latency.

## 13. Real-world examples

- **Cribl Stream** reshaping/reducing before Splunk to cut license cost.
- **ELK/OpenSearch** grok pipelines + ECS normalization.
- **Loki** (label-based, cheap) for observability logs vs full-text SIEM indexing.

## 14. Practical implementations

**Vector pipeline (parse + normalize + route) — VRL:**

```toml
[sources.syslog_in]
type = "syslog"
address = "0.0.0.0:5514"
mode = "tcp"

[transforms.normalize]
type = "remap"
inputs = ["syslog_in"]
source = '''
  # parse sshd auth failure -> canonical (ECS-ish)
  parsed, err = parse_regex(.message, r'Failed password for (?P<user>\S+) from (?P<ip>\S+)')
  if err == null {
    .event = { "category": "authentication", "action": "login_failed", "outcome": "failure" }
    .user = { "name": parsed.user }
    .source = { "ip": parsed.ip }
  }
  .["@timestamp"] = format_timestamp!(now(), format: "%+")  # UTC
'''

[sinks.kafka_out]
type = "kafka"
inputs = ["normalize"]
bootstrap_servers = "kafka:9092"
topic = "logs.normalized"
```

**Fluent Bit tail → parse JSON → forward (conceptual):**

```ini
[INPUT]
    Name tail
    Path /var/log/app/*.log
[FILTER]
    Name parser
    Match *
    Parser json
[OUTPUT]
    Name kafka
    Match *
    Brokers kafka:9092
    Topics logs.raw
```

**Search examples (same intent, three dialects):**

```text
# SPL
index=auth event.action=login_failed | stats count by user.name
# KQL
Auth | where action == "login_failed" | summarize count() by user_name
# LogQL
{job="auth"} | json | event_action="login_failed"
```

## 15. Interview questions

1. Walk the log lifecycle from raw line to searchable normalized record.
2. Index-time vs search-time extraction — tradeoffs, and how to choose per field.
3. Streaming vs batch — when each, and can you have both?
4. Why put Kafka between collectors and the store? What does it buy you?
5. How do you guarantee you don't lose or duplicate log records?
6. Syslog vs CEF vs JSON — pros/cons; how do you normalize all three?
7. How would you reprocess a year of logs after fixing a parser bug?

## 16. Quiz questions (answers in `quizzes/m3-siem-observability-answers.md`)

- **(F · MCQ)** Which RFC defines structured syslog? (a)RFC 6749 (b)RFC 5424 (c)RFC 9110 (d)RFC 7519
- **(I · MCQ)** Kafka between collectors and store primarily provides… (a)parsing (b)buffering/replay/decoupling (c)indexing (d)dashboards
- **(I · Conceptual)** Explain schema-on-read vs schema-on-write with a field example.
- **(A · Scenario)** Design a pipeline for 5 TB/day from mixed syslog+JSON+CEF sources with cost reduction + replay.
- **(A · Debugging)** A parser change silently drops 20% of records. How do you detect + prevent this?

## 17. Exercises (see `exercises/m3-siem-observability.md` E4–E7)

1. Write a Vector/Fluent Bit config that parses a sample syslog + JSON source to the canonical schema.
2. Stand up Kafka (docker) with raw + normalized topics; produce/consume sample logs.
3. Add a DLQ for unparseable records + a metric for parse-failure rate.
4. Run the same search in two dialects (e.g., ES-DSL + LogQL) against ingested data.

## 18. Milestone exercises (M3 project)

- Build the ingest→normalize→Kafka→index path for the log-pipeline project.

## 19. References (official)

- **RFC 5424 Syslog** — <https://www.rfc-editor.org/rfc/rfc5424>
- **RFC 5425 TLS Syslog** — <https://www.rfc-editor.org/rfc/rfc5425>
- **RFC 5426 UDP Syslog** — <https://www.rfc-editor.org/rfc/rfc5426>
- **Vector docs** — <https://vector.dev/docs/>
- **Fluent Bit docs** — <https://docs.fluentbit.io/manual>
- **OpenSearch / Elasticsearch** — <https://opensearch.org/docs/latest/> · <https://www.elastic.co/guide/index.html>
- **Grafana Loki (LogQL)** — <https://grafana.com/docs/loki/latest/>

## 20. Revision notes (also `revisions/m3.md`)

- Lifecycle: ingest → parse → normalize → enrich → index → search.
- Normalize to a common schema (OCSF/ECS) once, early → enables correlation + unified search.
- Index-time (fast/rigid) vs search-time (flexible/cheap) extraction.
- Streaming (low latency, detections) vs batch (heavy aggregations, backfills).
- Kafka = buffer + decouple + replay; at-least-once + idempotent ≈ effectively-once; DLQ for failures.
- Formats: Syslog RFC 5424 (+TLS 5425/UDP 5426), CEF/LEEF (vendor), JSON.

---

## Recommended target level

**Advanced** (`learning_plan.md` L385, `init.md` L887/L899). Focus on *pipeline design + normalization at scale* — the platform work — not deep expertise in one search language or one vendor.

## Completion criteria (Week 10)

- [ ] C1–C6 met.
- [ ] Exercises E4–E7 pass.
- [ ] Week-10 quiz ≥ 80%.
- [ ] Ingest→normalize→Kafka→index path working in the M3 project.
