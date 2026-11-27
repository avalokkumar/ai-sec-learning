# siem/ — collect, normalize, correlate, respond

> **Domain:** siem
> **Target level:** Intermediate → Advanced
> **Source specs:** feature-008 (Week 9), feature-009 (Week 10), feature-014 (Week 15) — `planning/ai-native-security-platform-engineer/features/`
> **Prerequisites:** [[http-and-rest]], [[json-and-yaml]], [[distributed-systems]], [[oauth2-and-oidc]]
> **Feeds into:** [[opentelemetry]], [[kafka]], [[data-pipelines]], [[mcp-fundamentals]]

The SIEM (Security Information and Event Management) is the central nervous system of a Security Operations Center: it collects logs and events from thousands of sources, **normalizes** them to a common schema, **correlates** them against detection logic and threat intelligence, and surfaces **incidents** that analysts triage and respond to. This domain teaches the SIEM from the platform engineer's seat — the ingest → normalize → correlate → respond pipeline you build and operate, and the connectors that wire the messy real world into it. You learn SIEM internals conceptually (Splunk, Sentinel, Chronicle) but build hands-on with OSS (Elastic/OpenSearch, Vector, Fluent Bit, Kafka). This is the platform your later [[mcp-fundamentals]] tools and agents will safely query.

## Notes

| Note | Covers | Level | Source |
| ---- | ------ | ----- | ------ |
| [[siem-fundamentals]] | Security events, SIEM architecture, threat intel/IOCs, security workflows, the SIEM pipeline | Advanced | feature-008 |
| [[detection-and-correlation]] | Detection rule types, Sigma, correlation engines, MITRE ATT&CK, alert tuning | Advanced | feature-008 |
| [[incident-lifecycle]] | Event→alert→incident, triage→investigate→respond→close, SOAR, NIST SP 800-61 | Advanced | feature-008 |
| [[log-analytics]] | Ingestion, parsing, normalization, indexing, search, streaming vs batch, Kafka reliability | Advanced | feature-009 |
| [[siem-integrations]] | Syslog RFC 5424, CEF/LEEF, cloud/K8s/audit logs, OTel Collector, golden-path onboarding | Intermediate | feature-014 |

## Intra-domain flow

```mermaid
flowchart TD
    SF[siem-fundamentals<br/>events · pipeline · threat intel] --> DC[detection-and-correlation<br/>rules · Sigma · correlation]
    SF --> IL[incident-lifecycle<br/>triage → respond → close]
    DC --> IL
    SF --> LA[log-analytics<br/>ingest · parse · normalize · index · search]
    LA --> DC
    LA --> SI[siem-integrations<br/>syslog · cloud · K8s · audit · OTel]
    SI --> LA

    LA --> KAFKA[[kafka]]
    LA --> DP[[data-pipelines]]
    SI --> OTEL[[opentelemetry]]
    SI --> K8S[[kubernetes]]
    SF --> MCP[[mcp-fundamentals]]
```

**Reading order.** `siem-fundamentals` first (the mental model: what a SIEM is, event vs alert vs incident, the pipeline). Then `detection-and-correlation` and `incident-lifecycle` (what the SIEM produces and how analysts act on it). Then `log-analytics` (Week 10 — the engine room: how raw logs become searchable normalized signal). Finally `siem-integrations` (Week 15 — wiring real sources through a repeatable golden path). Normalization is the thread through all five: it is the precondition for correlation, unified search, and cross-source integration.
