# Feature 008 — SIEM Fundamentals: Events, Detection, Correlation, Incident Lifecycle (Week 9)

> **Milestone:** M3 SIEM & Observability · **Week:** 9 · **Source:** `docs/learning_plan.md` L351–L373; depth from `docs/init.md` L46–L102, L364–L385.
> **Week level (source):** **Advanced** (`learning_plan.md` L357–L359). Target: *understand how SIEM platforms work internally* (L373).

---

## Title & Objectives

**Title:** Inside the SIEM — how security events become detections, correlations, and managed incidents.

**Objectives:**

- Explain what a SIEM is, what it ingests, and its internal pipeline (`init.md` L78–L102).
- Understand detection rules, correlation engines, threat intelligence, and the incident lifecycle.
- Frame the SIEM as the system your later MCP tools + agents will safely query (`init.md` L1025).

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Draw the SIEM pipeline: sources → collection → normalization → pipelines → correlation → incidents |
| C2 | Distinguish event vs alert vs incident |
| C3 | Write a simple detection rule + a correlation rule (conceptually) |
| C4 | Explain threat intelligence enrichment + IOCs |
| C5 | Walk the incident lifecycle (detect → triage → investigate → respond → close) |
| C6 | Explain why normalization is the precondition for correlation (link to W10) |

## Dependencies

- **Prereq:** feature-001 (logs travel over HTTP/syslog), feature-003 (auth logs are prime SIEM data), feature-004 (distributed sources).
- **Feeds:** feature-009 (log analytics = the ingestion/normalization engine), M5 SIEM/Splunk MCP (`init.md` L568–L570), M6 security engineering.

```mermaid
flowchart LR
    F003[Auth/Access logs] --> F008[SIEM Fundamentals]
    F004[Distributed sources] --> F008
    F008 --> F009[Log Analytics]
    F008 --> MCP[M5 SIEM/Splunk MCP]
    F008 --> SEC[M6 Security Eng]
```

## Concepts covered (from `learning_plan.md` L363–L369)

Security events · Incidents · Detection rules · Correlation engines · Threat intelligence · Security workflows · Incident lifecycle. (Plus `init.md` L52–L102 sources + pipeline, L371–L385 correlation/automation/analytics.)

---

## 1. Introduction

A **SIEM (Security Information and Event Management)** platform collects logs and events from thousands of sources (APIs, cloud, apps, infra, auth systems), **normalizes** them, **correlates** them against detection logic + threat intelligence, and surfaces **incidents** that analysts triage and respond to (`init.md` L46–L102). It's the central nervous system of a security operations center (SOC).

## 2. Why this topic exists

Security signal is scattered across every system in an org, in incompatible formats, at enormous volume. Without centralization + normalization + correlation, attacks hide in the noise. The SIEM exists to **turn raw telemetry into actionable incidents**. In this role, you'll *normalize logs from multiple systems* and *expose SIEM capabilities to AI agents* (`init.md` L1025–L1026) — you must understand the SIEM internals first.

## 3. Historical background

- **Log management (1990s)** → collect + search logs.
- **SIM + SEM merge (~2005, Gartner)** → "SIEM": storage/reporting + real-time correlation.
- **Big-data SIEM (2010s, Splunk/Elastic)** → scale-out indexing + search.
- **Cloud-native / SaaS SIEM (Chronicle, Sentinel)** and **decoupled pipelines (Cribl)** → separate ingestion/routing from analytics.

## 4. Industry adoption

Named in `init.md` L67–L76: Splunk, IBM QRadar, Google Chronicle, Microsoft Sentinel, Elastic SIEM, CrowdStrike, Sumo Logic, ServiceNow SecOps, Datadog SIEM, LogRhythm. All share the ingest → normalize → correlate → respond pattern.

## 5. Core concepts

### 5.1 Event vs alert vs incident

- **Event:** a single log record (a login, an API call).
- **Alert:** an event (or pattern) that matched a detection rule.
- **Incident:** one or more correlated alerts representing a real security situation requiring response. *(Scale collapses upward: millions of events → thousands of alerts → dozens of incidents.)*

