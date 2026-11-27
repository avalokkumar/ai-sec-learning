# Implementation Plan — Feature 018: MCP Implementations

> **Week:** W18 · **Milestone:** M5 MCP & AI Systems · **Target level:** Advanced
> **Feature spec:** `features/feature-018-mcp-implementations.md` · **Source:** `learning_plan.md` L567–L588; `init.md` L546–L576
> **Prereqs:** 017, 003, 014 · **Feeds:** 019, M5 project · **Planning only.**

## Objectives

- Deliver the W18 module: stdio transport, Streamable HTTP, tool calling, authentication, security, server design.
- Build the SIEM MCP server core (authz + safe tool exposure) — the M5 project's tested module.

## Tasks (topic → work unit)

- [x] **IMP-018-1** Transports: stdio + Streamable HTTP — feature §5. **(Medium)**
- [x] **IMP-018-2** Tool calling lifecycle + structured I/O — feature §5. **(Medium)**
- [x] **IMP-018-3** Authentication (OAuth resource server, reuse 003) — feature §5/§11. **(High)**
- [x] **IMP-018-4** MCP security (confused deputy, token passthrough, consent) — feature §11. **(High)**
- [x] **IMP-018-5** Server design (tool granularity, errors, least privilege) — feature §5/§9. **(Medium)**
- [x] **IMP-018-6** Exercises + quiz W18 + revision; project increment (server + per-tool authz). **(High)**

> All `DONE`.

## Deliverables

- Feature §§1–20; W18 exercise/quiz slice; project SIEM MCP server + `authz.py` (fail-closed, tested).

## Dependencies

```mermaid
flowchart LR
    F017[017 MCP Fund] --> F018[018 MCP Impl]
    F003[003 AuthN/Z] --> F018
    F014[014 SIEM Integrations] --> F018
    F018 --> F019[019 AI Agents]
```

## Constraints

- Advanced; source topics + current MCP spec only. Agent orchestration is 019/020.

## Risks

- **R-security:** exposing destructive tools unsafely. Mitigate: per-tool authz + destructive-tool gating (tested in project).

## Weekly execution (daily mapping)

| Day | Focus |
| --- | ----- |
| D1 | stdio + Streamable HTTP |
| D2 | Tool calling + structured I/O |
| D3 | Authentication |
| D4 | MCP security threats |
| D5 | Server design |
| D6–7 | Server increment + quiz + revision |

## Acceptance criteria

- All source topics covered + cited; server authenticates, authorizes per tool, gates destructive tools; tests pass.

## Validation strategy

- Template conformance; citations to L567–L588 + MCP spec; `authz.py` tests green (deny unscoped/destructive).

## Documentation requirements

- §19 refs (MCP transports + authorization spec, RFC 8707); `index.md` row; project README.

## Testing / review / QA

- Authz unit tests (allow/deny, destructive gating); negative token tests; review vs checklist.

## Completion criteria

- W18 feature + slice + server increment validated. **MET.**

## Future integration considerations

- The secured MCP server is reused by the M6 platform (023) and the capstone agent→SIEM path.
