# Feature 011 — Observability Platforms: Metrics, Monitoring, Alerting, Dashboards, Tracing (Week 12)

> **Milestone:** M3 SIEM & Observability · **Week:** 12 · **Source:** `docs/learning_plan.md` L431–L453; depth from `docs/init.md` L489–L501, L899.
> **Week level (source):** **Intermediate** (`learning_plan.md` L437–L439). Target: *understand observability ecosystems* (L453).

---

## Title & Objectives

**Title:** From telemetry to insight — assembling metrics, monitoring, alerting, dashboards, and tracing into an observability ecosystem.

**Objectives:**

- Understand how observability backends turn OTel signals into monitoring, alerting, and dashboards.
- Reason about SLIs/SLOs, alerting quality, and performance analysis.
- See how observability complements the SIEM (operational vs security telemetry, shared pipeline).

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Map the LGTM/Prometheus ecosystem to the three OTel signals |
| C2 | Define SLIs/SLOs + error budgets for a service |
| C3 | Write a metric-based alert rule + explain good vs noisy alerting |
| C4 | Build a dashboard (RED/USE method) for the M1 API |
| C5 | Use distributed tracing to find a latency bottleneck |
| C6 | Contrast observability vs SIEM (overlap + distinction) |

## Dependencies

- **Prereq:** feature-010 (OTel signals feed these platforms), feature-009 (logs), feature-004 (tail latency, distributed systems).
- **Feeds:** M3 project dashboards, M6 unified platform (observability as a platform capability), operating everything in M4–M6.

```mermaid
flowchart LR
    F010[OpenTelemetry] --> F011[Observability Platforms]
    F009[Log Analytics] --> F011
    F011 --> PROJ[M3 project dashboards]
    F011 --> W23[M6 Unified Platform]
```

## Concepts covered (from `learning_plan.md` L443–L448)

Metrics · Monitoring · Alerting · Dashboards · Performance analysis · Distributed tracing. (Tools `init.md` L493–L501: Prometheus, Tempo, Loki, Grafana, Jaeger.)

---

## 1. Introduction

An **observability platform** ingests telemetry (from OTel — feature-010) and lets you **monitor** system health, **alert** on problems, **visualize** via dashboards, and **investigate** with distributed tracing. Observability = the ability to ask arbitrary questions about your system's behavior from its outputs, without shipping new code.

## 2. Why this topic exists

You can't operate the platforms you build (gateways, pipelines, SIEM, MCP servers) without knowing their health + behavior. Observability turns raw signals into **actionable operational insight**. It's a stated outcome — *work with OpenTelemetry & reason about observability* (`init.md` L1028, L1031) — and a platform capability (feature-006).

## 3. Historical background

- **Monitoring (Nagios, 2000s)** — check-based, host-centric.
- **Metrics + TSDB (Prometheus, 2012)** — pull-based, label-based dimensional metrics.
- **Tracing (Zipkin/Jaeger, 2010s)** — distributed request tracing.
- **"Observability" (2018+)** — three pillars + high-cardinality exploration; Grafana LGTM stack.
- **SRE practice** — SLIs/SLOs/error budgets (Google SRE book).

## 4. Industry adoption

OSS stack (`init.md` L493–L501): **Prometheus** (metrics), **Tempo/Jaeger** (traces), **Loki** (logs), **Grafana** (dashboards/alerting). Commercial: Datadog, Grafana Cloud, Honeycomb, New Relic. OTel is the common feed.

## 5. Core concepts

### 5.1 The pillars, operationalized

- **Metrics + monitoring:** time series + alert rules (Prometheus/Mimir).
- **Logs:** searchable operational logs (Loki) — complements SIEM security logs.
- **Traces:** request flow + latency breakdown (Tempo/Jaeger).
- **Dashboards:** Grafana panels unifying all three.

### 5.2 SLIs / SLOs / error budgets

- **SLI** (indicator): a measured signal (e.g., request success rate, p99 latency).
- **SLO** (objective): target for an SLI (e.g., 99.9% success over 30 days).
- **Error budget:** allowed failure (1 − SLO); spend it on change velocity, freeze when exhausted.

