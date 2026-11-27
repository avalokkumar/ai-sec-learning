# Observability Platforms — Monitoring, Alerting, Dashboards, SLOs, and Distributed Tracing

> **Domain:** observability
> **Target level:** Intermediate
> **Source specs:** feature-011 (Week 12) — planning/ai-native-security-platform-engineer/features/feature-011-observability-platforms.md
> **Prerequisites:** [[opentelemetry]], [[telemetry-signals]], [[log-analytics]], [[distributed-systems]]
> **Feeds into:** [[data-pipelines]], M3 project dashboards, M6 unified platform

---

## 1. Introduction

An **observability platform** ingests telemetry (from OTel — [[opentelemetry]]) and turns it into operational insight: **monitor** system health, **alert** on problems, **visualize** via dashboards, and **investigate** with distributed tracing. Observability is the ability to ask arbitrary questions about a system's behavior from its outputs, without shipping new code. This note is the operational layer of the domain — where the signals from [[telemetry-signals]] become SLOs, alerts, dashboards, and root-cause analysis on the Prometheus/LGTM ecosystem.

## 2. Learning objectives

- Map the Prometheus/LGTM ecosystem to the three OTel signals.
- Define **SLIs**, **SLOs**, and **error budgets** for a service.
- Write a symptom-based, SLO-burn alert and explain good vs noisy alerting.
- Build a dashboard using the **RED** and **USE** methods.
- Use distributed tracing to find a latency bottleneck via metric→trace→log drilldown.
- Contrast observability with the [[log-analytics|SIEM]]: overlap and distinction.

## 3. Why this topic exists

You cannot operate the platforms you build — gateways, pipelines, the SIEM, MCP servers — without knowing their health and behavior. Raw signals are inert; observability turns them into **actionable operational insight** and drives on-call. It also complements security monitoring: the same collection layer that answers "is it healthy/fast?" can feed the SIEM that answers "are we under attack?" One pipeline, two intents.

## 4. Industry adoption

