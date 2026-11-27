# data/ — the event backbone and the processing layer

> **Domain:** data
> **Target level:** Intermediate
> **Source specs:** feature-012 (Week 13), feature-013 (Week 14) — `planning/ai-native-security-platform-engineer/features/`
> **Prerequisites:** [[distributed-systems]], [[log-analytics]], [[opentelemetry]]
> **Feeds into:** [[siem-integrations]], [[mcp-fundamentals]]

This domain is the plumbing under the SIEM. Security and telemetry data arrives in unbounded, bursty streams from thousands of sources; something must ingest it reliably, buffer spikes, let many independent consumers read the same stream, and reshape raw bytes into normalized, query-ready records. **Kafka** is the event backbone (transport); **data pipelines** are the processing layer (parse → transform → normalize → enrich → sink); **streaming + normalization** is where the M1–M4 standardization thread converges into a canonical schema for SIEM ingest. OSS-first: Apache Kafka, Vector, Fluent Bit — Cribl is taught conceptually.

## Notes

| Note | Covers | Level | Source |
| ---- | ------ | ----- | ------ |
| [[kafka]] | Topics, partitions, offsets, producers, consumers, groups, delivery semantics, scaling, event-driven | Intermediate | feature-012 |
| [[data-pipelines]] | Parsing, transformations, normalization, compression, chunking/windowing, batch vs stream, reliability | Intermediate | feature-013 |
| [[streaming-and-normalization]] | Streaming architectures (Kappa/Lambda), canonical schema, normalization stage for SIEM ingest | Intermediate | feature-013 |

## Intra-domain flow

```mermaid
flowchart TD
    K[kafka<br/>event backbone: topics/partitions/offsets] --> DP[data-pipelines<br/>parse·transform·normalize·compress·chunk]
    K --> SN[streaming-and-normalization<br/>Kappa/Lambda + canonical schema]
    DP --> SN

    LA[[log-analytics]] --> DP
    OT[[opentelemetry]] --> DP
    APISTD[[api-standardization]] --> SN

    SN --> SI[[siem-integrations]]
    DP --> SI
```

**Reading order (Week 13 then Week 14):** `kafka` first — it is the transport every pipeline runs on. Then `data-pipelines` (the reusable stage abstraction), then `streaming-and-normalization` (architectures + the canonical-schema stage that feeds SIEM). Kafka and pipelines overlap deliberately: partitions from `kafka` are the parallelism unit that `data-pipelines` scales on.
