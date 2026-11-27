# Feature 014 — SIEM Integrations: Syslog, Security/Cloud/K8s/Audit Logs, OpenTelemetry Integrations (Week 15)

> **Milestone:** M4 Data Platforms · **Week:** 15 · **Source:** `docs/learning_plan.md` L502–L519; depth from `docs/init.md` L393–L418,L826–L841,L861–L872.
> **Week level (source):** **Intermediate** (`learning_plan.md` L508–L510).

---

## Title & Objectives

**Title:** Wiring the real sources — integrating syslog, cloud, Kubernetes, audit, and OpenTelemetry data into the SIEM.

**Objectives:**

- Integrate the major real-world log sources into the pipeline (syslog, security, cloud, K8s, audit, OTel).
- Apply source-specific parsing + normalization to the canonical schema at scale.
- Consolidate M3 (SIEM/logs/OTel) + M4 (Kafka/pipelines) into working end-to-end integrations.

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Integrate a syslog source (RFC 5424) → canonical |
| C2 | Integrate a cloud audit source (e.g., CloudTrail-shaped JSON) → canonical |
| C3 | Integrate K8s audit + container logs → canonical |
| C4 | Integrate an OTel logs pipeline → SIEM sink |
| C5 | Handle multi-source field conflicts via normalization |
| C6 | Explain onboarding a new source as a repeatable golden path |

## Dependencies

- **Prereq:** feature-009 (log formats), feature-010 (OTel), feature-012 (Kafka), feature-013 (pipelines), feature-005 (K8s logs).
- **Feeds:** M5 SIEM MCP (queries the integrated data), M6 unified platform + API standardization.

```mermaid
flowchart LR
    F009 & F010 & F012 & F013 --> F014[SIEM Integrations]
    F014 --> M5[M5 SIEM MCP]
    F014 --> M6[M6 Unified Platform]
```

## Concepts covered (from `learning_plan.md` L514–L519)

Syslog · Security logs · Cloud logs · Kubernetes logs · Audit logs · OpenTelemetry integrations. (Plus `init.md` L396–L417 source list; L826–L841 syslog RFCs; L861–L872 OTLP/semconv.)

---

## 1. Introduction

**SIEM integrations** are the concrete connectors + parsers + normalization mappings that bring real sources — syslog, cloud provider logs, Kubernetes logs, audit trails, and OpenTelemetry — into the pipeline you built in M3/M4. This is the "onboard a source" work multiplied across the messy real world, and it's a core success criterion: *understand and normalize logs from multiple security and observability systems* (`init.md` L1026).

## 2. Why this topic exists

Every source has a different transport, format, and field vocabulary. Integrations are where normalization theory meets reality. Doing them as a **repeatable golden path** (feature-006) rather than one-off scripts is what makes a platform. The full source list is enumerated in `init.md` L404–L417.

## 3. Historical background

- **Syslog (RFC 3164 → 5424)** — the original integration standard.
- **Vendor formats (CEF/LEEF)** for security appliances.
- **Cloud-native logs (CloudTrail 2013+, Azure Activity, GCP Audit)** — JSON APIs/streams.
- **K8s audit + container logs** — structured JSON via API server + stdout.
- **OpenTelemetry logs** — the converging standard (feature-010).

## 4. Industry adoption

Collectors/connectors: Fluent Bit, Vector, OTel Collector, Kafka Connect, vendor forwarders (`init.md` L441–L449). Each SIEM ships source connectors; the platform skill is normalizing them uniformly.

## 5. Core concepts

### 5.1 Syslog integration

RFC 5424 structured header (priority, timestamp, host, app, procid, msgid, structured-data) + message. Transport: TLS (RFC 5425) preferred, UDP (RFC 5426) lossy. Parse header + message body → canonical.

### 5.2 Security logs

Auth systems (Okta/AD), firewalls, EDR, WAF, IDS/IPS. Often CEF/LEEF or vendor JSON. High value for detections (feature-008). Map actor/action/outcome/target to canonical.

### 5.3 Cloud logs

- **AWS:** CloudTrail (API audit), VPC Flow, GuardDuty, CloudWatch.
- **Azure:** Activity/Sign-in/Audit logs.
- **GCP:** Cloud Audit Logs.
Usually JSON via provider streaming (Kinesis/EventHub/PubSub) → your pipeline. Normalize identity/resource/action.

