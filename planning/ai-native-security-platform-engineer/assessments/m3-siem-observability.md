# M3 SIEM & Observability — Milestone Assessment (Gate to M4)

> Pass to unlock M4 (Data Platforms). Design + implementation + troubleshooting.
> Time budget: ~one buffer day. Self-scored with the rubric.

## Part A — Written / Design (30 pts)

1. **(12)** Diagram the end-to-end telemetry platform: sources → collectors (OTel/Fluent Bit) → router → Kafka → normalize/enrich → {SIEM index → correlation → incidents} and {Prometheus/Tempo/Loki → Grafana}. Label normalization, buffering, redaction, delivery semantics.
2. **(10)** Explain how ONE collection layer serves both SIEM and observability: what's shared, what diverges, and the security/cost tradeoffs.
3. **(8)** Explain why normalization + semantic conventions are the precondition for correlation and cross-signal RCA (tie to M1/M2 standardization).

## Part B — Implementation (40 pts)

Deliver `projects/m3-log-pipeline-observability/` meeting:

| Requirement | Pts | Check |
| ----------- | --- | ----- |
| Collector/agent parses syslog + JSON → canonical schema | 6 | normalized records verified |
| Kafka raw + normalized topics; producer/consumer working | 5 | messages flow end to end |
| DLQ for unparseable records + parse-failure metric | 5 | bad record → DLQ; metric increments |
| Records indexed + searchable (OpenSearch/Elastic or Loki) | 6 | failed-login search returns results |
| OTel Collector: traces→Tempo, metrics→Prometheus, logs→Loki+Kafka | 6 | all signals land |
| Redaction processor drops secrets; tail-sampling keeps errors | 5 | Authorization removed; errors retained |
| RED dashboard + one SLO + burn-rate alert (Grafana) | 4 | alert fires on injected errors |
| metric→trace→log correlation via trace ID | 3 | drilldown demonstrated |

## Part C — Troubleshooting (30 pts)

1. **(10)** A parser change silently drops 20% of records. Root cause + detection + prevention. *(Expect: count reconciliation + DLQ + parse-failure metric + CI corpus tests.)*
2. **(10)** Prometheus OOMs after a deploy. Root cause + fix. *(Expect: metric cardinality explosion from an unbounded label.)*
3. **(10)** Analysts can't correlate auth + API events for the same user. Root cause + fix. *(Expect: inconsistent/un-normalized field names → normalize to canonical schema.)*

## Scoring rubric

| Total | Verdict |
| ----- | ------- |
| 85–100 | Advanced — proceed to M4 confidently |
| 70–84 | Intermediate — proceed; revisit weak areas in W16 |
| 55–69 | Basic — repeat weak weeks using buffer days |
| < 55 | Restart M3 topics focusing on failures |

## Completion checklist

- [ ] Part A design doc in `projects/m3-log-pipeline-observability/docs/`.
- [ ] Part B pipeline + dashboards pass all checks.
- [ ] Part C root-cause writeups complete.
- [ ] No secrets/PII present in stored telemetry (redaction verified).
- [ ] `progress-tracker.md` M3 gate marked passed.
