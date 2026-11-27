# TODO — M4 Streaming Normalization

## Week 13 — Kafka

- [ ] `docker-compose.yaml`: Kafka/Redpanda up (E1)
- [ ] Create topics `logs.raw` / `logs.normalized` / `logs.dlq` (E1)
- [ ] Producer + consumer group; keyed ordering + offset-after-processing (E2)
- [ ] Second consumer group → fan-out (E3)
- [ ] Crash/replay test: at-least-once + idempotent = no loss/dupes (E4)

## Week 14 — Data pipelines

- [ ] `pipeline/`: raw → normalize (reuse M3 `normalize.py`) → normalized (zstd) + DLQ (E5)
- [ ] Redaction + schema validation at boundary (E6)
- [ ] 1-min tumbling window: failed-login count per user (E7)
- [ ] Benchmark snappy vs zstd; record tradeoff (E8)
- [ ] `pytest tests/` passes (mapping + dedupe check)

## Week 15 — SIEM integrations

- [ ] Integrate syslog (RFC 5424) → canonical (E9)
- [ ] Integrate CloudTrail JSON → canonical via `map_source` (E10)
- [ ] Integrate K8s audit + pod logs → canonical (E11)
- [ ] OTel logs pipeline → Kafka → SIEM sink; verify redaction (E12)
- [ ] Add any new source = new entry in `SOURCE_MAPS` + a test

## Week 16 — Revision

- [ ] Full source→SIEM+dashboards demo (R2) in `examples/`
- [ ] Clear catch-up log; documentation reading notes

## Assessment prep

- [ ] Design doc in `docs/` (Part A)
- [ ] Troubleshooting writeups (Part C)
- [ ] No secrets/PII in stored data (redaction verified)
- [ ] Update `../../progress-tracker.md` (halfway gate!)