### 5.2 Detection rules

Logic that flags suspicious activity: threshold ("5 failed logins in 1 min"), signature (known-bad pattern), anomaly (deviation from baseline), and behavioral (UEBA). Rules produce alerts with severity + context. (Sigma is a vendor-neutral detection-rule format.)

### 5.3 Correlation engines

Combine multiple events/alerts across sources + time to reduce noise and find multi-step attacks: e.g., *failed logins (auth log) + successful login (auth log) + data export (API log) from the same user within 10 min* → one high-severity incident. Correlation needs **normalized fields** (same `user`, `src_ip` meaning everywhere) — hence W10.

### 5.4 Threat intelligence & IOCs

Enrich events with external context: **IOCs** (indicators of compromise — malicious IPs, domains, hashes), TTPs (MITRE ATT&CK), reputation feeds. Enrichment turns "connection to 1.2.3.4" into "connection to known C2 server".

### 5.5 Security workflows & incident lifecycle

```mermaid
flowchart LR
    D[Detect] --> T[Triage / prioritize]
    T --> I[Investigate / hunt]
    I --> R[Respond / contain]
    R --> C[Close + lessons learned]
    C -.tune rules.-> D
```

SOAR (Security Orchestration, Automation, Response) automates parts of this — the future direction where **AI agents** investigate + remediate (`init.md` L1029).

### 5.6 The SIEM pipeline (from `init.md` L78–L102)

```mermaid
flowchart TD
    SRC[Sources: APIs, Cloud, Apps, K8s, DB] --> COL[Collection: OpenTelemetry / Syslog / CEF]
    COL --> CRIBL[Routing/shaping: Cribl/Vector]
    CRIBL --> KAFKA[Kafka buffer]
    KAFKA --> PIPE[Processing pipelines: parse/normalize/enrich]
    PIPE --> SIEM[SIEM index/store]
    SIEM --> CORR[Correlation]
    CORR --> INC[Incidents]
```

## 6. Architecture — where you fit

You (platform engineer) build/operate the **collection → routing → pipeline → normalization** path and the **APIs/MCP tools** that let analysts + agents query the SIEM. Detection content is often owned by detection engineers, but you must understand it to design the platform.

## 7. Components

Sources · collectors (OTel/Fluent Bit/agents) · router (Cribl/Vector) · buffer (Kafka) · parsers/normalizers · index/store · correlation engine · TI feeds · case/incident management · SOAR/automation.

## 8. Workflows

- **Onboard a source:** identify format → collect → parse → map to normalized schema → validate → index.
- **Author a detection:** define logic → test against historical data → tune to reduce false positives → deploy.
- **Handle an incident:** alert fires → correlate → triage severity → investigate (pivot across normalized data) → respond → close + tune.

## 9. Design principles

- **Normalize early + consistently** (one meaning per field) — correlation depends on it.
- **Enrich at ingest** where cheap (geo, asset, identity, TI).
- **Tunable detections** (reduce alert fatigue; measure false-positive rate).
- **Traceability:** keep raw + normalized; audit who queried what.

## 10. Best practices

- Adopt a common schema (e.g., **OCSF** / Elastic ECS) so sources interoperate.
- Severity + confidence on every alert; dedupe/aggregate into incidents.
- Time discipline: normalize timestamps to UTC; beware clock skew (feature-004).
- Retention tiers (hot/warm/cold) by value + compliance.

## 11. Security considerations

- Logs contain secrets/PII → redact tokens, mask sensitive fields (ties to feature-003 "never log Authorization").
- SIEM is a high-value target + audit source → strict access control, immutable audit.
- **Detection evasion:** attackers try to avoid/poison logs; validate source integrity.
- Exposing SIEM to agents (M5) must be **read-scoped + policy-gated** (`init.md` L1025).

## 12. Performance considerations

- Volume is enormous → sampling/filtering at the edge (Cribl/OTel) before expensive indexing.
- Correlation windows cost memory/state — bound them.
- Index/search tradeoffs: what you index vs search-time extraction (W10).