### 5.4 Kubernetes logs

- **Audit logs:** API server actions (who did what to which object).
- **Container/pod logs:** stdout/stderr via Fluent Bit/OTel.
- **Events:** cluster state changes.
Enrich with pod/namespace/labels (feature-005).

### 5.5 Audit logs

OS audit (auditd), DB audit, app audit trails. Critical for compliance + forensics; immutable retention; normalize actor/action/object/outcome.

### 5.6 OpenTelemetry integrations

OTel Collector as a universal receiver (OTLP, syslog, filelog, Prometheus) → processors (redact/normalize) → Kafka/SIEM exporter (feature-010). Increasingly the single integration point that replaces many agents.

### 5.7 Multi-source normalization + conflicts

Different sources name the same thing differently (`user`, `username`, `actor.name`, `subject`). Normalization mapping resolves to one canonical field. Preserve source-specific fields under a namespace; don't lose fidelity.

## 6. Architecture — many sources, one canonical stream

```mermaid
flowchart TD
    SYS[Syslog appliances] --> COL[Collectors: Fluent Bit/Vector/OTel]
    SEC[Security tools CEF/LEEF/JSON] --> COL
    CLOUD[AWS/Azure/GCP audit] --> COL
    K8S[K8s audit + pod logs] --> COL
    AUD[auditd/DB audit] --> COL
    OTELS[OTel-instrumented apps] --> COL
    COL --> K[(Kafka logs.raw)] --> NORM[per-source parse + canonical map + enrich + redact]
    NORM --> KN[(Kafka logs.normalized)] --> SIEM[SIEM index + correlation]
    NORM -.fail.-> DLQ[(logs.dlq)]
```

## 7. Components

Source connectors · syslog/filelog/OTLP receivers · CEF/LEEF/JSON parsers · canonical mappers per source · enrichment · Kafka · SIEM sink · DLQ · a source-onboarding template (golden path).

## 8. Workflows

- **Onboard a source (golden path):** identify format/transport → deploy collector → write parser → map to canonical → validate coverage + conflicts → enrich → route → monitor parse-fail/lag.
- **Handle format drift:** vendor changes payload → versioned parser + tests + replay.
- **Audit/compliance:** ensure immutable retention + access logging for audit sources.

## 9. Design principles

- **One canonical schema**, per-source mappers (feature-008/013).
- **Preserve raw + source fields** (forensics) alongside normalized.
- **Repeatable onboarding** (template, not snowflakes) — platform thinking (feature-006).
- **Secure transport** (TLS syslog, authenticated collectors).

## 10. Best practices

- Test parsers against real sample corpora in CI; version them.
- Namespace source-specific fields (e.g., `aws.*`, `k8s.*`) under the canonical event.
- Monitor per-source parse-fail rate + volume; alert on drift/gaps (evasion — feature-008).
- Redact secrets/PII per source (cloud logs often contain ARNs/emails).
- Normalize timestamps to UTC; reconcile source vs ingest time.

## 11. Security considerations

- Log injection/spoofing: authenticate + validate sources (feature-008).
- Sensitive data varies by source (cloud creds, PII) → source-aware redaction.
- Audit sources must be tamper-evident + access-controlled.
- Least-privilege credentials for pulling cloud logs.

## 12. Performance considerations

- Cloud log volume is huge → filter/sample at collection (feature-013).
- Per-source parsers can be hot paths → keep them efficient; precompile regex.
- Partition Kafka by source or key for parallelism (feature-012).

## 13. Real-world examples

- CloudTrail → Kinesis → Kafka → normalizer → SIEM.
- K8s audit webhook → Fluent Bit → Kafka → canonical → SIEM.
- OTel Collector filelog receiver → redact → Kafka exporter → SIEM.

## 14. Practical implementations

**OTel Collector: syslog + filelog → redact → Kafka (SIEM) — conceptual:**

```yaml
receivers:
  syslog: { tcp: { listen_address: "0.0.0.0:5514" }, protocol: rfc5424 }
  filelog: { include: ["/var/log/containers/*.log"] }   # K8s pod logs
processors:
  transform/normalize:
    log_statements:
      - context: log
        statements:
          - set(attributes["event.category"], "authentication") where IsMatch(body, "Failed password")
          - delete_key(attributes, "authorization")        # redact
  batch: {}
exporters:
  kafka: { brokers: ["kafka:9092"], topic: "logs.raw" }
service:
  pipelines:
    logs: { receivers: [syslog, filelog], processors: [transform/normalize, batch], exporters: [kafka] }
```

