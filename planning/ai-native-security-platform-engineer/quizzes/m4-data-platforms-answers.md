# M4 Data Platforms — Answer Key

> Attempt `m4-data-platforms.md` first. Rationale included.

## Week 13 — Kafka

1. **b) within a partition.**
2. **b) each get all records** (groups fan-out; within a group, partitions split).
3. Process then commit offsets (at-least-once) + idempotent indexing keyed on an event id → replays don't duplicate.
4. Topic = named stream; partition = ordered append-only shard (unit of parallelism/ordering); offset = record position within a partition.
5. Partition by a key that needs ordering (e.g., user) so same-user events stay ordered; choose enough partitions for target consumer parallelism; RF≥3; monitor lag; separate topics per stage (raw/normalized/dlq).
6. One partition hot (skewed key) or a slow/blocked consumer. Fix: better key distribution, more partitions, scale/optimize the consumer, check for poison messages (DLQ).

## Week 14 — Data Pipelines

1. **b) snappy/lz4.**
2. **b) stream-only + replay.**
3. Normalizing once early avoids N inconsistent per-consumer implementations, enables correlation + unified search, and is cheaper; consumers get clean canonical data.
4. parse (bytes→fields) → transform (rename/derive/filter/redact) → normalize (canonical schema) → enrich (geo/asset/identity/TI) → sink; DLQ for failures.
5. Kafka source → stream processor: parse+validate (bad→DLQ) → normalize → redact → window(1 min tumbling) counts → sinks; compress normalized topic with zstd.
6. gzip per tiny record = CPU-heavy, poor batching. Fix: batch first, switch to snappy/lz4 or zstd, compress at batch level not per record.

## Week 15 — SIEM Integrations

1. **b) CloudTrail.**
2. **b) OTel Collector.**
3. Map all variants to one canonical field (`user.name`) via per-source mapping; preserve originals under source namespaces (`okta.*`, `aws.*`) to keep fidelity.
4. RFC 5424: priority + version + timestamp + hostname + app-name + procid + msgid + structured-data + message; transport TLS (5425) preferred over UDP (5426).
5. Deploy collectors/receivers per source → Kafka raw → per-source parser + canonical mapper (resolve conflicts, namespace source fields) → redact secrets/PII → enrich → normalized topic → SIEM; DLQ + per-source parse-fail metrics.
6. Likely a vendor format/schema change or a broken parser/version. Diagnose via DLQ samples + parse-fail metric + diff against sample corpus; fix parser (versioned), add tests, replay affected window.

## Milestone quiz

1. Diagram must show: sources → collectors (Vector/Fluent Bit/OTel) → Kafka raw (partitioned by key, RF≥3) → streaming normalization (parse/transform/normalize/enrich/redact/compress) → normalized topic → fan-out to SIEM index + lake + observability; DLQ branch; label at-least-once + idempotency + per-partition ordering + replay via offsets.
2. Golden path: scaffolding template (collector config + parser skeleton + canonical mapping + tests) → deploy collector → write/version parser → map to canonical (conflict resolution + source namespacing) → validate coverage against sample corpus in CI → enrichment → route to Kafka/SIEM → monitor parse-fail/lag/log-gaps. Guardrails: schema registry + compatibility, secure transport (TLS/auth), source-aware redaction, least-privilege creds, immutable audit retention.
