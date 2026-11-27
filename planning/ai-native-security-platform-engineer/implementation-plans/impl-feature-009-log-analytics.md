# Implementation Plan — Feature 009: Log Analytics

> **Week:** W10 · **Milestone:** M3 SIEM & Observability · **Target level:** Advanced
> **Feature spec:** `features/feature-009-log-analytics.md` · **Source:** `learning_plan.md` L377–L400; `init.md` L393–L418,L826–L841
> **Prereqs:** 008 · **Feeds:** 013 (data pipelines) · **Planning only.**

## Objectives

- Deliver the W10 module: ingestion, normalization, parsing, indexing, pipelines, streaming vs batch, syslog/CEF formats.
- Build the normalization core of the M3 project (runnable check).

## Tasks (topic → work unit)

- [x] **IMP-009-1** Ingestion patterns (agents, collectors) — feature §5. **(Medium)**
- [x] **IMP-009-2** Parsing + normalization to a canonical schema — feature §5/§14. **(High)**
- [x] **IMP-009-3** Indexing + search fundamentals — feature §5. **(Medium)**
- [x] **IMP-009-4** Streaming vs batch pipelines — feature §5. **(Medium)**
- [x] **IMP-009-5** Formats: syslog (RFC 5424) + CEF — feature §5/§14. **(Medium)**
- [x] **IMP-009-6** Exercises + quiz W10 + revision; project increment (normalizer + canonical schema). **(High)**

> All `DONE`.

## Deliverables

- Feature §§1–20; W10 exercise/quiz slice; project `normalize.py` + canonical schema (runnable check).

## Dependencies

```mermaid
flowchart LR
    F008[008 SIEM Fund] --> F009[009 Log Analytics]
    F009 --> F013[013 Data Pipelines]
    F009 --> F014[014 SIEM Integrations]
```

## Constraints

- Advanced; source topics only. Kafka/streaming scale is 012/013; OTel is 010.

## Risks

- **R-schema-drift:** canonical schema reused downstream (M4/M6). Mitigate: define it once here, reference in 013/014/022.

## Weekly execution (daily mapping)

| Day | Focus |
| --- | ----- |
| D1 | Ingestion |
| D2 | Parsing + normalization |
| D3 | Indexing + search |
| D4 | Streaming vs batch |
| D5 | Syslog/CEF |
| D6–7 | Normalizer increment + quiz + revision |

## Acceptance criteria

- All source topics covered + cited; canonical schema defined; normalizer maps ≥2 formats + is tested.

## Validation strategy

- Template conformance; citations to L377–L400; project normalizer `pytest` green.

## Documentation requirements

- §19 refs (RFC 5424 syslog, CEF, OCSF); `index.md` row; project schema doc.

## Testing / review / QA

- Normalizer unit tests (syslog + CEF → canonical); malformed-input handling verified.

## Completion criteria

- W10 feature + slice + normalizer validated. **MET.**

## Future integration considerations

- The canonical schema + normalizer are reused by M4 streaming normalization (013) and M6 unified model (022).
