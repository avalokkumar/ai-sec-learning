# SIEM Integrations

> **Domain:** siem
> **Target level:** Intermediate
> **Source specs:** feature-014 (Week 15) — planning/ai-native-security-platform-engineer/features/feature-014-siem-integrations.md
> **Prerequisites:** [[log-analytics]], [[opentelemetry]], [[kafka]], [[data-pipelines]], [[kubernetes]]
> **Feeds into:** [[mcp-fundamentals]]

## 1. Introduction

**SIEM integrations** are the concrete connectors, parsers, and normalization mappings that bring real sources — syslog, cloud-provider logs, Kubernetes logs, audit trails, and OpenTelemetry — into the pipeline built in [[log-analytics]] and [[kafka]]/[[data-pipelines]]. This is the "onboard a source" work multiplied across the messy real world, and doing it as a **repeatable golden path** rather than one-off scripts is what makes it a platform. It's a core success criterion: *understand and normalize logs from multiple security and observability systems*.

## 2. Learning objectives

- Integrate the major real-world source types (syslog, security, cloud, K8s, audit, OTel) into the pipeline.
- Apply **source-specific parsing + normalization** to the canonical schema at scale.
- Parse **Syslog RFC 5424** structure and choose secure transport (TLS RFC 5425 vs UDP RFC 5426).
- Resolve **multi-source field conflicts** without losing fidelity.
- Onboard a new source as a **repeatable golden path** and monitor it (parse-fail rate, log gaps).

## 3. Why this topic exists

Every source has a different transport, format, and field vocabulary. Integrations are where normalization theory meets reality. Building them as a template (a golden path) rather than snowflakes is the difference between a platform and a pile of scripts — and it's what lets the team onboard the tenth source as fast as the first.

## 4. Industry adoption

Collectors/connectors used across the industry: **Fluent Bit**, **Vector**, **OTel Collector**, **Kafka Connect**, and vendor forwarders. Every SIEM ships source connectors; the platform skill is normalizing them **uniformly** into one schema rather than relying on each connector's idiosyncratic mapping.

## 5. Architecture overview

Many sources, one canonical stream:

```mermaid
flowchart TD
    SYS[Syslog appliances<br/>RFC 5424] --> COL[Collectors:<br/>Fluent Bit / Vector / OTel]
    SEC[Security tools<br/>CEF / LEEF / JSON] --> COL
    CLOUD[AWS / Azure / GCP audit] --> COL
    K8S[K8s audit + pod logs] --> COL
    AUD[auditd / DB audit] --> COL
    OTELS[OTel-instrumented apps] --> COL
    COL --> K[(Kafka logs.raw)]
    K --> NORM[per-source parse<br/>+ canonical map + enrich + redact]
    NORM --> KN[(Kafka logs.normalized)]
    KN --> SIEM[SIEM index + correlation]
    NORM -.fail.-> DLQ[(Kafka logs.dlq)]
```

Each source gets its own parser and canonical mapper, but all feed the same normalized topic and the same DLQ — so downstream detection and search are source-agnostic.

## 6. Core concepts

### 6.1 Syslog integration

RFC 5424 defines a structured header — **priority (facility+severity)**, version, timestamp (RFC 3339), hostname, app-name, procid, msgid, and **structured-data** (`[id key="val"]`) — followed by the message. Transport: **TLS (RFC 5425)** preferred, **UDP (RFC 5426)** lossy. Parse header + message body → canonical.

### 6.2 Security logs

Auth systems (Okta, Active Directory), firewalls, EDR, WAF, IDS/IPS. Often CEF/LEEF or vendor JSON. Highest value for detections ([[detection-and-correlation]]). Map **actor / action / outcome / target** to the canonical schema.

### 6.3 Cloud logs

- **AWS:** CloudTrail (API audit), VPC Flow, GuardDuty, CloudWatch.
- **Azure:** Activity / Sign-in / Audit logs.
- **GCP:** Cloud Audit Logs.

Usually JSON delivered via provider streaming (Kinesis / Event Hubs / Pub/Sub) → your pipeline. Normalize identity / resource / action.

### 6.4 Kubernetes logs

- **Audit logs:** API-server actions (who did what to which object) via an audit webhook.
- **Container/pod logs:** stdout/stderr collected by Fluent Bit / OTel.
- **Events:** cluster state changes.

Enrich with pod / namespace / labels ([[kubernetes]]).

### 6.5 Audit logs

