# Implementation Plan — Feature 012: Kafka

> **Week:** W13 · **Milestone:** M4 Data Platforms · **Target level:** Advanced
> **Feature spec:** `features/feature-012-kafka.md` · **Source:** `learning_plan.md` L460–L477; `init.md` L33,L93,L716
> **Prereqs:** 004 · **Feeds:** 013 (data pipelines) · **Planning only.**
> **Milestone project:** `projects/m4-streaming-normalization/`

## Objectives

- Deliver the W13 module: producers, consumers, topics, partitions, scaling, streaming, event-driven architecture.
- Seed the M4 streaming-normalization project with the event backbone.

## Tasks (topic → work unit)

- [x] **IMP-012-1** Topics + partitions + offsets + ordering — feature §5. **(Medium)**
- [x] **IMP-012-2** Producers (acks, keys, idempotence) — feature §5. **(Medium)**
- [x] **IMP-012-3** Consumers + consumer groups + rebalancing — feature §5. **(Medium)**
- [x] **IMP-012-4** Scaling + partition strategy — feature §12. **(Medium)**
- [x] **IMP-012-5** Event-driven architecture patterns — feature §5. **(Medium)**
- [x] **IMP-012-6** Exercises + quiz W13 + revision; project kickoff (topics + producer/consumer). **(High)**

> All `DONE`.

## Deliverables

- Feature §§1–20; W13 exercise/quiz slice; project topic design + producer/consumer scaffold.

## Dependencies

```mermaid
flowchart LR
    F004[004 DistSys] --> F012[012 Kafka]
    F012 --> F013[013 Data Pipelines]
```

## Constraints

- Advanced; source topics only; OSS Kafka/Redpanda. Transformations/normalization are 013.

## Risks

- **R-delivery:** at-least-once vs exactly-once confusion. Mitigate: pair partitions/keys with idempotency (reused in 013).

## Weekly execution (daily mapping)

| Day | Focus |
| --- | ----- |
| D1 | Topics/partitions/offsets |
| D2 | Producers |
| D3 | Consumers + groups |
| D4 | Scaling + partition strategy |
| D5 | Event-driven patterns |
| D6–7 | Project kickoff + quiz + revision |

## Acceptance criteria

- All source topics covered + cited; partitioning + delivery semantics stated; producer/consumer runs against a local broker.

## Validation strategy

- Template conformance; citations to L460–L477; project produce/consume round-trip works.

## Documentation requirements

- §19 refs (Apache Kafka docs); `index.md` row.

## Testing / review / QA

- Produce→consume integration check; partition-key ordering verified.

## Completion criteria

- W13 feature + slice + project kickoff validated. **MET.**

## Future integration considerations

- Kafka is the async backbone for M4 pipelines (013), M6 scalability (024), and the capstone ingestion path.
