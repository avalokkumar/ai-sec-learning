# Implementation Plan — Feature 019: AI Agents

> **Week:** W19 · **Milestone:** M5 MCP & AI Systems · **Target level:** Intermediate
> **Feature spec:** `features/feature-019-ai-agents.md` · **Source:** `learning_plan.md` L592–L610; `init.md` L580–L624
> **Prereqs:** 017, 018, 008 · **Feeds:** 020 · **Planning only.**

## Objectives

- Deliver the W19 module: agent architectures, planning, memory, workflows, multi-agent systems, evaluations, tool usage.
- Add the agent (with bounded loop) to the M5 project consuming the SIEM MCP.

## Tasks (topic → work unit)

- [x] **IMP-019-1** Agent architectures (ReAct, planner-executor) — feature §5. **(Medium)**
- [x] **IMP-019-2** Planning + task decomposition — feature §5. **(Medium)**
- [x] **IMP-019-3** Memory (short/long-term, state) — feature §5. **(Medium)**
- [x] **IMP-019-4** Workflows + multi-agent coordination — feature §5. **(Medium)**
- [x] **IMP-019-5** Tool usage (via MCP, reuse 018) + evaluations — feature §5. **(Medium)**
- [x] **IMP-019-6** Exercises + quiz W19 + revision; project increment (agent + LoopGuard). **(High)**

> All `DONE`.

## Deliverables

- Feature §§1–20; W19 exercise/quiz slice; project agent loop + bounded `LoopGuard` (tested).

## Dependencies

```mermaid
flowchart LR
    F017 & F018[017/018 MCP] --> F019[019 AI Agents]
    F008[008 SIEM - investigation] --> F019
    F019 --> F020[020 Agentic Systems]
```

## Constraints

- Intermediate (per source). RAG/orchestration/structured-output depth is 020.

## Risks

- **R-runaway:** unbounded agent loops/cost. Mitigate: bounded loop guard + eval harness (tested in project).

## Weekly execution (daily mapping)

| Day | Focus |
| --- | ----- |
| D1 | Architectures |
| D2 | Planning |
| D3 | Memory |
| D4 | Workflows + multi-agent |
| D5 | Tool usage + evaluations |
| D6–7 | Agent increment + quiz + revision |

## Acceptance criteria

- All source topics covered + cited; agent uses MCP tools with a bounded loop; eval criteria defined.

## Validation strategy

- Template conformance; citations to L592–L610; `LoopGuard` test prevents unbounded iteration.

## Documentation requirements

- §19 refs (ReAct paper, agent eval frameworks, MCP); `index.md` row.

## Testing / review / QA

- Loop-guard test; eval harness runs on a sample task; review vs checklist.

## Completion criteria

- W19 feature + slice + agent increment validated. **MET.**

## Future integration considerations

- The agent becomes the capstone's investigation/remediation actor over the unified platform.