OS audit (auditd), DB audit, application audit trails. Critical for compliance and forensics; require **immutable retention**. Normalize actor / action / object / outcome.

### 6.6 OpenTelemetry integrations

The **OTel Collector** as a universal receiver (OTLP, syslog, filelog, Prometheus) → processors (redact/normalize) → Kafka/SIEM exporter ([[opentelemetry]]). Increasingly the single integration point that replaces many per-vendor agents.

### 6.7 Multi-source normalization & conflicts

Different sources name the same thing differently: `user`, `username`, `actor.name`, `subject`. The normalization mapping resolves all to one canonical field (`user.name`). **Preserve source-specific fields under a namespace** (`aws.*`, `k8s.*`) — resolve conflicts without losing fidelity.

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Golden path | Repeatable, templated way to onboard a source |
| RFC 5424 | Structured syslog format (header + structured-data + message) |
| Structured-data | RFC 5424 `[id key="val"]` key-value section |
| Facility / severity | Syslog priority components |
| CEF / LEEF | ArcSight / QRadar security event formats |
| CloudTrail | AWS API-audit log |
| K8s audit log | API-server action log |
| filelog receiver | OTel receiver that tails log files |
| OTLP | OpenTelemetry Protocol |
| Field conflict | Same concept, different names across sources |
| Namespacing | Preserving source-specific fields under `source.*` |
| Log gap | A source that silently stopped sending |

## 8. Dependencies

```mermaid
flowchart LR
    LA[[log-analytics]] --> SI[siem-integrations]
    OTEL[[opentelemetry]] --> SI
    KAFKA[[kafka]] --> SI
    DP[[data-pipelines]] --> SI
    K8S[[kubernetes]] --> SI
    SI --> MCP[[mcp-fundamentals]]
    SI --> M6[M6 Unified Platform]
```

- **Builds on:** [[log-analytics]] (formats, parsing, normalization), [[opentelemetry]] (OTel Collector), [[kafka]] + [[data-pipelines]] (buffer + processing), [[kubernetes]] (K8s logs).
- **Depended on by:** the SIEM MCP that queries the integrated data, and the M6 unified platform.

## 9. Design principles

- **One canonical schema**, per-source mappers.
- **Preserve raw + source-specific fields** (forensics) alongside normalized.
- **Repeatable onboarding** — a template, not snowflakes (platform thinking).
- **Secure transport** — TLS syslog, authenticated collectors.
- **Monitor every source** — parse-fail rate, volume, and log gaps.

## 10. Real-world examples

- **CloudTrail → Kinesis → Kafka → normalizer → SIEM.**
- **K8s audit webhook → Fluent Bit → Kafka → canonical → SIEM.**
- **OTel Collector filelog receiver → redact → Kafka exporter → SIEM.**
- **Okta + CloudTrail + K8s audit** unified so one correlation rule spans identity across all three.

## 11. Best practices

- **Test parsers against real sample corpora in CI**; version them.
- **Namespace source-specific fields** (`aws.*`, `k8s.*`) under the canonical event.
- **Monitor per-source parse-fail rate + volume**; alert on drift or gaps (evasion signal).
- **Redact secrets/PII per source** — cloud logs often carry ARNs, emails, tokens.
- **Normalize timestamps to UTC**; reconcile source vs ingest time.

## 12. Security considerations

- **Log injection/spoofing** — authenticate and validate sources.
- **Source-aware redaction** — sensitive data varies (cloud creds, PII, tokens).
- **Audit sources must be tamper-evident and access-controlled.**
- **Least-privilege credentials** for pulling cloud logs (read-only, scoped roles).

## 13. Performance considerations

- Cloud log volume is huge → **filter/sample at collection**.
- Per-source parsers are hot paths → keep them efficient; **precompile regex**.
- **Partition Kafka by source or key** for parallelism.

## 14. Common mistakes

- One-off scripts per source instead of a golden-path template.
- Flattening source-specific fields into canonical names → lost forensic fidelity.
- No per-source monitoring → a silently dead source goes unnoticed (log gap).
- Ignoring format drift → a vendor payload change breaks parsing overnight.
- UDP syslog for high-value sources → silent loss.

## 15. Practical implementations

**A Syslog RFC 5424 line (annotated):**

