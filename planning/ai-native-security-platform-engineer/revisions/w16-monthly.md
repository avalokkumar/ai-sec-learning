# Week 16 — Monthly Revision (after M4)

> Per `docs/learning_plan.md` L523–L533. Second of the two monthly revision weeks (the first was W8).
> No new topics — consolidate M3 + M4 (and the whole first half) before M5 (MCP & AI Systems).

## Goals

- Cement SIEM/Observability (M3) + Data Platforms (M4) — the full data + telemetry stack.
- Ensure the ingestion→normalization→SIEM/observability path is solid before layering MCP + AI on top.
- Close every open item in the catch-up log; you are at the **halfway point** of the 26-week plan.

## Activities (source-mandated, `learning_plan.md` L527–L532)

| Activity | What to do | Output |
| -------- | ---------- | ------ |
| **Revision** | Re-read `revisions/m3.md` + `revisions/m4.md`; self-test with both milestone quizzes | quiz scores logged |
| **Practice** | End-to-end demo: sources → collectors → Kafka → normalize → SIEM index + Grafana dashboards | recorded run in project `examples/` |
| **Missing topics** | Work through anything marked `[!]` in `progress-tracker.md` from W1–W15 | catch-up table cleared |
| **Documentation reading** | Skim: Kafka design, OTel Collector, RFC 5424, Vector/Flink docs, OCSF | reading notes |

## Half-way self-check gates (be honest)

- [ ] I can whiteboard the full SIEM pipeline: sources → collect → Kafka → normalize → correlate → incidents, with delivery semantics.
- [ ] I can produce/consume Kafka with groups + explain ordering + at-least-once.
- [ ] I can design a streaming normalization pipeline with DLQ + redaction + compression.
- [ ] I can integrate syslog/cloud/K8s/OTel sources to one canonical schema.
- [ ] M3 + M4 milestone quizzes ≥ 80%.
- [ ] Catch-up log is empty.

## Consolidation exercise (recommended)

Draw ONE diagram spanning M1→M4: client → gateway (M2) → services on K8s (M2) instrumented with OTel (M3) → logs/telemetry → collectors → Kafka (M4) → normalize pipeline (M3/M4) → SIEM + observability (M3). This is the platform M5/M6 will extend with MCP + unification.

## Catch-up decision

- Weak topics after this week → schedule into M5 buffer days (`learning-roadmap.md` §5), not skipped.
- M3/M4 are the technical core the second half depends on — don't carry debt past here.

## Retro (fill in)

- What clicked this month:
- What's still fuzzy:
- Adjustment for the second half (M5–M6 + capstone):
