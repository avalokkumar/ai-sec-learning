# SIEM Fundamentals

> **Domain:** siem
> **Target level:** Advanced
> **Source specs:** feature-008 (Week 9) — planning/ai-native-security-platform-engineer/features/feature-008-siem-fundamentals.md
> **Prerequisites:** [[http-and-rest]], [[json-and-yaml]], [[distributed-systems]], [[oauth2-and-oidc]]
> **Feeds into:** [[detection-and-correlation]], [[incident-lifecycle]], [[log-analytics]], [[mcp-fundamentals]]

## 1. Introduction

A **SIEM (Security Information and Event Management)** platform collects logs and events from thousands of sources — APIs, cloud, applications, infrastructure, and authentication systems — **normalizes** them to a common schema, **correlates** them against detection logic and threat intelligence, and surfaces **incidents** that analysts triage and respond to. It is the central nervous system of a Security Operations Center (SOC): the one place where scattered security signal is centralized, made comparable, and turned into action.

## 2. Learning objectives

- Explain what a SIEM is, what it ingests, and its internal pipeline (sources → collection → normalization → pipelines → correlation → incidents).
- Distinguish **event** vs **alert** vs **incident** and the scale relationship between them.
- Describe detection rules, correlation engines, threat intelligence, and the incident lifecycle at a conceptual level.
- Explain why **normalization** is the precondition for correlation.
- Frame the SIEM as the system your later MCP tools and agents will safely, read-scopedly query.

## 3. Why this topic exists

Security signal is scattered across every system in an organization, in incompatible formats, at enormous volume (TB/day). Without centralization, normalization, and correlation, attacks hide in the noise. The SIEM exists to **turn raw telemetry into actionable incidents**. In this role you will *normalize logs from multiple systems* and *expose SIEM capabilities to AI agents* — which requires understanding the SIEM internals first.

## 4. Industry adoption

The pattern (ingest → normalize → correlate → respond) is universal across vendors:

- **Splunk** — SPL search, `notable events`, Enterprise Security correlation searches.
- **Microsoft Sentinel** — KQL analytics rules, SOAR playbooks (cloud-native).
- **Google Chronicle / SecOps** — planet-scale ingest, UDM normalized model.
- **IBM QRadar**, **Elastic SIEM** (ECS schema), **CrowdStrike**, **Sumo Logic**, **ServiceNow SecOps**, **Datadog SIEM**, **LogRhythm**.
- **Decoupled pipelines** (Cribl, Vector) separate ingestion/routing from analytics.

Commercial SIEMs are taught here conceptually; hands-on work in this domain is OSS-first (Elastic/OpenSearch, Vector, Fluent Bit, Kafka).

## 5. Architecture overview

The SIEM pipeline moves telemetry from raw sources to managed incidents:

```mermaid
flowchart TD
    SRC[Sources: APIs · Cloud · Apps · K8s · DB · Auth] --> COL[Collection: OpenTelemetry / Syslog / CEF / agents]
    COL --> ROUTE[Routing / shaping: Cribl / Vector]
    ROUTE --> KAFKA[(Kafka buffer)]
    KAFKA --> PIPE[Processing pipelines: parse · normalize · enrich]
    PIPE --> STORE[SIEM index / store]
    STORE --> CORR[Correlation engine]
    TI[Threat intel / IOCs] -.enrich.-> PIPE
    CORR --> INC[Incidents]
    INC --> RESP[Triage · investigate · respond]
```

You (the platform engineer) build and operate the **collection → routing → pipeline → normalization** path and the **APIs / MCP tools** that let analysts and agents query the SIEM. Detection content is often owned by detection engineers, but you must understand it to design the platform correctly.

## 6. Core concepts

### 6.1 Event vs alert vs incident

- **Event** — a single log record (a login, an API call, a file write).
- **Alert** — an event, or a pattern of events, that matched a detection rule.
- **Incident** — one or more correlated alerts representing a real security situation requiring response.

Scale collapses upward: **millions of events → thousands of alerts → dozens of incidents**. The SIEM's whole value is compressing that funnel without losing the real attacks.

### 6.2 Detection rules

Logic that flags suspicious activity. Four families:

- **Threshold** — "5 failed logins in 1 minute".
- **Signature** — a known-bad pattern (specific command, hash, URL).
- **Anomaly** — statistical deviation from a learned baseline.
- **Behavioral (UEBA)** — user/entity behavior deviating from its own norm.

Rules emit alerts with **severity** and context. **Sigma** is the vendor-neutral detection-rule format. Detail lives in [[detection-and-correlation]].

### 6.3 Correlation engines

