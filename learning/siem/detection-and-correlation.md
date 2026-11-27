# Detection & Correlation

> **Domain:** siem
> **Target level:** Advanced
> **Source specs:** feature-008 (Week 9) — planning/ai-native-security-platform-engineer/features/feature-008-siem-fundamentals.md
> **Prerequisites:** [[siem-fundamentals]], [[log-analytics]]
> **Feeds into:** [[incident-lifecycle]], [[mcp-fundamentals]]

## 1. Introduction

**Detection** is the logic that flags suspicious activity from a stream of events; **correlation** is the logic that joins multiple events and alerts across sources and time into a single meaningful signal. Together they are the analytical heart of the SIEM: detection turns events into alerts, correlation compresses alerts into incidents. This note goes one level deeper than [[siem-fundamentals]] into rule types, the vendor-neutral Sigma format, correlation engines, MITRE ATT&CK, and the discipline of tuning to control false positives.

## 2. Learning objectives

- Classify detection rules into threshold, signature, anomaly, and behavioral (UEBA), and state each one's tradeoffs.
- Read and write a **Sigma** detection rule and understand why a vendor-neutral format matters.
- Explain what a **correlation engine** adds beyond single-rule alerts, and why it needs normalized fields.
- Map detections to **MITRE ATT&CK** tactics and techniques.
- Reason about false-positive rate and how to tune a noisy rule.

## 3. Why this topic exists

A single event is rarely conclusive: one failed login is noise; five failures followed by a success followed by a bulk data export is an attack. Detection alone produces too many low-value alerts; correlation is what finds multi-step attacks and cuts alert fatigue. And because detections must run across a heterogeneous fleet of tools, a **portable rule format** (Sigma) and a **shared attack taxonomy** (MITRE ATT&CK) exist so detection content is not locked to one vendor's query language.

## 4. Industry adoption

- **Sigma** — the de-facto open detection-rule standard; converts to SPL, KQL, ES-DSL, etc.
- **Splunk ES** — correlation searches → notable events; risk-based alerting (RBA).
- **Microsoft Sentinel** — KQL analytics rules + Fusion (ML correlation).
- **Elastic Security** — detection rules engine + prebuilt ECS-based rules.
- **MITRE ATT&CK** — the shared language for describing adversary behavior across all of the above.

## 5. Architecture overview

Detection and correlation sit downstream of the normalized store and produce alerts and incidents:

```mermaid
flowchart TD
    NORM[(Normalized event store<br/>OCSF/ECS fields)] --> DET[Detection engine]
    TI[Threat intel / IOCs] -.enrich.-> DET
    DET -->|match| ALERT[Alerts<br/>severity + ATT&CK tag]
    ALERT --> CORR[Correlation engine<br/>join by user/ip over time window]
    CORR -->|multi-step match| INC[Incident]
    CORR -->|dedupe/aggregate| INC
    ALERT -.no correlation.-> SUP[Suppressed / low priority]
```

Detection is stateless-ish per rule; correlation is **stateful** — it holds a bounded window of events keyed by an entity (user, host, IP) and fires when a cross-event pattern completes.

## 6. Core concepts

### 6.1 Detection rule families

| Family | Fires on | Strength | Weakness |
| ------ | -------- | -------- | -------- |
| **Threshold** | Count over a window ("5 fails/min") | Simple, cheap, explainable | Misses low-and-slow attacks |
| **Signature** | Known-bad pattern (hash, command, URL) | High precision on known threats | Blind to novel/zero-day |
| **Anomaly** | Statistical deviation from baseline | Catches unknowns | Noisy; needs a good baseline |
| **Behavioral (UEBA)** | Entity deviating from its own norm | Insider threat, account takeover | Cold-start; needs history |

### 6.2 Sigma — vendor-neutral detection rules

Sigma expresses a detection in YAML against a `logsource` + `detection` + `condition` structure, then a converter emits the target dialect (SPL/KQL/ES-DSL). One rule, many backends — the same portability idea as OpenAPI for APIs.

