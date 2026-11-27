# Log Analytics

> **Domain:** siem
> **Target level:** Advanced
> **Source specs:** feature-009 (Week 10) — planning/ai-native-security-platform-engineer/features/feature-009-log-analytics.md
> **Prerequisites:** [[siem-fundamentals]], [[distributed-systems]], [[json-and-yaml]]
> **Feeds into:** [[siem-integrations]], [[opentelemetry]], [[kafka]], [[data-pipelines]], [[mcp-fundamentals]]

## 1. Introduction

**Log analytics** is the discipline of collecting logs at massive scale, **parsing** them into structured fields, **normalizing** them to a common schema, **indexing** for fast search, and processing them via **streaming** or **batch** pipelines. It is the engine room of the SIEM: the machinery that makes the correlation of [[detection-and-correlation]] and the observability platform ([[opentelemetry]]) possible. This is the core platform-engineering work of the role.

## 2. Learning objectives

- Walk the log lifecycle: **ingest → parse → normalize → enrich → index → search**.
- Parse an unstructured line into structured fields and normalize disparate sources to one schema.
- Explain **index-time vs search-time extraction** tradeoffs and choose per field.
- Contrast **streaming vs batch** and know when each fits.
- Design a large-scale pipeline (collectors → router → buffer → processing → store) with **backpressure**, **at-least-once delivery**, and a **DLQ**.
- Identify the major **log formats**: Syslog (RFC 5424), CEF, LEEF, JSON.

## 3. Why this topic exists

Raw logs are heterogeneous (syslog, CEF, JSON, key-value, free text), high-volume (TB/day), and useless until structured and normalized. Large-scale log processing is the named target for this week and a success criterion: *understand and normalize logs from multiple security and observability systems*. Without a designed pipeline, you lose data under load, can't correlate across sources, and can't afford to store what you keep.

## 4. Industry adoption

Pattern: **collect at the edge → route/reduce → buffer (Kafka) → process → index → search**.

- **Collectors:** Fluent Bit, Vector, OTel Collector, vendor agents.
- **Routers/shapers:** Cribl Stream, Vector.
- **Buffer:** [[kafka]].
- **Stream processors:** Vector, Apache Flink, Spark Streaming.
- **Index/store + search:** Elasticsearch/OpenSearch (full-text), Grafana Loki (label-based, cheap), Splunk (SPL).

OSS-first for hands-on: Elastic/OpenSearch, Fluent Bit, Vector, Kafka. Commercial (Splunk, Datadog) taught conceptually.

## 5. Architecture overview

```mermaid
flowchart TD
    subgraph Edge
      A[Fluent Bit / Vector / OTel Collector]
    end
    A -->|route / reduce| R[Cribl / Vector router]
    R --> K[(Kafka topic: logs.raw)]
    K --> P[Stream processor:<br/>parse + normalize + enrich]
    P --> KN[(Kafka topic: logs.normalized)]
    KN --> IDX[Index / store:<br/>Elastic / OpenSearch / Loki]
    IDX --> Q[Search + detections]
    P -->|unparseable| DLQ[(DLQ topic: logs.dlq)]
```

Parse and normalize **once, early** — not per consumer. Kafka in the middle buffers spikes, decouples producers from consumers, and enables **replay** (reprocess history through a fixed parser). Unparseable records go to a **dead-letter queue**, never silently dropped.

## 6. Core concepts

### 6.1 Ingestion

Pull (poll APIs) or push (agents/syslog/HTTP). Edge concerns: batching, compression, retries, and **disk buffering** when downstream is unavailable. Collectors: Fluent Bit, Vector, OTel Collector ([[opentelemetry]]).

### 6.2 Parsing

Extract fields from raw lines via grok/regex, JSON, key-value, CSV, or delimited parsers. Turn:

```text
Jan 15 09:12:33 host sshd[123]: Failed password for alice from 203.0.113.9
```

into `process=sshd`, `action=failed_password`, `user=alice`, `src_ip=203.0.113.9`.

### 6.3 Normalization

Map parsed fields to a **canonical schema** (OCSF / Elastic ECS): `src_ip` → `source.ip`, `user` → `user.name`, timestamps → UTC, and unify enums (`FAIL` / `failure` / `denied` → `failure`). This is what makes cross-source correlation and unified search possible — the same standardization skill applied to logs.

### 6.4 Indexing vs search-time extraction

- **Index-time (schema-on-write):** fields computed on ingest → fast search, higher storage, rigid.
- **Search-time (schema-on-read, Splunk-style):** fields extracted at query time → flexible, cheaper storage, slower queries.