Combine multiple events/alerts across sources and time to cut noise and find multi-step attacks. Example: *failed logins (auth log) + successful login (auth log) + data export (API log) from the same user within 10 minutes* → one high-severity incident. Correlation requires **normalized fields** — `user` and `src_ip` must mean the same thing everywhere — which is why [[log-analytics]] normalization is a hard prerequisite.

### 6.4 Threat intelligence & IOCs

Enrich events with external context. **IOCs** (Indicators of Compromise) are malicious IPs, domains, and file hashes; **TTPs** map to **MITRE ATT&CK**; reputation feeds score entities. Enrichment turns "connection to 1.2.3.4" into "connection to a known C2 server".

### 6.5 Security workflows & the incident lifecycle

```mermaid
flowchart LR
    D[Detect] --> T[Triage / prioritize]
    T --> I[Investigate / hunt]
    I --> R[Respond / contain]
    R --> C[Close + lessons learned]
    C -.tune rules.-> D
```

**SOAR** (Security Orchestration, Automation, Response) automates parts of this — the direction where AI agents investigate and remediate. Full treatment in [[incident-lifecycle]].

### 6.6 Normalization as the precondition

Correlation, unified search, and enrichment only work if every source's fields are mapped to one **canonical schema** (OCSF / Elastic ECS): `src_ip` → `source.ip`, timestamps → UTC, `FAIL`/`denied`/`failure` → one enum. This is the core platform work, taught in [[log-analytics]] and [[siem-integrations]].

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| SIEM | Security Information and Event Management — central collect/normalize/correlate/respond platform |
| SOC | Security Operations Center — the team/function that runs the SIEM |
| Event | A single log record |
| Alert | An event or pattern that matched a detection rule |
| Incident | Correlated alerts representing a real situation requiring response |
| Notable event | Splunk term for an alert promoted for analyst review |
| IOC | Indicator of Compromise — malicious IP/domain/hash |
| TTP | Tactics, Techniques, Procedures (MITRE ATT&CK) |
| UEBA | User and Entity Behavior Analytics |
| SOAR | Security Orchestration, Automation, and Response |
| OCSF | Open Cybersecurity Schema Framework (open normalized schema) |
| ECS | Elastic Common Schema (normalized field taxonomy) |
| Enrichment | Adding context (geo, asset, identity, TI) to an event |

## 8. Dependencies

```mermaid
flowchart LR
    AUTH[Auth/access logs<br/>oauth2-and-oidc] --> SF[siem-fundamentals]
    DIST[Distributed sources<br/>distributed-systems] --> SF
    HTTP[HTTP/syslog transport<br/>http-and-rest] --> SF
    SF --> LA[[log-analytics]]
    SF --> DC[[detection-and-correlation]]
    SF --> IL[[incident-lifecycle]]
    SF --> MCP[[mcp-fundamentals]]
    SF --> SEC[M6 Security Eng]
```

- **Builds on:** [[oauth2-and-oidc]] (auth logs are prime SIEM data), [[distributed-systems]] (many distributed sources, clock skew, delivery semantics), [[http-and-rest]] (logs travel over HTTP/syslog).
- **Depended on by:** [[log-analytics]] (the ingestion/normalization engine), [[detection-and-correlation]], [[incident-lifecycle]], and the SIEM MCP you build later.

## 9. Design principles

- **Normalize early and consistently** — one meaning per field; correlation depends on it.
- **Enrich at ingest** where it is cheap (geo, asset, identity, TI).
- **Tunable detections** — reduce alert fatigue; measure false-positive rate.
- **Traceability** — keep raw *and* normalized copies; audit who queried what.
- **Read-scoped exposure** — anything exposed to agents is policy-gated and read-only.

## 10. Real-world examples

- **Splunk Enterprise Security** — correlation searches produce notable events; the Splunk MCP you build later queries this store.
- **Elastic SIEM** — ECS schema + detection rules + cases; fully OSS-adjacent for hands-on.
- **Microsoft Sentinel** — KQL analytics rules trigger SOAR playbooks that auto-contain.
- **Okta + AWS CloudTrail + K8s audit** — three disparate sources normalized to one schema so a single correlation rule can span them.

## 11. Best practices

- Adopt a **common schema** (OCSF or ECS) so sources interoperate.
- Attach **severity and confidence** to every alert; dedupe/aggregate alerts into incidents.
- **Time discipline** — normalize timestamps to UTC; beware clock skew across distributed sources.
- **Retention tiers** (hot/warm/cold) by value and compliance requirement.
- Keep detection content **version-controlled and tested** against historical data.

## 12. Security considerations