### 6.3 Correlation engines

Correlation joins events/alerts across **sources** and **time** by a shared entity. It provides:

- **Noise reduction** — many raw alerts → one incident.
- **Multi-step attack detection** — a kill-chain that no single rule would catch.
- **Deduplication and aggregation** — the same alert 500 times → one incident with a count.

Correlation is **only possible on normalized fields**: `user.name` must mean the same thing whether the event came from Okta, CloudTrail, or K8s audit. This is the hard dependency on [[log-analytics]].

### 6.4 MITRE ATT&CK

A curated matrix of adversary **tactics** (the *why*: Initial Access, Persistence, Exfiltration…) and **techniques** (the *how*). Tagging detections with ATT&CK IDs gives coverage mapping (which techniques you can/can't see) and a shared vocabulary for analysts.

### 6.5 Tuning and false positives

Every rule has a **false-positive rate**. Tuning = adjusting thresholds, adding allow-lists/exceptions, narrowing scope, or adding confidence scoring, then re-testing against historical data. The metric to watch is precision (true alerts / all alerts) balanced against recall (real attacks caught).

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Detection rule | Logic that flags suspicious activity, producing an alert |
| Sigma | Vendor-neutral YAML detection-rule format |
| Correlation | Joining events/alerts across sources and time |
| Correlation window | Bounded time span over which correlation holds state |
| MITRE ATT&CK | Matrix of adversary tactics and techniques |
| Tactic / Technique | The adversary's goal / the method used to achieve it |
| False positive | Alert that does not represent a real threat |
| Alert fatigue | Analyst desensitization from too many low-value alerts |
| RBA | Risk-Based Alerting — accumulate risk scores before alerting |
| Notable event | Splunk's promoted-alert construct |

## 8. Dependencies

```mermaid
flowchart LR
    SF[[siem-fundamentals]] --> DC[detection-and-correlation]
    LA[[log-analytics]] -->|normalized fields| DC
    TI[Threat intel / IOCs] --> DC
    DC --> IL[[incident-lifecycle]]
    DC --> MCP[[mcp-fundamentals]]
```

- **Builds on:** [[siem-fundamentals]] (event/alert/incident model), [[log-analytics]] (normalized fields make correlation possible).
- **Depended on by:** [[incident-lifecycle]] (correlated incidents feed triage), and any MCP tool exposing detection results to agents.

## 9. Design principles

- **Detect on normalized fields**, never raw vendor fields.
- **Every alert carries severity + confidence + ATT&CK tag**.
- **Bound correlation state** — window in time and cap cardinality per key.
- **Version and test detections** against historical/sample data before deploy.
- **Prefer explainable rules** where possible; anomaly/ML detections need clear context for triage.

## 10. Real-world examples

- **Brute-force → success → exfil** correlated into one incident (the canonical multi-step example).
- **Impossible travel** — logins from two distant geos within minutes (behavioral).
- **Known-C2 beacon** — outbound to an IOC IP flagged by a threat feed (signature + enrichment).
- **Sentinel Fusion** — ML-correlated multi-stage attack from disparate low-severity signals.

## 11. Best practices

- Adopt **Sigma** for portable detection content; store it in version control with tests.
- Tag coverage against **MITRE ATT&CK**; track technique gaps.
- Use **risk-based alerting** — accumulate risk per entity before firing an incident.
- Measure and review **false-positive rate** per rule on a cadence; retire dead rules.
- Deduplicate and aggregate before paging a human.

## 12. Security considerations

- **Detection evasion** — attackers craft activity to stay under thresholds (low-and-slow) or disable logging; combine threshold with behavioral rules and monitor for log gaps.
- **Rule tampering** — detection content is a target; protect it with access control and change audit.
- **IOC poisoning** — bad threat-feed data causes false alerts or blinds you; validate feeds.
- **Alert data sensitivity** — alerts contain user/IP/PII; scope who and what agents can read.

## 13. Performance considerations

- Correlation is **stateful and memory-bound** — tight windows and bounded keys; spill or expire aggressively.
- High-cardinality group-by (per unique IP/user) is expensive; pre-aggregate where possible.
- Anomaly/ML detections cost more than threshold rules — reserve them for high-value signals.
- Push cheap filtering to ingest ([[log-analytics]]) so detection runs on less data.

## 14. Common mistakes

- Correlating on un-normalized fields → the rule silently never matches.
- Unbounded correlation windows → memory blowup.
- Shipping threshold-only detections → misses low-and-slow attacks.
- Never measuring false-positive rate → alert fatigue and ignored alerts.
- Treating MITRE tags as decoration instead of driving coverage decisions.

## 15. Practical implementations

**Sigma threshold rule (brute force):**

```yaml
title: Brute force - many failed logins per user
logsource: { category: authentication }
detection:
  sel: { event.action: login_failed }
  timeframe: 1m
  condition: sel | count() by user.name >= 5
level: high
tags: [attack.credential_access, attack.t1110]   # ATT&CK: Brute Force
```

**Correlation pseudocode (brute force then exfil → incident):**

```text
window = 10m
group by user.name over window:
    fails      = count(event.action == "login_failed")
    exfil_seen = any(event.category == "data_export")
    if fails >= 5 AND exfil_seen:
        raise incident(severity="high", entity=user.name,
                       attck=["T1110","T1567"], evidence=[fails, exfil events])
```

**Same detection, three search dialects (portability intuition):**

```text
# SPL     index=auth event.action=login_failed | stats count by user.name | where count>=5
# KQL     Auth | where action == "login_failed" | summarize c=count() by user_name | where c>=5
# ES-DSL  { "query": { "term": { "event.action": "login_failed" } } }  + terms agg on user.name
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m3-siem-observability.md` (E1–E3).

- **Drill 1:** Write a Sigma rule for "impossible travel" and tag the ATT&CK technique.
- **Drill 2:** Convert a threshold rule mentally into SPL, KQL, and ES-DSL — note what each needs.
- **Drill 3:** Given a noisy rule with 40% false positives, list four tuning levers and their tradeoffs.
- **Drill 4:** Design a correlation rule spanning Okta + CloudTrail; name the normalized join key.

## 17. Revision notes

- Detection families: **threshold / signature / anomaly / behavioral** — each has a blind spot.
- **Sigma** = one rule, many backends (portable detection content).
- Correlation joins across **sources + time** on **normalized fields**; it is stateful and window-bounded.
- **MITRE ATT&CK** = shared tactic/technique taxonomy → coverage mapping.
- Tune to control **false-positive rate**; measure precision vs recall.

## 18. Interview questions

1. Compare the four detection families and give each one's blind spot.
2. What does a correlation engine give you that N single rules do not?
3. Why must correlation run on normalized fields?
4. What problem does Sigma solve, and how does conversion work?
5. How do you tune a rule with a 40% false-positive rate without missing attacks?
6. How would an attacker evade a purely threshold-based detection?
7. What is risk-based alerting and why use it?
8. How do you use MITRE ATT&CK to reason about detection coverage?

## 19. References (official)

- Sigma detection rules — <https://sigmahq.io/>
- MITRE ATT&CK — <https://attack.mitre.org/>
- Elastic Detection Rules (ECS) — <https://www.elastic.co/guide/en/security/current/detection-engine-overview.html>
- OCSF (normalized schema for detection) — <https://schema.ocsf.io/>

## 20. Completion criteria

- [ ] Can classify a given detection into the correct family and state its blind spot.
- [ ] Can write and read a Sigma rule and explain backend conversion.
- [ ] Can explain what correlation adds and why it needs normalized fields.
- [ ] Can tag a detection to MITRE ATT&CK and reason about coverage.
- [ ] Can propose tuning levers for a noisy rule with tradeoffs.