## 13. Real-world examples

- **Splunk:** SPL search + `notable events` + Enterprise Security correlation searches → the Splunk MCP you build in M5 queries this.
- **Elastic SIEM:** ECS schema + detection rules + cases.
- **Microsoft Sentinel:** KQL analytics rules + SOAR playbooks.

## 14. Practical implementations (conceptual — real ingest in W10)

**A normalized security event (canonical shape):**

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
  failures:
    event.action: login_failed
  success:
    event.action: login_success
  timeframe: 10m
  condition: failures | count() by user.name >= 5 followed by success
level: high
```

**A correlation (pseudo-SPL) that produces an incident:**

```text
(event.action=login_failed) OR (event.action=login_success) OR (event.category=data_export)
| stats count(eval(action="login_failed")) as fails, values(event.category) as cats by user.name, bucket(_time, 10m)
| where fails>=5 AND cats="data_export"   -> raise notable/incident
```

## 15. Interview questions

1. Event vs alert vs incident — and the scale relationship?
2. Why is normalization a prerequisite for correlation?
3. Detection rule types — threshold/signature/anomaly/behavioral; tradeoffs.
4. What does a correlation engine add beyond single-rule alerts?
5. Walk the incident lifecycle; where does SOAR/automation fit?
6. How would you safely expose SIEM search to an AI agent?
7. What is OCSF/ECS and why does a common schema matter?

## 16. Quiz questions (answers in `quizzes/m3-siem-observability-answers.md`)

- **(F · MCQ)** Which is a single log record? (a)incident (b)alert (c)event (d)case
- **(I · MCQ)** Correlation across sources primarily requires… (a)more storage (b)normalized fields (c)faster CPUs (d)more rules
- **(I · Conceptual)** Explain how a brute-force-then-exfil attack becomes one incident.
- **(A · Scenario)** Design the ingest→incident path for Okta + AWS CloudTrail + K8s audit logs.
- **(A · Debugging)** Analysts drown in false positives from one rule. How do you diagnose + tune?

## 17. Exercises (see `exercises/m3-siem-observability.md` E1–E3)

1. Map three raw sample logs (auth, API, cloud) to the canonical event schema above.
2. Write a threshold + a correlation rule (pseudocode) for a brute-force→exfil scenario.
3. Diagram the full SIEM pipeline for your chosen sources with normalization points labeled.

## 18. Milestone exercises (M3 project)

- Define the canonical event schema your log-pipeline project will normalize to.

## 19. References (official)

- **OCSF (Open Cybersecurity Schema Framework)** — <https://schema.ocsf.io/>
- **Elastic Common Schema (ECS)** — <https://www.elastic.co/guide/en/ecs/current/index.html>
- **MITRE ATT&CK** — <https://attack.mitre.org/>
- **Sigma detection rules** — <https://sigmahq.io/>
- **NIST SP 800-61 Incident Handling** — <https://csrc.nist.gov/pubs/sp/800/61/r2/final>

## 20. Revision notes (also `revisions/m3.md`)

- SIEM = collect → normalize → correlate → incidents → respond.
- event < alert < incident (scale collapses upward).
- Detections: threshold/signature/anomaly/behavioral; correlation joins across sources/time.
- Threat intel/IOCs + MITRE ATT&CK enrich events.
- Incident lifecycle: detect→triage→investigate→respond→close→tune; SOAR/agents automate.
- Normalization (common schema OCSF/ECS) is the precondition for correlation → W10.

---

## Recommended target level

**Advanced** (`learning_plan.md` L359, `init.md` L887). Focus on *how the platform works internally* + the ingest/normalize/correlate path you'll build — not on becoming a detection-content author or mastering one vendor product (`learning_plan.md` L779–L784).

## Completion criteria (Week 9)

- [ ] C1–C6 met.
- [ ] Exercises E1–E3 done.
- [ ] Week-9 quiz ≥ 80%.
- [ ] Canonical event schema defined for the M3 project.