- **Logs contain secrets/PII** — redact tokens, mask sensitive fields (never log the `Authorization` header).
- **The SIEM is a high-value target and audit source** — strict access control, immutable audit trail.
- **Detection evasion** — attackers disable or poison logging; validate source integrity and watch for log gaps.
- **Exposing the SIEM to agents** must be **read-scoped and policy-gated** — an agent should query, never mutate, and every query is audited ([[mcp-fundamentals]]).

## 13. Performance considerations

- Volume is enormous → **sample/filter at the edge** (Cribl/OTel/Vector) before expensive indexing.
- **Correlation windows** cost memory and state — bound them in time and cardinality.
- **Index vs search-time extraction** — index only fields you query often; extract the rest at query time ([[log-analytics]]).

## 14. Common mistakes

- Treating every alert as an incident → analyst burnout, no prioritization.
- Correlating on un-normalized fields → rules that silently never match.
- Logging secrets/PII into the SIEM → the SIEM becomes a breach amplifier.
- No retention/cost strategy → license or storage blowout.
- Exposing broad SIEM query access to automation without policy gating or audit.

## 15. Practical implementations

**A normalized security event (canonical ECS-style shape):**

```json
{
  "@timestamp": "2026-01-15T09:12:33Z",
  "event": { "category": "authentication", "action": "login_failed", "outcome": "failure" },
  "user": { "name": "alice" },
  "source": { "ip": "203.0.113.9", "geo": { "country": "NG" } },
  "severity": "medium",
  "labels": { "source_system": "okta" }
}
```

**A threshold detection rule (Sigma-style, conceptual):**

```yaml
title: Multiple failed logins then success (possible brute force)
logsource: { category: authentication }
detection:
  failures: { event.action: login_failed }
  success:  { event.action: login_success }
  timeframe: 10m
  condition: failures | count() by user.name >= 5 followed by success
level: high
```

**A correlation (pseudo-SPL) that raises an incident:**

```text
(event.action=login_failed) OR (event.action=login_success) OR (event.category=data_export)
| stats count(eval(action="login_failed")) as fails, values(event.category) as cats
        by user.name, bucket(_time, 10m)
| where fails>=5 AND cats="data_export"   -> raise notable / incident
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m3-siem-observability.md` (E1–E3).

- **Drill 1:** Map three raw sample logs (auth, API, cloud) to the canonical event schema above.
- **Drill 2:** Write a threshold rule and a correlation rule (pseudocode) for a brute-force → exfil scenario.
- **Drill 3:** Diagram the full SIEM pipeline for chosen sources with normalization points labeled.
- **Milestone:** Define the canonical event schema your M3 log-pipeline project will normalize to.

## 17. Revision notes

- SIEM = **collect → normalize → correlate → incidents → respond**.
- **event < alert < incident** (scale collapses upward).
- Detections: threshold / signature / anomaly / behavioral; correlation joins across sources and time.
- Threat intel / IOCs + MITRE ATT&CK enrich events.
- Incident lifecycle: detect → triage → investigate → respond → close → tune; SOAR/agents automate.
- **Normalization to a common schema (OCSF/ECS) is the precondition for correlation.**

## 18. Interview questions

1. Event vs alert vs incident — define each and the scale relationship.
2. Why is normalization a prerequisite for correlation?
3. Detection rule types (threshold/signature/anomaly/behavioral) — tradeoffs.
4. What does a correlation engine add beyond single-rule alerts?
5. Walk the incident lifecycle; where does SOAR/automation fit?
6. How would you safely expose SIEM search to an AI agent?
7. What are OCSF/ECS and why does a common schema matter?
8. Where does the platform engineer's responsibility sit vs the detection engineer's?

## 19. References (official)

- OCSF (Open Cybersecurity Schema Framework) — <https://schema.ocsf.io/>
- Elastic Common Schema (ECS) — <https://www.elastic.co/guide/en/ecs/current/index.html>
- MITRE ATT&CK — <https://attack.mitre.org/>
- Sigma detection rules — <https://sigmahq.io/>
- NIST SP 800-61r2 Computer Security Incident Handling Guide — <https://csrc.nist.gov/pubs/sp/800/61/r2/final>

## 20. Completion criteria

- [ ] Can draw the SIEM pipeline: sources → collection → normalization → pipelines → correlation → incidents.
- [ ] Can distinguish event vs alert vs incident and explain the scale relationship.
- [ ] Can write a simple detection rule and a correlation rule conceptually.
- [ ] Can explain threat-intelligence enrichment and IOCs.
- [ ] Can walk the incident lifecycle end to end.
- [ ] Can explain why normalization is the precondition for correlation.
- [ ] Canonical event schema defined for the M3 project.