Choose **per field** by query frequency: index hot fields, extract rare ones at search time.

### 6.5 Search

Query languages: **SPL** (Splunk), **KQL** (Sentinel/Kusto), **Lucene / ES-DSL** (Elastic), **LogQL** (Loki). All support filtering, aggregation, time-bucketing, and joins/lookups for enrichment.

### 6.6 Pipelines: streaming vs batch

- **Streaming:** process records as they arrive — low latency, for detections and alerts.
- **Batch:** process bounded chunks periodically — backfills, heavy aggregations, cost-efficient.

Most SIEMs are **streaming-first** for detection, **batch** for analytics/retention.

### 6.7 Reliability at scale

- **Buffer (Kafka):** absorbs spikes, decouples producers/consumers, enables replay.
- **Backpressure:** a slow consumer must not force uncontrolled drops — buffer + flow control.
- **Delivery:** **at-least-once + idempotent** processing ≈ effectively-once ([[distributed-systems]]); dedupe on an event id.
- **DLQ:** unparseable records are quarantined, not dropped.

### 6.8 Log formats

- **Syslog RFC 5424** — structured header + message; transport over **TLS (RFC 5425)** or **UDP (RFC 5426)**.
- **CEF** (ArcSight) / **LEEF** (QRadar) — security-vendor formats; no open RFC → vendor docs.
- **JSON** — increasingly the default.
- Sources: Windows events, Linux/auditd, K8s logs, AWS/Azure/GCP logs (see [[siem-integrations]]).

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Ingestion | Getting logs into the pipeline (pull or push) |
| Parsing | Extracting structured fields from a raw line |
| Normalization | Mapping parsed fields to a canonical schema |
| Enrichment | Adding context (geo, asset, identity, TI) |
| Index | Data structure for fast search |
| Schema-on-write | Structure computed at ingest (index-time) |
| Schema-on-read | Structure extracted at query time (search-time) |
| Streaming | Process records as they arrive |
| Batch | Process bounded chunks periodically |
| Backpressure | Flow control so slow consumers don't force drops |
| DLQ | Dead-letter queue for unprocessable records |
| At-least-once | Delivery guarantee; combine with idempotency |
| grok | Regex-based named-field parser |
| OCSF / ECS | Open / Elastic common normalized schemas |

## 8. Dependencies

```mermaid
flowchart LR
    SF[[siem-fundamentals]] --> LA[log-analytics]
    DS[[distributed-systems]] -->|delivery semantics| LA
    JY[[json-and-yaml]] --> LA
    LA --> SI[[siem-integrations]]
    LA --> OTEL[[opentelemetry]]
    LA --> KAFKA[[kafka]]
    LA --> DP[[data-pipelines]]
    LA --> MCP[[mcp-fundamentals]]
```

- **Builds on:** [[siem-fundamentals]] (why normalize/correlate), [[distributed-systems]] (delivery semantics, clock skew), [[json-and-yaml]].
- **Depended on by:** [[siem-integrations]], [[opentelemetry]] (collection standard), [[kafka]] + [[data-pipelines]], and the SIEM MCP that queries the indexed store.

## 9. Design principles

- **Parse + normalize as early as feasible, once** (not per-consumer).
- **Schema-first** (OCSF/ECS); validate normalized output.
- **Buffer + replay** (Kafka) for resilience and reprocessing.
- **Reduce at the edge** — volume equals cost; keep raw for forensics per retention policy.
- **Never silently drop** — DLQ + parse-failure metrics.

## 10. Real-world examples

- **Cribl Stream** reshaping/reducing before Splunk to cut license cost.
- **ELK/OpenSearch** grok ingest pipelines + ECS normalization.
- **Loki** (label-based, cheap) for observability logs vs full-text SIEM indexing.
- **Replay:** fix a parser bug, then reprocess a year of logs from a Kafka topic.

## 11. Best practices

- Idempotent processing keyed on an event id; **DLQ** for unparseable records.
- **UTC timestamps**; preserve both original and ingest timestamps.
- **Version** parsers/normalizers; test against sample corpora in CI.
- **Tier storage** (hot/warm/cold) by age and value.
- **Redact secrets/PII** during normalization.

## 12. Security considerations

- Logs carry credentials/PII → mask/redact in the pipeline; least-privilege on the store.
- **Integrity:** sign/verify sources; detect **log gaps** (evasion — [[detection-and-correlation]]).
- **Transport security:** TLS syslog (RFC 5425), authenticated collectors.
- The **DLQ may contain sensitive raw data** → protect it like the primary store.