```text
<34>1 2026-01-15T09:12:33.001Z host1 sshd 123 ID47 [auth@1 user="alice"] Failed password
  │  │        │                   │     │    │   │   └ structured-data       └ message
  │  │        └ timestamp (RFC3339)│     │    │   └ msgid
  │  └ version                     │     │    └ procid
  └ priority (facility*8+severity) │     └ app-name
                                   └ hostname
```

**OTel Collector: syslog + filelog → redact → Kafka (SIEM) — conceptual:**

```yaml
receivers:
  syslog:  { tcp: { listen_address: "0.0.0.0:5514" }, protocol: rfc5424 }
  filelog: { include: ["/var/log/containers/*.log"] }        # K8s pod logs
processors:
  transform/normalize:
    log_statements:
      - context: log
        statements:
          - set(attributes["event.category"], "authentication") where IsMatch(body, "Failed password")
          - delete_key(attributes, "authorization")           # redact
  batch: {}
exporters:
  kafka: { brokers: ["kafka:9092"], topic: "logs.raw" }
service:
  pipelines:
    logs: { receivers: [syslog, filelog], processors: [transform/normalize, batch], exporters: [kafka] }
```

**Per-source canonical mapping (Python — extends the M3 normalizer):**

```python
SOURCE_MAPS = {
    "cloudtrail": {"userIdentity.userName": "user.name", "sourceIPAddress": "source.ip",
                   "eventName": "event.action", "errorCode": "event.outcome"},
    "k8s_audit":  {"user.username": "user.name", "sourceIPs[0]": "source.ip",
                   "verb": "event.action", "responseStatus.code": "event.outcome"},
    "okta":       {"actor.alternateId": "user.name", "client.ipAddress": "source.ip",
                   "eventType": "event.action", "outcome.result": "event.outcome"},
}
# Each mapper feeds the same to_canonical() sink, resolving field conflicts;
# source-specific fields are preserved under aws.* / k8s.* / okta.*.
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m4-data-platforms.md` (E9–E12).

- **Drill 1:** Integrate a syslog source (RFC 5424) → canonical via the pipeline.
- **Drill 2:** Integrate a CloudTrail-shaped JSON sample → canonical (per-source map).
- **Drill 3:** Integrate K8s audit + pod logs (filelog receiver) → canonical.
- **Drill 4:** Route an OTel logs pipeline → Kafka → SIEM sink; verify redaction.
- **Milestone:** Add 3 real-shaped sources (syslog, cloud, K8s) to the streaming-normalization project via a reusable onboarding template.

## 17. Revision notes

- Integrations = **connector + parser + canonical mapping + enrich + redact**, per source.
- Sources: **syslog (RFC 5424, TLS)**, security (CEF/LEEF), cloud (CloudTrail/Activity/Audit), K8s (audit + pod), audit (auditd/DB), OTel.
- Resolve field conflicts by mapping to **one canonical schema**; **namespace** source-specific fields; keep raw.
- **OTel Collector** is the converging single integration point.
- Onboard as a **repeatable golden path**; monitor per-source **parse-fail + log gaps**; secure + validate sources.

## 18. Interview questions

1. Walk through onboarding a new log source end to end.
2. How do you normalize conflicting field names across sources without losing fidelity?
3. Describe the RFC 5424 syslog structure and its secure-transport options.
4. What's distinctive about cloud vs K8s vs audit logs for integration?
5. How does OTel simplify integrations vs per-vendor agents?
6. How do you detect a source that silently stopped sending (log gap)?
7. Where do redaction and validation belong per source?
8. Why treat onboarding as a golden path rather than per-source scripts?

## 19. References (official)

- RFC 5424 / 5425 / 5426 Syslog — <https://www.rfc-editor.org/rfc/rfc5424>
- AWS CloudTrail — <https://docs.aws.amazon.com/awscloudtrail/latest/userguide/>
- Kubernetes auditing — <https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/>
- OTel Collector receivers (syslog, filelog) — <https://opentelemetry.io/docs/collector/configuration/>
- OCSF mappings — <https://schema.ocsf.io/>

## 20. Completion criteria

- [ ] Integrated a syslog source (RFC 5424) → canonical.
- [ ] Integrated a cloud audit source (CloudTrail-shaped JSON) → canonical.
- [ ] Integrated K8s audit + container logs → canonical.
- [ ] Integrated an OTel logs pipeline → SIEM sink with redaction.
- [ ] Handled multi-source field conflicts via normalization.
- [ ] Can explain onboarding a new source as a repeatable golden path.
- [ ] 3 sources integrated via a reusable template in the M4 project.
