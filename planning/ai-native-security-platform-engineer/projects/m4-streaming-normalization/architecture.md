# Architecture — M4 Streaming Normalization

## Data flow

```mermaid
flowchart TD
    subgraph Sources
      SY[syslog RFC5424]
      CT[CloudTrail JSON]
      K8[K8s audit]
    end
    SY & CT & K8 --> COL[Collectors: Vector/OTel]
    COL --> KR[(Kafka logs.raw partitioned by user/key)]
    KR --> SP[Stream processor]
    subgraph SP stages
      P[parse] --> M[map_source -> canonical] --> R[redact] --> W[window agg] --> Z[compress zstd]
    end
    SP --> KN[(Kafka logs.normalized)]
    SP -->|invalid| DLQ[(Kafka logs.dlq)]
    KN --> SIEM[SIEM index / OpenSearch]
    SP --> MET[metrics: throughput, parse-fail, lag]
```

## Reuse from M3

- Canonical schema: `../m3-log-pipeline-observability/schema/canonical-event.schema.json`.
- Field normalizers: `../m3-log-pipeline-observability/src/normalize.py` (outcome/severity/timestamp).
- This project adds: Kafka transport, per-source `map_source()`, dedupe, windowing, compression.

## Decisions (fill in)

| Decision | Options | Choice | Why |
| -------- | ------- | ------ | --- |
| Broker | Kafka / Redpanda | TODO | |
| Stream processor | Vector / Kafka Streams / Flink | TODO | |
| Partition key | user / source / event id | TODO | ordering vs balance |
| Compression | snappy / lz4 / zstd | zstd | balanced ratio/CPU |

## Delivery + reliability (feature-012/013)

- Consumer commits offsets after successful processing (at-least-once).
- Idempotent sink keyed on `dedupe_key()` → replays don't duplicate.
- Unparseable/invalid → `logs.dlq`; parse-fail rate monitored.

## Security (feature-003/014)

- Source-aware redaction before `logs.normalized`.
- Keep raw under source namespace for forensics; least-privilege on cloud pull creds.
- Authenticate/validate sources to prevent log injection.

## Ponytail notes

- `ponytail:` `dedupe_key` composed from fields — ceiling: same-second identical events collide; upgrade: source event id.
- `ponytail:` single-node broker — ceiling: no HA/throughput realism; upgrade: multi-broker + RF≥3.
