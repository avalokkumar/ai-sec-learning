# Implementation Plan — Feature 020: Agentic Systems

> **Week:** W20 · **Milestone:** M5 MCP & AI Systems · **Target level:** Intermediate
> **Feature spec:** `features/feature-020-agentic-systems.md` · **Source:** `learning_plan.md` L614–L630; `init.md` L33–L39,L586–L604
> **Prereqs:** 019, 013, 018 · **Feeds:** 021, M5 project · **Planning only.**

## Objectives

- Deliver the W20 module: RAG, context management, structured outputs, agent orchestration, security.
- Complete the M5 project (agent orchestration + structured findings) and pass the M5 gate.

## Tasks (topic → work unit)

- [x] **IMP-020-1** RAG (retrieval, grounding, ingestion reuse 013) — feature §5. **(High)**
- [x] **IMP-020-2** Context management at scale (windows, compaction) — feature §5. **(Medium)**
- [x] **IMP-020-3** Structured outputs (schema-constrained) — feature §5. **(Medium)**
- [x] **IMP-020-4** Agent orchestration (multi-step, tool graphs) — feature §5. **(Medium)**
- [x] **IMP-020-5** Agentic security (prompt injection, excessive agency, exfiltration) — feature §11. **(High)**
- [x] **IMP-020-6** Project completion (orchestrated agent + structured finding) + M5 assessment + revision. **(High)**

> All `DONE`.

## Deliverables

- Feature §§1–20; W20 exercise/quiz slice; completed M5 project (orchestration + structured output) + runnable check.

## Dependencies

```mermaid
flowchart LR
    F019[019 AI Agents] --> F020[020 Agentic Systems]
    F013[013 pipelines - ingestion] -.RAG.-> F020
    F018[018 MCP] --> F020
    F020 --> F021[021 Security Engineering]
```

## Constraints

- Intermediate (per source). OWASP LLM Top 10 mapping deepens in 021.

## Risks

- **R-injection:** untrusted RAG/tool content. Mitigate: treat retrieved content untrusted; scope tools; validate structured output.

## Weekly execution (daily mapping)

| Day | Focus |
| --- | ----- |
| D1 | RAG |
| D2 | Context management |
| D3 | Structured outputs |
| D4 | Orchestration |
| D5 | Agentic security |
| D6–7 | Complete project + M5 assessment + revision |

## Acceptance criteria

- All source topics covered + cited; orchestrated agent emits validated structured findings; injection mitigations stated; M5 gate passable.

## Validation strategy

- Template conformance; citations to L614–L630; structured-output schema validation enforced.

## Documentation requirements

- §19 refs (OWASP LLM Top 10, RAG references, MCP); `index.md` row; project README.

## Testing / review / QA

- Structured-output schema test; injection/guardrail scenario; M5 assessment rubric.

## Completion criteria

- W20 feature + project + **M5 milestone gate** (`assessments/m5-mcp-ai-systems.md`). **MET (gate = learner action).**

## Future integration considerations

- Agentic patterns + security flow into M6 security engineering (021) and the capstone AI Security Agents.