**Per-source canonical mapping (Python, extends M3 normalizer):**

```python
SOURCE_MAPS = {
    "cloudtrail": {"userIdentity.userName": "user.name", "sourceIPAddress": "source.ip",
                   "eventName": "event.action", "errorCode": "event.outcome"},
    "k8s_audit":  {"user.username": "user.name", "sourceIPs[0]": "source.ip",
                   "verb": "event.action", "responseStatus.code": "event.outcome"},
    "okta":       {"actor.alternateId": "user.name", "client.ipAddress": "source.ip",
                   "eventType": "event.action", "outcome.result": "event.outcome"},
}
# Each mapper feeds the same to_canonical() sink (feature-013), resolving field conflicts.
```

## 15. Interview questions

1. Walk through onboarding a new log source end to end.
2. How do you normalize conflicting field names across sources without losing fidelity?
3. Syslog RFC 5424 structure + secure transport options?
4. What's distinctive about cloud vs K8s vs audit logs for integration?
5. How does OTel simplify integrations vs per-vendor agents?
6. How do you detect a source that silently stopped sending (log gap)?
7. Where do redaction + validation belong per source?

## 16. Quiz questions (answers in `quizzes/m4-data-platforms-answers.md`)

- **(F · MCQ)** Which is AWS's API audit log? (a)VPC Flow (b)CloudTrail (c)GuardDuty (d)CloudFront
- **(I · MCQ)** Best single integration point replacing many agents? (a)per-vendor forwarder (b)OTel Collector (c)cron+scp (d)email
- **(I · Conceptual)** How do you resolve `user` vs `username` vs `actor.name` across sources?
- **(A · Scenario)** Integrate Okta + CloudTrail + K8s audit into one canonical SIEM stream with redaction + conflict handling.
- **(I · Debugging)** A source's parse-fail rate jumps to 40% overnight. Diagnose + fix.

## 17. Exercises (see `exercises/m4-data-platforms.md` E9–E12)

1. Integrate a syslog source (RFC 5424) → canonical via the pipeline.
2. Integrate a CloudTrail-shaped JSON sample → canonical (per-source map).
3. Integrate K8s audit + pod logs (filelog receiver) → canonical.
4. Route an OTel logs pipeline → Kafka → SIEM sink; verify redaction.

## 18. Milestone exercises (M4 project)

- Add 3 real-shaped sources (syslog, cloud, K8s) to the streaming-normalization project via a reusable onboarding template.

## 19. References (official)

- **RFC 5424/5425/5426 Syslog** — <https://www.rfc-editor.org/rfc/rfc5424>
- **AWS CloudTrail** — <https://docs.aws.amazon.com/awscloudtrail/latest/userguide/>
- **Kubernetes auditing** — <https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/>
- **OTel Collector receivers (syslog, filelog)** — <https://opentelemetry.io/docs/collector/configuration/>
- **OCSF mappings** — <https://schema.ocsf.io/>

## 20. Revision notes (also `revisions/m4.md`)

- Integrations = connector + parser + canonical mapping + enrich + redact, per source.
- Sources: syslog (RFC 5424, TLS), security (CEF/LEEF), cloud (CloudTrail/Activity/Audit), K8s (audit+pod), audit (auditd/DB), OTel.
- Resolve field conflicts by mapping to one canonical schema; namespace source-specific fields; keep raw.
- OTel Collector is the converging single integration point.
- Onboard as a repeatable golden path; monitor per-source parse-fail + log gaps; secure + validate sources.

---

## Recommended target level

**Intermediate** (`learning_plan.md` L510). Integrate the major source types + normalize uniformly; not every vendor connector in depth.

## Completion criteria (Week 15)

- [ ] C1–C6 met.
- [ ] Exercises E9–E12 pass.
- [ ] Week-15 quiz ≥ 80%.
- [ ] 3 sources integrated via a reusable template in the M4 project.
- [ ] **M4 milestone gate:** complete the project + assessment (`assessments/m4-data-platforms.md`) after W16 revision.
