# Architecture — M3 Log Pipeline + Observability

## Data flow

```mermaid
flowchart TD
    subgraph Sources
      SY[syslog] 
      AJ[app JSON logs]
      API[M1 Incidents API OTLP]
    end
    SY & AJ --> VEC[Vector/Fluent Bit parse+normalize]
    API --> OTEL[OTel Collector]
    VEC --> KRAW[(Kafka logs.raw)] --> NORM[normalize -> canonical] --> KNORM[(Kafka logs.normalized)]
    NORM -->|parse fail| DLQ[(Kafka logs.dlq)]
    KNORM --> IDX[OpenSearch/Loki search]
    OTEL --> TEMPO[Tempo traces]
    OTEL --> PROM[Prometheus metrics]
    OTEL --> LOKI[Loki logs] & KLOG[(Kafka otel.logs -> SIEM path)]
    IDX & TEMPO & PROM & LOKI --> GRAF[Grafana dashboards + alerts]
```

## Decisions (fill in as you build)

| Decision | Options | Choice | Why |
| -------- | ------- | ------ | --- |
| Collector | Vector / Fluent Bit / OTel | TODO | |
| Search store | OpenSearch / Elastic / Loki | TODO | full-text vs label-based cost |
| Normalizer placement | in collector (VRL) / separate service (`src/normalize.py`) | TODO | |
| Sampling | head / tail | tail (keep errors) | signal at low volume |

## Delivery + reliability (feature-004/009)

- Kafka buffers spikes + enables replay; consumers commit offsets after successful processing.
- Processing is **idempotent** keyed on an event id → at-least-once ≈ effectively-once.
- Unparseable → DLQ (never dropped); parse-failure rate is a monitored metric.

## Security (feature-003/010)

- Redact `Authorization`/tokens/PII in the pipeline before storage.
- One collection layer can feed both observability (Loki/Prom/Tempo) and SIEM (Kafka→index);
  security data gets stricter access + retention.

## Ponytail notes

- `ponytail:` single-node Kafka/OpenSearch in compose — ceiling: no HA/throughput realism; upgrade: multi-broker + sharded index.
- `ponytail:` `normalize.py` timestamp parser handles ISO+epoch only — ceiling: BSD syslog dates; upgrade: grok/dateparser in collector.
