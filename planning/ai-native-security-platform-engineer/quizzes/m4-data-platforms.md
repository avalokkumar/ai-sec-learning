# M4 Data Platforms — Quizzes (Weeks 13–15)

> Levels: Foundation → Advanced. Answers in `m4-data-platforms-answers.md`. Tag format: `(Level · Type)`.

## Week 13 quiz — Kafka

1. **(F · MCQ)** Kafka guarantees ordering… (a)across a topic (b)within a partition (c)globally (d)never
2. **(I · MCQ)** Two consumer groups on one topic will… (a)split records (b)each get all records (c)conflict (d)dedupe
3. **(I · Conceptual)** How do you make at-least-once safe for a SIEM indexer?
4. **(B · Conceptual)** Topic vs partition vs offset.
5. **(A · Scenario)** Design topics/partitions/keys for multi-source logs with per-user ordering + high throughput.
6. **(I · Debugging)** Consumer lag grows unbounded on one partition. Causes + fixes.

## Week 14 quiz — Data Pipelines

1. **(F · MCQ)** Which codec favors speed over ratio? (a)gzip (b)snappy/lz4 (c)bzip2 (d)none
2. **(I · MCQ)** Kappa architecture means… (a)batch only (b)stream-only + replay (c)no reprocessing (d)request/response
3. **(I · Conceptual)** Why normalize once early vs per-consumer?
4. **(B · Conceptual)** Name the pipeline stages and what each does.
5. **(A · Scenario)** Design Kafka→normalize→sinks with DLQ, redaction, compression, 1-min window.
6. **(I · Debugging)** Throughput drops + CPU spikes after gzip-per-record. Fix.

## Week 15 quiz — SIEM Integrations

1. **(F · MCQ)** AWS API audit log is… (a)VPC Flow (b)CloudTrail (c)GuardDuty (d)CloudFront
2. **(I · MCQ)** Best single integration point replacing many agents? (a)per-vendor forwarder (b)OTel Collector (c)cron+scp (d)email
3. **(I · Conceptual)** Resolve `user` vs `username` vs `actor.name` across sources.
4. **(B · Conceptual)** Syslog RFC 5424 structure + secure transport.
5. **(A · Scenario)** Integrate Okta + CloudTrail + K8s audit → one canonical stream with redaction + conflict handling.
6. **(I · Debugging)** A source's parse-fail rate jumps to 40% overnight. Diagnose + fix.

## Milestone quiz (M4 architecture-level)

1. **(A · Architecture)** Diagram the full data platform: sources → collectors → Kafka (topics/partitions/keys) → streaming normalization (parse/transform/normalize/enrich/redact/compress) → {SIEM index, lake, observability} + DLQ. Label delivery semantics, ordering, and replay.
2. **(A · Design)** Design a repeatable "onboard a new log source" golden path (template → collector → parser → canonical map → validation → enrichment → routing → monitoring) and the guardrails that keep it secure + consistent.

## Scoring

- Pass threshold per week: **80%**.
- Milestone quiz assessed qualitatively in `assessments/m4-data-platforms.md`.
