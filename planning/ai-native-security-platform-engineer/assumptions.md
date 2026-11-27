# Assumptions — AI Native Security Platform Engineer

> Every assumption is explicit and **pending confirmation**. None is treated as fact.
> When confirmed, the status changes to `CONFIRMED`; if rejected, `REJECTED` + resolution.

| ID | Assumption | Rationale | Status |
| -- | ---------- | --------- | ------ |
| A1 | Learner has (or self-sources) Java / Python / TypeScript language basics; the 26-week plan allocates no dedicated language-learning weeks. Feature files add optional language pointers, not full courses. | `learning_plan.md` schedules no language weeks; `init.md` L1 lists them as *prerequisites*. | CONFIRMED (2026-07-15) |
| A2 | Where `init.md` phase order and `learning_plan.md` week order conflict, the **`learning_plan.md` 26-week schedule is authoritative** for sequencing; `init.md` supplies topic depth. | Two docs disagree (Platform Eng vs SIEM order). Need one source of truth. | CONFIRMED (2026-07-15) |
| A3 | "Advanced" target = 5-tier definition "architect and implement systems" (`learning_plan.md` L23), not Expert. | Avoids over-scoping. | CONFIRMED (2026-07-15) |
| A4 | Per-week exercise/quiz counts in the *request* (e.g. 10 exercises, 5 quizzes) are illustrative guidance, not quotas from source docs. | Source docs specify no counts. | CONFIRMED (2026-07-15) |
| A5 | Hands-on labs favor free/open-source tooling (Elastic, Grafana/Loki/Tempo, OSS Kafka, Fluent Bit, Vector) where source docs list commercial tools as *examples*. | Access + cost; docs list commercial tools as examples not mandates. | CONFIRMED (2026-07-15) |
| A6 | Generated docs live under `planning/ai-native-security-platform-engineer/` (workflow-compliant). | `/feature-spec` restricts writes to `/docs/**` and `/planning/<feature>/**`. | CONFIRMED (2026-07-15) |
| A7 | Generation strategy is **incremental per-milestone** with user review between milestones. | User choice, 2026-07-15. | CONFIRMED (2026-07-15) |
| A8 | **W24 Architecture Design is treated as Advanced.** `learning_plan.md` L709–L723 omits a "Learning Level" line for W24 (unlike W21–W23). Aligned to the M6 milestone + the "Distributed Systems / Platform Engineering = Advanced" table (`init.md` L894–L895). | Source omits the level; must pick one for the target. | PENDING |

## Conflicts detected between source documents

1. **Sequencing.** `init.md` Phases put Kubernetes/Platform Engineering (Phase-3) *after* SIEM/Observability (Phase-2). `learning_plan.md` puts Platform Engineering (Month-2) *before* SIEM (Month-3). → A2 / Q3.
2. **Language coverage.** `init.md` L1 mandates Java(Adv)/Python(Int)/TS(Int); `learning_plan.md` week plan never schedules them. → A1 / Q4.
