# Implementation Plan — Feature 010: OpenTelemetry

> **Week:** W11 · **Milestone:** M3 SIEM & Observability · **Target level:** Advanced
> **Feature spec:** `features/feature-010-opentelemetry.md` · **Source:** `learning_plan.md` L404–L427; `init.md` L457–L501,L861–L872
> **Prereqs:** 009 · **Feeds:** 011, 014 · **Planning only.**

## Objectives

- Deliver the W11 module: logs/metrics/traces (three signals), semantic conventions, OTLP, the Collector, instrumentation.
- Instrument the M3 project so the pipeline emits traces/metrics.

## Tasks (topic → work unit)

- [x] **IMP-010-1** Three signals: logs, metrics, traces — feature §5. **(Medium)**
- [x] **IMP-010-2** Semantic conventions — feature §5. **(Medium)**
- [x] **IMP-010-3** OTLP protocol — feature §5. **(Medium)**
- [x] **IMP-010-4** Collector (receivers/processors/exporters) — feature §6. **(Medium)**
- [x] **IMP-010-5** Instrumentation (auto + manual) — feature §14. **(Medium)**
- [x] **IMP-010-6** Exercises + quiz W11 + revision; project increment (instrument pipeline). **(Medium)**

> All `DONE`.

## Deliverables

- Feature §§1–20; W11 exercise/quiz slice; Collector config + instrumented pipeline.

## Dependencies

```mermaid
flowchart LR
    F009[009 Log Analytics] --> F010[010 OTel]
    F010 --> F011[011 Obs Platforms]
    F010 --> F014[014 SIEM Integrations]
```

## Constraints

- Advanced; source topics only. Dashboards/SLOs/alerting are 011.

## Risks

- **R-overlap:** logs overlap with 009. Mitigate: 010 = OTel signal model + Collector, not SIEM parsing.

## Weekly execution (daily mapping)

| Day | Focus |
| --- | ----- |
| D1 | Signals model |
| D2 | Semantic conventions |
| D3 | OTLP |
| D4 | Collector pipeline |
| D5 | Instrumentation |
| D6–7 | Instrument project + quiz + revision |

## Acceptance criteria

- All source topics covered + cited; Collector receives→processes→exports; pipeline emits traces + metrics.

## Validation strategy

- Template conformance; citations to L404–L427; Collector config valid; spans visible in a backend.

## Documentation requirements

- §19 refs (OpenTelemetry spec, semconv, OTLP); `index.md` row.

## Testing / review / QA

- Collector config validated; instrumentation emits expected spans; review vs checklist.

## Completion criteria

- W11 feature + slice + instrumentation validated. **MET.**

## Future integration considerations

- OTel is the cross-cutting observability capability for M6 unified platform (023) and architecture SLOs (024).
