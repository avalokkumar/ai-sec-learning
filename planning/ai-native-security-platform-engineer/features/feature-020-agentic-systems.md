# Feature 020 — Agentic Systems: RAG, Context Management, Structured Outputs, Agent Orchestration, Security Considerations (Week 20)

> **Milestone:** M5 MCP & AI Systems · **Week:** 20 · **Source:** `docs/learning_plan.md` L614–L630; depth from `docs/init.md` L33–L39 (RAG/Memory/Vector DB in the stack), L586–L604 (RAG in Level 6), L1016,L1029 (AI security agents/workflows).
> **Week level (source):** **Intermediate** (`learning_plan.md` L620–L622).

---

## Title & Objectives

**Title:** Making agents reliable and safe — RAG, context management, structured outputs, orchestration, and security.

**Objectives:**

- Explain **RAG** (retrieval-augmented generation): chunk → embed → retrieve → ground.
- Apply **context management** to fit relevant info in the window (extends feature-013/017).
- Use **structured outputs** (schema-constrained JSON) to make agent output reliable + machine-usable.
- Design **agent orchestration** (single/multi-agent coordination, routing, hand-off).
- Address the **security considerations** unique to agentic systems (prompt injection, excessive agency, data exfiltration) — closes the M5 security thread.

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Build a RAG pipeline: chunk → embed → vector store → retrieve → ground the answer |
| C2 | Apply context management to keep prompts within budget without losing key facts |
| C3 | Enforce a structured output schema and validate/repair model output |
| C4 | Orchestrate a 2+ step/agent flow with routing + hand-off |
| C5 | Identify + mitigate the top agentic security risks (injection, agency, exfiltration) |
| C6 | Explain where RAG/Memory/Vector-DB sit in the platform stack (`init.md` L33–L39) |

## Dependencies

- **Prereq:** feature-019 (agents), feature-017/018 (MCP tools), feature-013 (chunking/compression), feature-003 (authz for tools/data).
- **Feeds:** M5 project (RAG + structured findings + orchestration), M6 (platform-level agent + security, `learning_plan.md` L648–L655 security engineering).

```mermaid
flowchart LR
    F019 & F013 & F018 --> F020[Agentic Systems]
    F020 --> PRJ[M5 SIEM MCP + agent]
    F020 --> M6[M6 Security Engineering]
```

## Concepts covered (from `learning_plan.md` L626–L630)

RAG · Context management · Structured outputs · Agent orchestration · Security considerations. (Plus `init.md` L33–L39 RAG/Memory/Vector DB stack; L586–L604 RAG/reasoning.)

---

## 1. Introduction

**Agentic systems** are agents (feature-019) made *reliable and safe* for production: they ground answers with **RAG**, manage **context** so the model sees the right facts, emit **structured outputs** other systems can consume, are **orchestrated** across steps/agents, and are hardened against agent-specific attacks. In the platform, this is where *AI + APIs + MCPs + Security + Observability* converge (`init.md` L260) into workflows that *investigate incidents and automate remediation* (`init.md` L1029). Level: **Intermediate** (`learning_plan.md` L622).

## 2. Why this topic exists

A raw agent hallucinates, overflows context, returns unparseable prose, and can be hijacked. Agentic-systems engineering adds the four missing pieces — grounding (RAG), context discipline, structured I/O, orchestration — plus the security layer that makes it safe to point at real SIEM/K8s. This is the difference between a demo and something you'd run in a SOC.

## 3. Historical background

- **RAG** — retrieve relevant documents and put them in context instead of relying on parametric memory; reduces hallucination + enables fresh/private data.
- **Structured outputs** — from "please return JSON" → schema-constrained/function-call decoding that guarantees valid structure.
- **Orchestration** — graph/state-machine frameworks (LangGraph etc., `init.md` L610) formalize multi-step/multi-agent control.

## 4. Industry adoption

RAG + vector DBs (`init.md` L37) are standard for grounding on private data (e.g., runbooks, past incidents). Structured outputs are supported natively by major model APIs. Orchestration frameworks (feature-019) provide routing, memory, and retries.

## 5. Core concepts

### 5.1 RAG (retrieval-augmented generation)

Pipeline: **chunk** documents (feature-013) → **embed** into vectors → store in a **vector DB** (`init.md` L37) → at query time, embed the query, **retrieve** top-k similar chunks, and **ground** the model on them. Improves accuracy on private/fresh data (runbooks, prior incidents) and cites sources.

- **Chunking strategy** drives quality — too big wastes context, too small loses meaning (feature-013).
- **Retrieval quality** = embeddings + similarity + optional re-ranking + metadata filters.
- **Grounding discipline:** instruct the model to answer *only* from retrieved context; return "unknown" otherwise.

### 5.2 Context management

The window is scarce (feature-017). Techniques: retrieve only what's needed (RAG), summarize history, drop stale scratchpad, prioritize high-signal context, and bound tool results. Prevents both cost blowup and "lost in the middle" degradation.

### 5.3 Structured outputs

Constrain model output to a schema (JSON Schema / typed model) so downstream systems can consume it deterministically — e.g., an incident finding `{severity, entities, recommended_action, confidence}`. Validate; on failure, repair/retry. This is the bridge from free-text reasoning to platform APIs (M6 standardization).

### 5.4 Agent orchestration

Coordinate multi-step/multi-agent execution: routing (pick the right sub-agent/tool), sequencing, parallel fan-out/fan-in, hand-off, retries, and state. Graph/state-machine orchestration makes control explicit + testable (contrast with an opaque single loop). Keep topology minimal (feature-019 §multi-agent).

### 5.5 Security considerations (agent-specific)

- **Prompt injection** (direct + indirect via retrieved/tool content) — the #1 agentic risk; treat all retrieved/tool text as untrusted, never let it grant privileges or trigger destructive tools unreviewed.
- **Excessive agency** — least-privilege tools, budgets, approvals (feature-018/019).
- **Sensitive data exposure / exfiltration** — control what RAG can retrieve + what tools can send; redact; authorize per data domain (feature-003).
- **Insecure output handling** — validate structured output before acting on it; don't `eval` model text.
- Maps to OWASP LLM Top 10 (developed further in M6 W21 security engineering).

## 6. Architecture — grounded, structured, orchestrated security agent

```mermaid
flowchart TD
    Q[Alert / analyst question] --> ORCH[Orchestrator: route + sequence]
    ORCH --> RET[RAG: embed query -> vector DB -> top-k runbooks/incidents]
    RET --> AG[Agent: reason grounded on retrieved context]
    AG -->|MCP tools| SIEM[SIEM MCP - bounded, authz]
    AG --> SO[Structured output: schema-validated finding]
    SO -->|gated + validated| ACT[Remediation tool - approval]
    AG --> AUD[(Trajectory + citations -> SIEM)]
```

## 7. Components

Chunker + embedder + vector store · retriever/re-ranker · context manager (summarizer/pruner) · structured-output validator · orchestrator (router/state machine) · MCP tool interface · security guards (injection filters, authz, budgets) · audit/observability (feature-010).

## 8. Workflows

- **Ground a question:** chunk+embed corpus (offline) → retrieve top-k → ground → answer w/ citations.
- **Produce an actionable finding:** reason → emit schema-valid JSON → validate → route to gated action.
- **Orchestrate an investigation:** route → retrieve → query SIEM → synthesize → propose remediation (approval).
- **Harden:** add injection filtering, per-domain authz, output validation, budgets, audit.

## 9. Design principles

- **Ground, don't guess** — RAG for facts; answer "unknown" when unretrieved.
- **Structured over prose** — schema-constrained outputs for anything a system consumes.
- **Explicit orchestration** — graphs/state machines over opaque loops for testability.
- **Untrusted-by-default** — retrieved + tool content can be adversarial.
- **Least privilege + human gate** on high-impact actions.

## 10. Best practices

- Tune chunking + retrieval on real queries; measure retrieval precision/recall.
- Keep citations/provenance so findings are auditable + verifiable.
- Validate + repair structured output; fail closed on invalid.
- Budget context + steps; summarize aggressively; prefer smaller top-k with re-ranking.
- Log full trajectory + retrieved sources to SIEM (feature-008/010).

## 11. Security considerations

- **Indirect prompt injection** via retrieved docs/tool output → sanitize, delimit, never auto-execute privileged actions from retrieved text.
- **Excessive agency** → scoped tools + budgets + approvals.
- **Data exfiltration** → restrict retrievable corpora + tool egress; authorize per domain; redact PII/secrets.
- **Insecure output handling** → validate structured output; no dynamic code exec.
- Aligns with OWASP LLM Top 10 → deepened in M6 W21 (`learning_plan.md` L648–L655).

## 12. Performance considerations

- Retrieval latency + embedding cost — cache embeddings, tune top-k, use metadata filters.
- Context size vs quality — smaller, re-ranked context often beats large dumps ("lost in the middle").
- Structured decoding adds minor overhead but removes costly parse/repair loops downstream.
- Parallelize independent orchestration branches; bound total steps/tokens.

## 13. Real-world examples

