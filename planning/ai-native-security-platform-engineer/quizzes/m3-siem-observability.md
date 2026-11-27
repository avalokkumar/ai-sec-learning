# M3 SIEM & Observability — Quizzes (Weeks 9–12)

> Levels: Foundation → Advanced. Answers in `m3-siem-observability-answers.md`. Tag format: `(Level · Type)`.

## Week 9 quiz — SIEM Fundamentals

1. **(F · MCQ)** Which is a single log record? (a)incident (b)alert (c)event (d)case
2. **(I · MCQ)** Cross-source correlation primarily requires… (a)more storage (b)normalized fields (c)faster CPUs (d)more rules
3. **(I · Conceptual)** How does a brute-force-then-exfil sequence become one incident?
4. **(B · Conceptual)** Define event vs alert vs incident and the scale relationship.
5. **(A · Scenario)** Design the ingest→incident path for Okta + AWS CloudTrail + K8s audit logs.
6. **(A · Debugging)** One rule floods analysts with false positives. Diagnose + tune.

## Week 10 quiz — Log Analytics

1. **(F · MCQ)** Structured syslog is defined by… (a)RFC 6749 (b)RFC 5424 (c)RFC 9110 (d)RFC 7519
2. **(I · MCQ)** Kafka between collectors and store provides… (a)parsing (b)buffering/replay/decoupling (c)indexing (d)dashboards
3. **(I · Conceptual)** Schema-on-read vs schema-on-write — example + tradeoff.
4. **(B · Conceptual)** Streaming vs batch — when each?
5. **(A · Scenario)** 5 TB/day, mixed syslog+JSON+CEF, need cost reduction + replay. Design it.
6. **(A · Debugging)** A parser change silently drops 20% of records. Detect + prevent.

## Week 11 quiz — OpenTelemetry

1. **(F · MCQ)** Which signal answers "where is it slow?" (a)metrics (b)logs (c)traces (d)events
2. **(I · MCQ)** OTLP transports over… (a)only gRPC (b)only HTTP (c)gRPC or HTTP (d)only Kafka
3. **(I · Conceptual)** How do semantic conventions relate to log normalization?
4. **(B · Conceptual)** Collector receivers/processors/exporters — one example of each.
5. **(A · Scenario)** Collector pipeline: traces→Tempo, metrics→Prometheus, logs→Loki+SIEM, with redaction + sampling.
6. **(A · Debugging)** Metric cardinality explodes; Prometheus OOMs. Root cause + fix.

## Week 12 quiz — Observability Platforms

1. **(F · MCQ)** Which stores metrics? (a)Loki (b)Tempo (c)Prometheus (d)Jaeger
2. **(I · MCQ)** RED = (a)Rate/Errors/Duration (b)Reliability/Errors/Data (c)Rate/Events/Delay (d)none
3. **(I · Conceptual)** Error budgets — what they are and how they gate releases.
4. **(B · Conceptual)** Observability vs SIEM — overlap and distinction.
5. **(A · Scenario)** SLIs/SLOs + alerts + RED dashboard for the M1 API behind the M2 gateway.
6. **(I · Debugging)** An alert fires constantly with no user impact. Fix the alerting design.

## Milestone quiz (M3 architecture-level)

1. **(A · Architecture)** Diagram sources → collectors (OTel/Fluent Bit) → router → Kafka → normalize → {SIEM index, Loki/Prometheus/Tempo} → {correlation/incidents, dashboards/alerts}. Label normalization, buffering, redaction, and delivery semantics.
2. **(A · Design)** One collection layer must feed BOTH the SIEM (security) and the observability stack (ops). Describe how, what's shared, what diverges, and the security/cost tradeoffs.

## Scoring

- Pass threshold per week: **80%**.
- Milestone quiz assessed qualitatively in `assessments/m3-siem-observability.md`.