### 5.3 Alerting quality

Alert on **symptoms** (user-facing SLO burn) not every cause; avoid noise/fatigue. Good alerts are actionable, urgent, and rare. Use multi-window burn-rate alerts for SLOs.

### 5.4 Dashboard methods

- **RED** (request-driven services): Rate, Errors, Duration.
- **USE** (resources): Utilization, Saturation, Errors.
- Design dashboards for a question ("is the API healthy?"), not a dump of every metric.

### 5.5 Performance analysis + distributed tracing

Use traces to find the slow span across services (feature-004 tail latency); correlate a latency spike (metric) → exemplar trace → logs by trace ID. This is the OTel correlation payoff.

### 5.6 Observability vs SIEM

| | Observability | SIEM |
| - | ------------- | ---- |
| Audience | SRE/dev | SOC/security |
| Question | Is it healthy/fast? | Are we under attack? |
| Data | metrics/traces/op-logs | security events/logs |
| Shared | **same OTel/log pipeline can feed both** (feature-010) | |

They overlap on data + pipeline; differ in intent + analytics. Your platform often feeds both from one collection layer.

## 6. Architecture — LGTM + Prometheus fed by OTel

```mermaid
flowchart TD
    OTEL[OTel Collector] --> PROM[Prometheus/Mimir metrics]
    OTEL --> TEMPO[Tempo/Jaeger traces]
    OTEL --> LOKI[Loki logs]
    PROM --> ALERT[Alertmanager -> pager/chat]
    PROM & TEMPO & LOKI --> GRAF[Grafana dashboards + alerts]
    GRAF --> SRE[On-call / SRE]
```

## 7. Components

Prometheus/Mimir · Alertmanager · Tempo/Jaeger · Loki · Grafana · exemplars · recording/alerting rules · SLO tooling (e.g., Sloth/Pyrra).

## 8. Workflows

- **Set SLOs:** pick SLIs → define SLOs → wire burn-rate alerts.
- **Build dashboards:** RED for the API, USE for nodes.
- **On-call:** alert fires → dashboard → trace → logs → root cause (feeds systematic debugging).
- **Post-incident:** review error-budget burn; tune alerts.

## 9. Design principles

- **Alert on SLOs/symptoms**, dashboard the causes.
- **Correlate signals** (trace ID/service attributes) for fast RCA.
- **Standardize** dashboards/alerts as platform defaults (feature-006 golden path).
- **Keep cardinality sane** (feature-010).

## 10. Best practices

- RED/USE dashboards; consistent labels (`service.name`, `env`).
- Multi-window, multi-burn-rate SLO alerts; page on urgency, ticket on the rest.
- Exemplars linking metrics → traces.
- Runbooks attached to alerts.
- Retention/cost tiers per signal (traces sampled, metrics downsampled).

## 11. Security considerations

- Dashboards/traces expose topology + possibly PII → access control + redaction (feature-010).
- Observability logs may overlap security logs → don't duplicate ungoverned; feed SIEM via the pipeline.
- Alerting channels are an attack/abuse surface (alert spoofing) → authenticate.

## 12. Performance considerations

- Metric cardinality + retention drive cost; use recording rules + downsampling.
- Tail-sample traces (feature-010) to keep signal at low volume.
- Dashboard queries can overload TSDB — use recording rules for heavy panels.

## 13. Real-world examples

- **Grafana + Prometheus + Tempo + Loki** unified dashboard with metric→trace→log drilldown.
- **Alertmanager** routing SLO burn alerts to on-call.
- **RED dashboard** for the M1 Incidents API behind the M2 gateway.

## 14. Practical implementations

**Prometheus alert rule (symptom-based, SLO burn):**

```yaml
groups:
  - name: incidents-api-slo
    rules:
      - alert: HighErrorRate
        expr: |
          sum(rate(http_server_requests_total{status=~"5..",service="incidents-api"}[5m]))
            / sum(rate(http_server_requests_total{service="incidents-api"}[5m])) > 0.02
        for: 10m
        labels: { severity: page }
        annotations: { summary: "incidents-api 5xx > 2% (SLO burn)" }
```

