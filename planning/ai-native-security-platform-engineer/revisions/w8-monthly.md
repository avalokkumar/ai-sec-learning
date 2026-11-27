# Week 8 — Monthly Revision (after M2)

> Per `docs/learning_plan.md` L333–L343. First of the two monthly revision weeks (the other is W16).
> No new topics this week — consolidate M1 + M2 and clear debt before M3 (SIEM & Observability).

## Goals

- Cement Foundations (M1) + Platform Engineering (M2) so M3 builds on solid ground.
- Turn scattered notes into a durable personal knowledge base.
- Close every open item in the catch-up log.

## Activities (source-mandated)

| Activity | What to do | Output |
| -------- | ---------- | ------ |
| **Revision** | Re-read `revisions/m1.md` + `revisions/m2.md`; self-test with both milestone quizzes | quiz scores logged |
| **Notes preparation** | Rewrite key diagrams from memory (request lifecycle, OAuth flow, k8s objects, gateway/mesh) | personal notes file |
| **Missing topics** | Work through anything marked `[!]` in `progress-tracker.md` | catch-up table cleared |
| **Hands-on practice** | One end-to-end demo: client → gateway (authn+rate limit) → mesh (mTLS) → k8s Service → M1 API | recorded run in project `examples/` |
| **Documentation reading** | Skim official docs: RFC 9110 recap, OpenAPI 3.1, Kong, Istio, K8s Gateway API | reading notes |

## Self-check gates (be honest)

- [ ] I can whiteboard the full request lifecycle incl. auth + rate limit + routing.
- [ ] I can deploy + expose + scale a service on K8s without notes.
- [ ] I can explain gateway vs mesh vs reverse proxy and where each concern lives.
- [ ] M1 + M2 milestone quizzes ≥ 80%.
- [ ] Catch-up log is empty.

## Catch-up decision

- Topics still weak after this week → schedule into M3's buffer days (`learning-roadmap.md` §5), not skipped.
- If two or more topics are weak, consider slowing the M3 pace rather than accumulating debt.

## Retro (fill in)

- What clicked this month:
- What's still fuzzy:
- Adjustment for next month:
