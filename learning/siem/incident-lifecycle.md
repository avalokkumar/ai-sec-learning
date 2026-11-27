# Incident Lifecycle

> **Domain:** siem
> **Target level:** Advanced
> **Source specs:** feature-008 (Week 9) — planning/ai-native-security-platform-engineer/features/feature-008-siem-fundamentals.md
> **Prerequisites:** [[siem-fundamentals]], [[detection-and-correlation]]
> **Feeds into:** [[mcp-fundamentals]]

## 1. Introduction

The **incident lifecycle** is the managed path a security situation travels from the moment a correlated alert becomes an incident to the moment it is closed with lessons learned: **detect → triage → investigate → respond → close → tune**. This note covers incident management as a workflow — how analysts prioritize, pivot across normalized data, contain threats, and feed learnings back into detection — plus where **SOAR** automation and AI agents fit. It aligns with the NIST SP 800-61 incident-handling model.

## 2. Learning objectives

- Walk the incident lifecycle end to end and state the goal of each phase.
- Explain triage: how severity, confidence, and business context set priority.
- Describe investigation as pivoting across **normalized** data (the payoff of [[log-analytics]]).
- Explain containment/response options and the close/lessons-learned loop back to detection.
- Locate **SOAR** and agentic automation within the lifecycle, and their guardrails.

## 3. Why this topic exists

Detection and correlation produce incidents, but an incident is worthless without a disciplined response. Uncoordinated, ad-hoc handling means slow response, missed scope, repeated mistakes, and no institutional learning. The lifecycle exists to make response **repeatable, measurable, and improvable** — and to define exactly where automation (and eventually AI agents) can safely take over toil.

## 4. Industry adoption

- **NIST SP 800-61r2** — the canonical incident-handling reference (Preparation → Detection & Analysis → Containment, Eradication & Recovery → Post-Incident Activity).
- **Splunk ES / Mission Control**, **Microsoft Sentinel incidents + playbooks**, **Elastic Cases**, **ServiceNow SecOps** — case/incident management built into the SIEM.
- **SOAR** platforms (Sentinel playbooks, Splunk SOAR, Tines, Shuffle-OSS) automate enrichment, containment, and ticketing.

## 5. Architecture overview

```mermaid
flowchart LR
    A[Correlated alert] --> D[Detect<br/>incident created]
    D --> T[Triage<br/>severity · confidence · scope]
    T -->|low/false| CL0[Close - benign]
    T -->|actionable| I[Investigate / hunt<br/>pivot across normalized data]
    I --> R[Respond / contain<br/>isolate · revoke · block]
    R --> C[Close<br/>root cause + lessons]
    C -.tune detections.-> D
    SOAR[SOAR / agents] -.automate enrich · contain · ticket.-> T
    SOAR -.-> I
    SOAR -.-> R
```

The loop is what matters: every closed incident **tunes** detection ([[detection-and-correlation]]), reducing future noise. SOAR/agents attach to triage, investigation, and response — the repetitive parts — under human oversight.

## 6. Core concepts

### 6.1 Detect

The correlation engine promotes correlated alerts into an **incident** (a case) with initial severity, involved entities, and evidence. This is the boundary where signal becomes work.

### 6.2 Triage / prioritize

Decide what to work first. Inputs: **severity** (potential impact), **confidence** (how sure the detection is), and **business context** (is the asset crown-jewel? is the user privileged?). Output: priority + assignment, or immediate close if benign. Good triage is where alert fatigue is won or lost.

### 6.3 Investigate / hunt

Establish scope and truth by **pivoting across normalized data**: same `user.name`, `source.ip`, `host.name` across auth, cloud, and K8s logs. Because fields are normalized ([[log-analytics]]), one query spans all sources. Threat hunting is proactive investigation without a triggering alert.

### 6.4 Respond / contain

Stop the harm: isolate a host, disable/blocked an account, revoke tokens/sessions, block an IP/domain, rotate credentials. **Containment** limits spread; **eradication** removes the foothold; **recovery** restores service. Order and reversibility matter — destructive actions need approval.

### 6.5 Close + lessons learned

Document root cause, timeline, scope, and actions. Post-incident review produces concrete improvements — new/tuned detections, closed gaps, updated runbooks — feeding the loop back to detection.

### 6.6 SOAR & agentic automation

**SOAR** (Security Orchestration, Automation, Response) runs **playbooks** that automate enrichment (pull IOC reputation, geo, asset owner), simple containment, and ticketing. This is the direction where **AI agents** investigate and remediate — but such access must be **read-scoped, policy-gated, reversible, and audited** ([[mcp-fundamentals]]).

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Incident / case | A tracked security situation requiring response |
| Triage | Prioritizing and assigning incidents |
| Severity | Potential impact of the incident |
| Confidence | How certain the detection is that it's real |
| Investigation | Establishing scope and root cause |
| Threat hunting | Proactive investigation without a triggering alert |
| Containment | Limiting the spread of an active threat |
| Eradication | Removing the attacker's foothold |
| Recovery | Restoring normal operation |
| Post-incident review | Root-cause + lessons-learned analysis |
| SOAR | Orchestration/automation of response playbooks |
| Playbook | Codified sequence of response steps |
| MTTD / MTTR | Mean time to detect / respond |

## 8. Dependencies

```mermaid
flowchart LR
    SF[[siem-fundamentals]] --> IL[incident-lifecycle]
    DC[[detection-and-correlation]] -->|incidents| IL
    LA[[log-analytics]] -->|normalized pivot data| IL
    IL -.tuning.-> DC
    IL --> SOAR[SOAR / M5 MCP + agents]
    SOAR --> MCP[[mcp-fundamentals]]
```