**Grafana dashboard (RED) as code — panel targets (PromQL):**

```text
Rate:     sum(rate(http_server_requests_total{service="incidents-api"}[1m]))
Errors:   sum(rate(http_server_requests_total{service="incidents-api",status=~"5.."}[1m]))
Duration: histogram_quantile(0.99, sum by (le) (rate(http_server_request_duration_seconds_bucket{service="incidents-api"}[5m])))
```

**LogQL correlated to a trace:**

```text
{service="incidents-api"} | json | trace_id="4bf92f3577b34da6a3ce929d0e0e4736"
```

## 15. Interview questions

1. Three pillars — how do they answer different questions?
2. SLI vs SLO vs error budget — give a concrete example.
3. What makes an alert good vs noisy? Symptom vs cause alerting.
4. RED vs USE — when each?
5. How do you go from a latency alert to a root cause using traces + logs?
6. Observability vs SIEM — overlap and distinction; can one pipeline serve both?
7. How do you control observability cost (cardinality, sampling, retention)?

## 16. Quiz questions (answers in `quizzes/m3-siem-observability-answers.md`)

- **(F · MCQ)** Which tool stores metrics? (a)Loki (b)Tempo (c)Prometheus (d)Jaeger
- **(I · MCQ)** RED method stands for… (a)Rate/Errors/Duration (b)Reliability/Errors/Data (c)Rate/Events/Delay (d)none
- **(I · Conceptual)** Explain error budgets and how they gate release velocity.
- **(A · Scenario)** Design SLIs/SLOs + alerts + a RED dashboard for the M1 API behind the M2 gateway.
- **(I · Debugging)** An alert fires constantly but nothing is user-impacting. Diagnose the alerting design flaw.

## 17. Exercises (see `exercises/m3-siem-observability.md` E12–E14)

1. Stand up Grafana + Prometheus + Tempo + Loki (docker-compose) fed by the OTel Collector.
2. Build a RED dashboard for the M1 API; define one SLO + a burn-rate alert.
3. Trigger a latency issue; use metric→trace→log drilldown to find the cause; write it up.

## 18. Milestone exercises (M3 project)

- Add dashboards + alerts to the log-pipeline project; document metric→trace→log correlation.

## 19. References (official)

- **Prometheus docs** — <https://prometheus.io/docs/>
- **Grafana docs** — <https://grafana.com/docs/grafana/latest/>
- **Grafana Tempo** — <https://grafana.com/docs/tempo/latest/>
- **Grafana Loki** — <https://grafana.com/docs/loki/latest/>
- **Jaeger** — <https://www.jaegertracing.io/docs/>
- **Google SRE — SLOs** — <https://sre.google/sre-book/service-level-objectives/>

## 20. Revision notes (also `revisions/m3.md`)

- Pillars → tools: metrics=Prometheus, traces=Tempo/Jaeger, logs=Loki, viz=Grafana; OTel feeds all.
- SLI (measure) → SLO (target) → error budget (1−SLO) gates velocity.
- Alert on SLOs/symptoms; dashboard the causes; RED (services) / USE (resources).
- RCA path: metric spike → exemplar trace → logs by trace ID.
- Observability (health/speed) vs SIEM (attacks); shared pipeline, different intent.
- Control cost: cardinality, tail-sampling, recording rules, retention tiers.

---

## Recommended target level

**Intermediate** (`learning_plan.md` L439; note `init.md` L899 lists Observability Advanced overall — the *ecosystem understanding* this week is Intermediate, with OTel depth carried by feature-010). Focus on assembling + operating the ecosystem, not mastering every backend's internals.

## Completion criteria (Week 12)

- [ ] C1–C6 met.
- [ ] Exercises E12–E14 pass.
- [ ] Week-12 quiz ≥ 80%.
- [ ] Dashboards + SLO alert + metric→trace→log drilldown demonstrated.
- [ ] **M3 milestone gate:** complete the M3 project + assessment (`assessments/m3-siem-observability.md`).