The OSS stack: **Prometheus** (metrics + alerting rules), **Tempo**/**Jaeger** (traces), **Loki** (logs), **Grafana** (dashboards + unified alerting), **Alertmanager** (alert routing/dedup). Grafana's **LGTM** stack (Loki, Grafana, Tempo, Mimir) is the common OSS assembly. Commercial equivalents: Datadog, Grafana Cloud, Honeycomb, New Relic. **OTel is the common feed** across all of them.

## 5. Architecture overview

OTel signals fan out to purpose-built backends, Grafana unifies them for humans, and Alertmanager routes urgency to on-call.

```mermaid
flowchart TD
    OTEL[OTel Collector] --> PROM[Prometheus / Mimir<br/>metrics]
    OTEL --> TEMPO[Tempo / Jaeger<br/>traces]
    OTEL --> LOKI[Loki<br/>logs]
    PROM -->|alerting rules fire| AM[Alertmanager]
    AM --> PAGE[pager / chat / ticket]
    PROM --> GRAF[Grafana<br/>dashboards + unified alerts]
    TEMPO --> GRAF
    LOKI --> GRAF
    GRAF --> SRE[On-call / SRE]
    GRAF -. metric→trace→log drilldown .-> TEMPO
```

**Prose:** Prometheus evaluates alerting rules and hands firing alerts to Alertmanager, which dedups, groups, silences, and routes them. Grafana queries all three backends and lets an operator pivot from a metric panel to an exemplar trace to the correlated logs — the correlation payoff from [[telemetry-signals]].

## 6. Core concepts

### 6.1 The pillars, operationalized

- **Metrics + monitoring** — time series + alert rules in Prometheus/Mimir (pull-based, dimensional labels, PromQL).
- **Logs** — searchable operational logs in Loki (LogQL); complements SIEM security logs.
- **Traces** — request flow + per-span latency in Tempo/Jaeger.
- **Dashboards** — Grafana panels unifying all three, with drilldown between them.

### 6.2 SLIs / SLOs / error budgets

- **SLI** (indicator) — a measured signal, e.g. request **success rate** or **p99 latency**.
- **SLO** (objective) — a target for an SLI, e.g. **99.9% success over 30 days**.
- **Error budget** — the allowed failure: **1 − SLO** (0.1% over 30 days). Spend it on change velocity; **freeze** risky releases when it's exhausted.

Error budgets convert reliability into a currency that gates release speed — an SRE practice from the Google SRE book.

### 6.3 Alerting quality

Alert on **symptoms** (user-facing SLO burn), not every underlying cause. Good alerts are **actionable, urgent, and rare**; noisy alerts cause fatigue and get ignored. Use **multi-window, multi-burn-rate** alerts for SLOs: a fast-burn window pages immediately for severe burn, a slow-burn window tickets for gradual erosion.

### 6.4 Dashboard methods

- **RED** (request-driven services) — **R**ate, **E**rrors, **D**uration.
- **USE** (resources) — **U**tilization, **S**aturation, **E**rrors.
- Design each dashboard to answer a **question** ("is the API healthy?"), not to dump every metric.

### 6.5 Performance analysis + distributed tracing

Use traces to find the slow span across services (tail latency — [[distributed-systems]]). The RCA path is the OTel correlation payoff: a **latency spike (metric)** → **exemplar trace** → **logs by `trace_id`**. Distributed tracing shows exactly which hop (DB call, downstream service) owns the latency.

### 6.6 Observability vs SIEM

| | Observability | SIEM |
| - | ------------- | ---- |
| Audience | SRE / dev | SOC / security |
| Question | Is it healthy / fast? | Are we under attack? |
| Data | metrics / traces / op-logs | security events / logs |
| Analytics | SLOs, RED/USE, RCA | detection rules, correlation, threat hunting |

They **overlap on data + pipeline** — the same OTel/log collection layer ([[opentelemetry]]) can feed both — but differ in **intent and analytics**. Your platform often serves both from one collection layer without duplicating ungoverned data.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| SLI | Service Level Indicator — a measured reliability signal |
| SLO | Service Level Objective — target for an SLI over a window |
| Error budget | Allowed failure = 1 − SLO; gates release velocity |
| Burn rate | How fast an SLO's error budget is being consumed |
| RED | Rate, Errors, Duration (service dashboards) |
| USE | Utilization, Saturation, Errors (resource dashboards) |
| PromQL / LogQL | Prometheus / Loki query languages |
| Recording rule | Precomputed PromQL series for cheap dashboards |
| Alerting rule | PromQL expression that fires an alert when true |
| Alertmanager | Dedups, groups, silences, and routes alerts |
| Exemplar | Sample trace ID on a metric point → jump to a trace |
| Cardinality | Distinct label-value combinations (cost driver) |

## 8. Dependencies

```mermaid
flowchart LR
    OT[[opentelemetry]] --> OP[observability-platforms]
    TS[[telemetry-signals]] --> OP
    LA[[log-analytics]] --> OP
    DS[[distributed-systems]] --> OP
    OP --> DP[[data-pipelines]]
    OP --> PROJ([M3 project dashboards])
    OP --> M6([M6 unified platform])
```

- **Builds on:** [[opentelemetry]] (the feed), [[telemetry-signals]] (the data model — you can't read a dashboard without knowing what a metric/trace is), [[log-analytics]] (op-logs vs security logs; shared pipeline), [[distributed-systems]] (tail latency, partial failure).
- **Depended on by:** [[data-pipelines]], the M3 project dashboards, and observability as a capability in the M6 unified platform.

## 9. Design principles

- **Alert on SLOs/symptoms; dashboard the causes.**
- **Correlate signals** via `trace_id` and Resource attributes (`service.name`, `env`) for fast RCA.
- **Standardize** dashboards and alerts as platform defaults (golden-path template).
- **Keep cardinality sane** ([[telemetry-signals]]) — it drives both cost and query performance.
- **Attach runbooks** to alerts so a page is immediately actionable.

## 10. Real-world examples

- **Grafana + Prometheus + Tempo + Loki** unified dashboard with metric→trace→log drilldown.
- **Alertmanager** routing an SLO burn-rate alert to on-call, deduped and grouped by service.
- **RED dashboard** for the M1 Incidents API behind the M2 gateway, plus a `USE` dashboard for the nodes.
- **Multi-burn-rate SLO alert** paging on a 2%/1h fast burn and ticketing on a slow 5%/6h erosion.

## 11. Best practices

- RED for services, USE for resources; keep labels consistent (`service.name`, `env`).
- **Multi-window, multi-burn-rate** SLO alerts; **page** on urgency, **ticket** on the rest.
- Use **exemplars** to link metric panels to traces.
- Attach **runbooks** to every alert.
- Use **recording rules** for heavy/repeated queries so dashboards don't overload the TSDB.
- Set **retention/cost tiers per signal** — traces sampled, metrics downsampled, logs level-filtered.

## 12. Security considerations

- Dashboards and traces expose **topology and possibly PII** → access control + redaction upstream ([[opentelemetry]]).
- Observability logs may overlap **security logs** → don't duplicate ungoverned copies; feed the SIEM via the shared pipeline ([[log-analytics]]).
- **Alerting channels are an abuse surface** (alert spoofing, injection into chat) → authenticate senders and receivers.
- Query interfaces (Grafana, Prometheus) are sensitive data access points → authn/authz, audit.

## 13. Performance considerations

- **Metric cardinality + retention drive cost** — use recording rules and downsampling; bound label values ([[telemetry-signals]]).
- **Tail-sample traces** ([[opentelemetry]]) to keep signal at low volume.
- **Heavy dashboard queries can overload the TSDB** — precompute with recording rules.
- Balance retention: full-fidelity recent data, downsampled/rolled-up history.

## 14. Common mistakes

- Alerting on **causes** (every CPU blip) instead of user-facing **symptoms** → alert fatigue.
- Single-window threshold alerts that fire constantly with no user impact.
- Dashboards that dump every metric instead of answering one question.
- Unbounded metric labels → cardinality explosion, TSDB OOM, slow queries.
- No runbook on an alert → on-call gets paged with nothing to do.
- Duplicating logs into both observability and SIEM ungoverned instead of one governed pipeline.
- Skipping recording rules → expensive panels hammer Prometheus.

## 15. Practical implementations

**Prometheus alerting rule — symptom-based SLO burn:**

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
        annotations:
          summary: "incidents-api 5xx > 2% (SLO burn)"
          runbook: "https://runbooks/incidents-api/high-error-rate"
```

**Grafana RED dashboard — panel targets (PromQL):**

```text
Rate:     sum(rate(http_server_requests_total{service="incidents-api"}[1m]))
Errors:   sum(rate(http_server_requests_total{service="incidents-api",status=~"5.."}[1m]))
Duration: histogram_quantile(0.99,
            sum by (le) (rate(http_server_request_duration_seconds_bucket{service="incidents-api"}[5m])))
```

**LogQL correlated to a trace (Loki) — the metric→trace→log payoff:**

```text
{service="incidents-api"} | json | trace_id="4bf92f3577b34da6a3ce929d0e0e4736"
```

**Recording rule — precompute a heavy panel:**

```yaml
groups:
  - name: incidents-api-recording
    rules:
      - record: job:http_request_error_ratio:rate5m
        expr: |
          sum(rate(http_server_requests_total{status=~"5..",service="incidents-api"}[5m]))
            / sum(rate(http_server_requests_total{service="incidents-api"}[5m]))
```

## 16. Hands-on exercises

Source drills: `planning/ai-native-security-platform-engineer/exercises/m3-siem-observability.md` (E12–E14).

Micro-drills:

1. Stand up Grafana + Prometheus + Tempo + Loki (docker-compose) fed by the OTel Collector ([[opentelemetry]]).
2. Build a RED dashboard for the M1 API; define one SLO + a burn-rate alert with a runbook link.
3. Trigger a latency issue and use metric→trace→log drilldown to find the cause; write it up.
4. Convert the two heaviest dashboard panels to recording rules and confirm the load drop.
5. Contrast one observability log and one SIEM security event from the same pipeline — same data, different intent.

## 17. Revision notes

- Pillars → tools: metrics = **Prometheus**, traces = **Tempo/Jaeger**, logs = **Loki**, viz = **Grafana**; **OTel feeds all**.
- **SLI** (measure) → **SLO** (target over window) → **error budget** (1 − SLO) gates release velocity.
- **Alert on SLOs/symptoms; dashboard the causes**; multi-window multi-burn-rate; page vs ticket.
- **RED** (services: Rate/Errors/Duration) / **USE** (resources: Utilization/Saturation/Errors).
- RCA path: **metric spike → exemplar trace → logs by `trace_id`**.
- **Observability** (health/speed) vs **SIEM** (attacks): shared pipeline, different intent + analytics.
- Control cost: cardinality, tail-sampling, recording rules, retention tiers.

## 18. Interview questions

1. Map the three pillars to concrete OSS tools and to the OTel signals that feed them.
2. SLI vs SLO vs error budget — give a concrete example and explain how the budget gates releases.
3. What makes an alert good vs noisy? Contrast symptom vs cause alerting.
4. RED vs USE — when do you use each?
5. Walk from a latency alert to a root cause using traces + logs.
6. Observability vs SIEM — overlap and distinction; can one pipeline serve both?
7. How do you control observability cost (cardinality, sampling, recording rules, retention)?
8. Why multi-window multi-burn-rate alerting instead of a single threshold?

## 19. References (official)

- Prometheus docs — <https://prometheus.io/docs/>
- Prometheus alerting rules — <https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/>
- Alertmanager — <https://prometheus.io/docs/alerting/latest/alertmanager/>
- Grafana docs — <https://grafana.com/docs/grafana/latest/>
- Grafana Tempo — <https://grafana.com/docs/tempo/latest/>
- Grafana Loki — <https://grafana.com/docs/loki/latest/>
- Jaeger — <https://www.jaegertracing.io/docs/>
- Google SRE — Service Level Objectives — <https://sre.google/sre-book/service-level-objectives/>
- Google SRE Workbook — Alerting on SLOs — <https://sre.google/workbook/alerting-on-slos/>

## 20. Completion criteria

- [ ] Map the LGTM/Prometheus ecosystem to the three OTel signals.
- [ ] Define SLIs/SLOs/error budgets for a service and explain budget-gated velocity.
- [ ] Write a symptom-based SLO-burn alert and explain good vs noisy alerting.
- [ ] Build a RED dashboard (and a USE dashboard) for the M1 API.
- [ ] Use metric→trace→log drilldown to find a latency bottleneck.
- [ ] Contrast observability and SIEM, including the shared pipeline.
- [ ] Control cost with recording rules, tail-sampling, and retention tiers.