- **Builds on:** [[detection-and-correlation]] (produces incidents), [[log-analytics]] (normalized data enables investigation pivots).
- **Depended on by:** SOAR automation and the SIEM MCP/agents that later assist triage and response.

## 9. Design principles

- **Prioritize by severity × confidence × business context**, not raw volume.
- **Investigate on normalized fields** so one pivot spans all sources.
- **Reversible-first response** — prefer containment you can undo; gate destructive actions.
- **Always close the loop** — every incident tunes a detection.
- **Automate toil, keep humans on judgment** — SOAR/agents do enrichment/containment, humans decide.

## 10. Real-world examples

- **Sentinel incident → playbook** auto-enriches with threat intel, disables the user in Entra ID, opens a ticket.
- **Splunk Mission Control** case walks the analyst through investigate → respond with the notable-event timeline.
- **Compromised token** — investigation pivots on `user.name` across Okta + CloudTrail; response revokes sessions and rotates keys.

## 11. Best practices

- Standardize **runbooks/playbooks** per incident type; version them.
- Track **MTTD/MTTR** and false-positive close rate; review on a cadence.
- Capture a **timeline and evidence** automatically as the case progresses.
- Require **approval gates** for irreversible or high-blast-radius actions.
- Feed every post-incident finding back into detection content.

## 12. Security considerations

- **Incident data is sensitive** (PII, attacker TTPs, victim identity) — strict access control and audit.
- **Automation blast radius** — a bad playbook can disable production; sandbox, dry-run, and gate.
- **Agent access must be read-scoped and policy-gated** — investigation (read) is safer to automate than response (write); every action audited and reversible where possible.
- **Chain of custody** — preserve immutable evidence for forensics/legal.

## 13. Performance considerations

- Triage throughput is the bottleneck — dedupe/aggregate upstream and auto-enrich to speed decisions.
- Investigation queries can be heavy; run them on the normalized store with time-bounded ranges.
- SOAR playbooks should be idempotent and rate-limited to avoid runaway automation.

## 14. Common mistakes

- Treating every alert as a full incident → no prioritization, burnout.
- Skipping the lessons-learned loop → the same false positives recur forever.
- Automating destructive response without gates → self-inflicted outage.
- Investigating on raw source fields → can't pivot across sources.
- No MTTD/MTTR tracking → no way to know if the SOC is improving.

## 15. Practical implementations

**Incident record (conceptual shape):**

```json
{
  "incident_id": "INC-2026-0042",
  "severity": "high",
  "confidence": "medium",
  "status": "investigating",
  "entities": { "user.name": "alice", "source.ip": "203.0.113.9" },
  "attck": ["T1110", "T1567"],
  "alerts": ["alert-9912", "alert-9915"],
  "timeline": [
    { "t": "09:12Z", "event": "5 failed logins" },
    { "t": "09:14Z", "event": "successful login" },
    { "t": "09:19Z", "event": "bulk data_export 4.2GB" }
  ]
}
```

**SOAR playbook (pseudocode) with a human gate:**

```text
on incident(severity="high", attck contains "T1110"):
    enrich: geo(source.ip); reputation(source.ip); asset_owner(entities)
    if reputation == "malicious":
        auto: block_ip(source.ip)                 # reversible → auto
        auto: revoke_sessions(user.name)          # reversible → auto
        require_approval: disable_account(user.name)   # high blast radius → gate
    open_ticket(); attach(timeline, evidence)
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m3-siem-observability.md`.

- **Drill 1:** Given the brute-force→exfil incident, write the triage decision (severity/confidence/priority) and justify it.
- **Drill 2:** Design an investigation query that pivots on `user.name` across two normalized sources.
- **Drill 3:** Classify five response actions as reversible vs destructive; decide which to auto vs gate.
- **Drill 4:** Write a post-incident finding that tunes one detection rule.

## 17. Revision notes

- Lifecycle: **detect → triage → investigate → respond → close → tune** (loop).
- Triage priority = **severity × confidence × business context**.
- Investigation pivots on **normalized fields** across sources.
- Response: **contain → eradicate → recover**; prefer reversible, gate destructive.
- **SOAR/agents automate toil**; humans keep judgment; everything read-scoped + audited.
- NIST SP 800-61 is the canonical model.

## 18. Interview questions

1. Walk the incident lifecycle and state each phase's goal.
2. How do you set incident priority during triage?
3. Why does effective investigation depend on normalization?
4. Difference between containment, eradication, and recovery.
5. What is the close/lessons-learned loop and why does it matter?
6. Where does SOAR fit, and what should never be fully automated?
7. How would you safely let an AI agent assist triage and response?
8. What do MTTD and MTTR tell you, and how do you improve them?

## 19. References (official)

- NIST SP 800-61r2 Computer Security Incident Handling Guide — <https://csrc.nist.gov/pubs/sp/800/61/r2/final>
- MITRE ATT&CK — <https://attack.mitre.org/>
- Microsoft Sentinel incidents & SOAR playbooks — <https://learn.microsoft.com/azure/sentinel/>
- Elastic Cases — <https://www.elastic.co/guide/en/security/current/cases-overview.html>

## 20. Completion criteria

- [ ] Can walk detect → triage → investigate → respond → close → tune and state each goal.
- [ ] Can make and justify a triage priority decision.
- [ ] Can design a cross-source investigation pivot on normalized fields.
- [ ] Can classify response actions by reversibility and decide automate vs gate.
- [ ] Can explain SOAR/agent placement and its guardrails.