- **Runbook-grounded investigation:** RAG over past incidents + runbooks → grounded recommendation with citations.
- **Structured incident finding:** agent emits `{severity, mitre_technique, entities, action, confidence}` → auto-creates a ServiceNow ticket (gated write, feature-018).
- **Orchestrated triage→enrich→propose** flow as an explicit state machine.

## 14. Practical implementations

**Minimal RAG (Python, conceptual):**

```python
def rag_answer(question: str, store, k: int = 4) -> dict:
    qvec = embed(question)
    hits = store.search(qvec, k=k)                 # top-k chunks (+metadata filter)
    context = "\n\n".join(h.text for h in hits)    # bounded, high-signal (context mgmt)
    ans = llm_grounded(question, context)          # instruct: answer ONLY from context
    return {"answer": ans, "sources": [h.id for h in hits]}   # provenance for audit
```

**Structured output with validation (conceptual):**

```python
from pydantic import BaseModel

class Finding(BaseModel):
    severity: str            # low|medium|high|critical
    entities: list[str]
    recommended_action: str
    confidence: float

def finding_from(llm_json: str) -> Finding:
    return Finding.model_validate_json(llm_json)   # fail-closed on invalid; repair/retry upstream
```

## 15. Interview questions

1. Walk through a RAG pipeline and where quality is won or lost.
2. How does context management prevent cost blowup and "lost in the middle"?
3. Why use structured outputs, and how do you handle invalid output?
4. Contrast explicit orchestration (state machine) vs a single opaque agent loop.
5. What is indirect prompt injection, and how do you defend an agent that uses RAG + tools?
6. How do you prevent data exfiltration in a security agent?
7. Where does the OWASP LLM Top 10 intersect this design?

## 16. Quiz questions (answers in `quizzes/m5-mcp-ai-systems-answers.md`)

- **(I · MCQ)** RAG primarily reduces: (a)latency (b)hallucination on private/fresh data (c)token cost (d)network hops
- **(I · MCQ)** Schema-constrained JSON from a model is called: (a)sampling (b)structured output (c)a resource (d)a root
- **(I · Conceptual)** Why treat retrieved documents as untrusted input?
- **(I · Scenario)** Design a grounded, structured, gated incident-investigation agent over the SIEM MCP.
- **(I · Debugging)** RAG returns irrelevant chunks. List three levers to improve retrieval quality.

## 17. Exercises (see `exercises/m5-mcp-ai-systems.md` E12–E14)

1. Build a RAG pipeline over a small runbook corpus; measure retrieval precision on 5 queries.
2. Add structured-output validation (Pydantic/JSON Schema) + a repair retry.
3. Add an indirect-prompt-injection test: a malicious retrieved doc must NOT trigger a destructive tool.

## 18. Milestone exercises (M5 project)

- Complete the agentic system: RAG-grounded investigation, schema-validated finding, gated remediation, injection defense, trajectory + sources logged.

## 19. References (official)

- **MCP** — <https://modelcontextprotocol.io/specification/> (`init.md` L852)
- **OWASP Top 10 for LLM Applications** — <https://owasp.org/www-project-top-10-for-large-language-model-applications/>
- **LangGraph (orchestration)** — <https://langchain-ai.github.io/langgraph/> (`init.md` L610)
- **Pydantic (structured outputs)** — <https://docs.pydantic.dev/> (`init.md` L612)
- **JSON Schema** — <https://json-schema.org/specification>

## 20. Revision notes (also `revisions/m5.md`)

- Agentic systems = agents made reliable + safe: RAG + context mgmt + structured outputs + orchestration + security.
- RAG: chunk → embed → vector store → retrieve top-k → ground; quality from chunking + retrieval + grounding discipline.
- Context management: retrieve only what's needed, summarize, bound results.
- Structured outputs: schema-constrained JSON; validate + repair; bridge to platform APIs.
- Orchestration: explicit routing/state machines over opaque loops; keep topology minimal.
- Security: prompt injection (esp. indirect), excessive agency, exfiltration, insecure output handling → OWASP LLM Top 10 (M6 W21).

---

## Recommended target level

**Intermediate** (`learning_plan.md` L622). Build a grounded, structured, safely-orchestrated agent; deep security-engineering treatment continues in M6 W21.

## Completion criteria (Week 20)

- [ ] C1–C6 met.
- [ ] Exercises E12–E14 done.
- [ ] Week-20 quiz ≥ 80%.
- [ ] Agentic system (RAG + structured output + gating + injection defense) working in the M5 project.
- [ ] **M5 milestone gate:** complete the project + assessment (`assessments/m5-mcp-ai-systems.md`).
