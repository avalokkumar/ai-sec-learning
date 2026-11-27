# M4 Data Platforms — Exercises (Weeks 13–16)

> Acceptance-checked, hands-on. Build in `projects/m4-streaming-normalization/` (reuses the M3 canonical schema + normalizer).
> Tags: (F)oundation (B)asic (I)ntermediate (A)dvanced. OSS-first (Kafka/Redpanda, Vector, Kafka Streams/Flink, OTel).

## Week 13 — Kafka

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E1 | Run Kafka/Redpanda (docker); create `logs.raw`/`logs.normalized`/`logs.dlq` | B | `kafka-topics --list` shows all three |
| E2 | Produce keyed events; consume with a group; observe partitions/offsets | I | Same-key events land on one partition; offsets advance |
| E3 | Add a 2nd consumer group; show fan-out | I | Both groups receive the full stream |
| E4 | Crash mid-processing; prove at-least-once + idempotent = no loss/dupes | A | Replayed records not double-indexed (idempotent key) |

## Week 14 — Data Pipelines

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E5 | Vector/Kafka-Streams pipeline: `logs.raw` → normalize → `logs.normalized` (zstd) + DLQ | I | Normalized output validates vs schema; bad → DLQ |
| E6 | Add redaction + schema validation at boundary | I | Secrets removed; invalid records to DLQ, not dropped |
| E7 | 1-minute tumbling window counting failed logins per user | A | Window emits counts; ≥5 flags a detection |
| E8 | Benchmark two compression codecs (snappy vs zstd) | B | Throughput/CPU tradeoff recorded |

## Week 15 — SIEM Integrations

| ID | Exercise | Tag | Acceptance check |
| -- | -------- | --- | ---------------- |
| E9 | Integrate syslog (RFC 5424) → canonical | I | Syslog records normalized correctly |
| E10 | Integrate CloudTrail-shaped JSON → canonical (per-source map) | I | Cloud fields mapped to canonical |
| E11 | Integrate K8s audit + pod logs (filelog) → canonical | I | K8s fields mapped; namespaced source fields kept |
| E12 | OTel logs pipeline → Kafka → SIEM sink; verify redaction | A | OTel logs land normalized + redacted |

## Week 16 — Revision activities (per `learning_plan.md` L527–L532)

| ID | Activity | Acceptance check |
| -- | -------- | ---------------- |
| R1 | Consolidate revision notes M3 + M4 | `revisions/m4.md` reviewed + personalized |
| R2 | Practice: full source→SIEM+dashboards demo | one recorded run |
| R3 | Clear missing topics from catch-up log | catch-up table cleared |
| R4 | Documentation reading (Kafka/OTel/RFC 5424/OCSF) | notes captured |

## Definition of "done"

- Configs + pipeline code committed; evidence (topic lists, consumer output, normalized samples) in `examples/`.
- Multi-source conflict handling shown (E9–E12 to one canonical schema).
- One-line reflection per exercise in project `notes.md`.