## 13. Performance considerations

- Edge **reduction + compression** cut downstream cost dramatically.
- **Partition Kafka** by a good key (e.g., source) for parallelism and ordering where needed.
- **Index only what you search often**; use search-time extraction for the rest.
- **Batch heavy aggregations**; stream only what needs low latency.

## 14. Common mistakes

- Normalizing per-consumer instead of once → drift and cost.
- Silently dropping unparseable records → invisible data loss.
- Indexing everything → storage/license blowout.
- Ignoring clock skew → broken time-window correlation.
- No replay path → a parser bug becomes permanent data corruption.

## 15. Practical implementations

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
    .event  = { "category": "authentication", "action": "login_failed", "outcome": "failure" }
    .user   = { "name": parsed.user }
    .source = { "ip": parsed.ip }
  }
  .["@timestamp"] = format_timestamp!(now(), format: "%+")   # UTC
'''

[sinks.kafka_out]
type = "kafka"
inputs = ["normalize"]
bootstrap_servers = "kafka:9092"
topic = "logs.normalized"
```

**Fluent Bit: tail → parse JSON → forward (conceptual):**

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

**Same intent, three search dialects:**

```text
# SPL     index=auth event.action=login_failed | stats count by user.name
# KQL     Auth | where action == "login_failed" | summarize count() by user_name
# LogQL   {job="auth"} | json | event_action="login_failed"
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m3-siem-observability.md` (E4–E7).

- **Drill 1:** Write a Vector/Fluent Bit config that parses a sample syslog + JSON source to the canonical schema.
- **Drill 2:** Stand up Kafka (docker) with `logs.raw` + `logs.normalized` topics; produce/consume sample logs.
- **Drill 3:** Add a DLQ for unparseable records plus a parse-failure-rate metric.
- **Drill 4:** Run the same search in two dialects (ES-DSL + LogQL) against ingested data.
- **Milestone:** Build the ingest → normalize → Kafka → index path for the M3 log-pipeline project.

## 17. Revision notes

- Lifecycle: **ingest → parse → normalize → enrich → index → search**.
- Normalize to a common schema (OCSF/ECS) **once, early** → enables correlation + unified search.
- **Index-time** (fast/rigid) vs **search-time** (flexible/cheap) extraction — choose per field.
- **Streaming** (low latency, detections) vs **batch** (heavy aggregations, backfills).
- **Kafka** = buffer + decouple + replay; **at-least-once + idempotent ≈ effectively-once**; **DLQ** for failures.
- Formats: **Syslog RFC 5424** (+ TLS **5425** / UDP **5426**), **CEF/LEEF** (vendor), **JSON**.

## 18. Interview questions

1. Walk the log lifecycle from raw line to searchable normalized record.
2. Index-time vs search-time extraction — tradeoffs and how to choose per field.
3. Streaming vs batch — when each, and can you have both?
4. Why put Kafka between collectors and the store? What does it buy you?
5. How do you guarantee you neither lose nor duplicate log records?
6. Syslog vs CEF vs JSON — pros/cons; how do you normalize all three?
7. How would you reprocess a year of logs after fixing a parser bug?
8. Which syslog RFCs govern structure and transport?

## 19. References (official)

- RFC 5424 Syslog Protocol — <https://www.rfc-editor.org/rfc/rfc5424>
- RFC 5425 TLS Transport for Syslog — <https://www.rfc-editor.org/rfc/rfc5425>
- RFC 5426 UDP Transport for Syslog — <https://www.rfc-editor.org/rfc/rfc5426>
- Vector docs — <https://vector.dev/docs/>
- Fluent Bit docs — <https://docs.fluentbit.io/manual>
- OpenSearch — <https://opensearch.org/docs/latest/> · Elasticsearch — <https://www.elastic.co/guide/index.html>
- Grafana Loki (LogQL) — <https://grafana.com/docs/loki/latest/>

## 20. Completion criteria

- [ ] Can parse an unstructured line into structured fields.
- [ ] Can normalize disparate sources to one schema (vendor → canonical).
- [ ] Can explain index-time vs search-time tradeoffs and choose per field.
- [ ] Can contrast streaming vs batch and place each correctly.
- [ ] Can design a pipeline with Kafka buffer, backpressure, at-least-once, and DLQ.
- [ ] Can name the log formats and the syslog RFCs (5424/5425/5426).
- [ ] Ingest → normalize → Kafka → index path working in the M3 project.
