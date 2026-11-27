# Learning Roadmap — AI Native Security Platform Engineer

> 26-week (6-month) roadmap. Authoritative sequencing: `docs/learning_plan.md` (per `assumptions.md` A2).
> Depth/topic detail: `docs/init.md`. Every entry cites source lines.

---

## 1. Level model & target distribution (`learning_plan.md` L18–L35)

| Level | Meaning |
| ----- | ------- |
| Foundation | Understand terminology & concepts |
| Basic | Use and explain concepts |
| Intermediate | Design solutions using them |
| Advanced | Architect and implement systems |
| Expert | Define standards, patterns, best practices |

Target mix: **Advanced 35% · Intermediate 40% · Basic 20% · Foundation 5%**. Depth over breadth.

Every feature file states **Foundation / Basic / Intermediate / Advanced** sub-goals and a **Recommended target level** (per the request's topic-structure rule), capped at the source doc's stated week level.

---

## 2. Time model (`learning_plan.md` L39–L112)

- ~26 weeks; 5 learning days/week; 2 buffer days/week.
- Daily: 45m concepts · 45m docs · 45m hands-on · 30m notes · 30m revision (3–4h total).
- Degraded: 1h → concepts; 2h → concepts+practice; 3h+ → full schedule.
- Weekly catch-up slots; monthly revision weeks (W8, W16); final revision (W25–W26).

---

## 3. The 26-week map

```mermaid
gantt
    title AI Native Security Platform Engineer — 26 Weeks
    dateFormat  X
    axisFormat  W%s
    section M1 Foundations
    W1 HTTP/REST/JSON/YAML/Net   :m1a, 0, 1
    W2 API Engineering           :m1b, 1, 1
    W3 AuthN/AuthZ               :m1c, 2, 1
    W4 Linux/Net/DistSys         :m1d, 3, 1
    section M2 Platform Eng
    W5 Kubernetes                :m2a, 4, 1
    W6 Platform Engineering      :m2b, 5, 1
    W7 API Gateways              :m2c, 6, 1
    W8 Revision                  :m2d, 7, 1
    section M3 SIEM & Obs
    W9 SIEM Fundamentals         :m3a, 8, 1
    W10 Log Analytics            :m3b, 9, 1
    W11 OpenTelemetry            :m3c, 10, 1
    W12 Observability Platforms  :m3d, 11, 1
    section M4 Data Platforms
    W13 Kafka                    :m4a, 12, 1
    W14 Data Pipelines           :m4b, 13, 1
    W15 SIEM Integrations        :m4c, 14, 1
    W16 Revision                 :m4d, 15, 1
    section M5 MCP & AI
    W17 MCP Fundamentals         :m5a, 16, 1
    W18 MCP Implementations      :m5b, 17, 1
    W19 AI Agents                :m5c, 18, 1
    W20 Agentic Systems          :m5d, 19, 1
    section M6 Security & Integration
    W21 Security Engineering     :m6a, 20, 1
    W22 API Standardization      :m6b, 21, 1
    W23 Unified Platform Design  :m6c, 22, 1
    W24 Architecture Design      :m6d, 23, 1
    section Final
    W25-26 Final Revision + Capstone :fin, 24, 2
```

---

## 4. Milestone table

| # | Milestone | Weeks | Target level focus | Definition of done | Project |
| - | --------- | ----- | ------------------ | ------------------ | ------- |
| M1 | Foundations | W1–W4 | Int→Adv | Design & consume large-scale secure APIs; understand platform communication (`learning_plan.md` L151,L245) | Mini: Unified API client |
| M2 | Platform Engineering | W5–W8 | Int→Adv | Explain how platforms/gateways are built; enterprise integration patterns (L302,L329) | Mini: Gateway policy lab |
| M3 | SIEM & Observability | W9–W12 | Adv/Int | SIEM internals + large-scale log processing + OTel observability (L373,L400,L427) | Medium: Log pipeline + dashboards |
| M4 | Data Platforms | W13–W16 | Int | Kafka + pipelines + SIEM integrations (L460–L521) | Medium: Streaming normalization pipeline |
| M5 | MCP & AI Systems | W17–W20 | Adv/Int | Build MCP integrations; reason about agents (L563,L588) | Large: SIEM MCP server + agent |
| M6 | Security & Integration | W21–W24 | Adv | Security eng + API standardization + unified platform + architecture (L680,L705) | Large: capstone design |
| Cap | Capstone | W24–W26 | Adv | Unified Security Platform / AI Security Agents (`init.md` L1008–L1016) | Capstone: unified platform |

Capstone build path (`init.md` L986–L1016): GitHub MCP → SIEM MCP → Splunk MCP → K8s MCP → API Standardization Layer → Unified Security Platform → AI Security Agents.

---

## 5. Revision & catch-up plan (`learning_plan.md` L52–L58, L335–L343, L525–L533, L726–L738)

- **Weekly:** 2 buffer days absorb missed topics; catch-up slot each week.
- **Monthly revision:** W8 (after M2), W16 (after M4) — revision, notes, missing topics, hands-on, docs reading.
- **Final:** W25–W26 — full revision, gap-fill, notes repository, architectural review.
- **Catch-up rule:** missed topics → same week's buffer; missed weeks → next monthly revision.

---

## 6. Per-topic target levels (`learning_plan.md` L743–L773; cross-check `init.md` L878–L906)

| Topic | Target | Topic | Target |
| ----- | ------ | ----- | ------ |
| HTTP | Advanced | Linux | Intermediate |
| REST APIs | Advanced | Kubernetes | Intermediate |
| OpenAPI | Advanced | Kafka | Intermediate |
| OAuth2 | Advanced | AI Agents | Intermediate |
| JWT | Advanced | Agentic Systems | Intermediate |
| API Security | Advanced | GraphQL | Intermediate |
| API Standardization | Advanced | gRPC | Intermediate |
| Distributed Systems | Advanced | Data Pipelines | Intermediate |
| Platform Engineering | Advanced | Observability | Intermediate |
| SIEM | Advanced | Cloud Fundamentals | Intermediate |
| OpenTelemetry | Advanced | Security Engineering | Intermediate |
| MCP | Advanced | RAG | Intermediate |
| MCP Security | Advanced | Documentation & Standards | Intermediate |
| Unified Platform Design | Advanced | Networking | Intermediate |
| Architecture Design | Advanced | | |

---

## 7. What NOT to learn deeply (`learning_plan.md` L775–L784)

Avoid: ten programming languages · K8s expertise · security research · LLM research · every SIEM product · every AI framework. Focus on *why* systems are designed, API standardization, MCP tooling, SIEM ingest/normalize/correlate, secure platform capabilities, and agent↔platform interaction.

---

## 8. Final outcome (`learning_plan.md` L797–L805; `init.md` L1022–L1031)

Graduate can: design standardized API contracts; build/reason about MCP servers & clients; understand SIEM architectures & log pipelines; design secure API/MCP platform capabilities; work with OpenTelemetry & event-driven systems; architect AI-native security platforms; communicate architectural trade-offs at an advanced level.
