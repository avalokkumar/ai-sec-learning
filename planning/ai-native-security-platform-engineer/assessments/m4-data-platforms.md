# M4 Data Platforms — Milestone Assessment (Gate to M5)

> Pass to unlock M5 (MCP & AI Systems). Design + implementation + troubleshooting.
> Time budget: ~one W16 buffer day. Self-scored with the rubric.

## Part A — Written / Design (30 pts)

1. **(12)** Diagram the full data platform: sources → collectors → Kafka (topics/partitions/keys) → streaming normalization → {SIEM index, lake, observability} + DLQ. Label delivery semantics, ordering, replay.
2. **(10)** Design a repeatable "onboard a new log source" golden path + its security/consistency guardrails.
3. **(8)** Explain how at-least-once + idempotency ≈ effectively-once, and why normalize-once-early beats per-consumer normalization.

## Part B — Implementation (40 pts)

Deliver `projects/m4-streaming-normalization/` meeting:

| Requirement | Pts | Check |
| ----------- | --- | ----- |
| Kafka topics `logs.raw`/`logs.normalized`/`logs.dlq` running | 5 | `kafka-topics --list` |
| Producer + consumer group; keyed ordering + offset commit after processing | 6 | same-key on one partition; at-least-once |
| Streaming normalization: raw → canonical (zstd) via Vector/Kafka Streams | 6 | output validates vs schema |
| DLQ for unparseable + parse-fail metric (no silent drop) | 5 | bad → DLQ; metric increments |
| Redaction of secrets/PII in-pipeline | 4 | tokens/PII absent downstream |
| 1-min tumbling window: failed-login count per user | 4 | window emits; ≥5 flags |
| 3 sources integrated (syslog + cloud JSON + K8s) via a reusable template | 6 | all map to one canonical schema |
| Field-conflict handling (user/username/actor.name) + source namespacing | 4 | conflicts resolved; raw fields kept |

## Part C — Troubleshooting (30 pts)

1. **(10)** Consumer lag grows unbounded on one partition. Root cause + fix. *(Expect: key skew / slow consumer / poison message → rebalance, more partitions, DLQ.)*
2. **(10)** After enabling gzip per record, throughput collapses + CPU spikes. Root cause + fix. *(Expect: batch first + snappy/lz4/zstd at batch level.)*
3. **(10)** A source's parse-fail rate jumps to 40% overnight. Root cause + detection + prevention. *(Expect: vendor format drift → versioned parser + CI corpus tests + replay.)*

## Scoring rubric

| Total | Verdict |
| ----- | ------- |
| 85–100 | Advanced — proceed to M5 confidently |
| 70–84 | Intermediate — proceed; revisit weak areas |
| 55–69 | Basic — repeat weak weeks using buffer days |
| < 55 | Restart M4 topics focusing on failures |

## Completion checklist

- [ ] Part A design doc in `projects/m4-streaming-normalization/docs/`.
- [ ] Part B pipeline passes all checks; `pytest tests/` green.
- [ ] Part C root-cause writeups complete.
- [ ] No secrets/PII in stored data (redaction verified).
- [ ] W16 monthly revision (`revisions/w16-monthly.md`) done.
- [ ] `progress-tracker.md` M4 gate marked passed (halfway milestone!).
