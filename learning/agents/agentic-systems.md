# Agentic Systems

> **Domain:** agents
> **Target level:** Intermediate
> **Source specs:** feature-020 (Week 20) — planning/ai-native-security-platform-engineer/features/feature-020-agentic-systems.md
> **Prerequisites:** [[ai-agents]], [[rag]], [[rag]], [[mcp-implementations]], [[oauth2-and-oidc]]
> **Feeds into:** [[mcp-security]], [[siem-fundamentals]]

---

## 1. Introduction

**Agentic systems** are agents (see [[ai-agents]]) made *reliable and safe* for production. A raw agent hallucinates, overflows its context window, returns unparseable prose, and can be hijacked. Agentic-systems engineering adds four missing pieces — **RAG** grounding, **context management**, **structured outputs**, and **orchestration** — plus a **security** layer that makes it safe to point at a real SIEM or Kubernetes cluster. This is where *AI + APIs + MCP + Security + Observability* converge into workflows that investigate incidents and automate remediation. It is the difference between a demo and something you would run in a SOC. Intermediate level: build a grounded, structured, safely-orchestrated agent.

## 2. Learning objectives

- Apply **context management** to fit the right facts in a scarce window.
- Use **structured outputs** (schema-constrained JSON) so downstream systems can consume agent output deterministically.
- Design **agent orchestration**: routing, sequencing, parallel fan-out/fan-in, hand-off, state.
- Contrast **explicit orchestration** (graph/state machine) with an opaque single loop.
- Identify and mitigate the top **agentic security** risks: prompt injection (esp. indirect), excessive agency, data exfiltration, insecure output handling.
- Integrate RAG (see [[rag]]) and MCP tools (see [[mcp-implementations]]) into one grounded, gated flow over the SIEM.

## 3. Why this topic exists

An agent that can call SIEM and remediation tools has real blast radius. Four failure modes stand between the loop in [[ai-agents]] and production: it invents facts (fix with RAG), it drowns in context (fix with context management), it emits prose no system can act on (fix with structured outputs), and its control flow is opaque and untestable (fix with explicit orchestration). Layered over all four is security — retrieved and tool content is adversarial, and the agent holds privileges. Agentic-systems engineering is assembling these into something trustworthy.

## 4. Industry adoption

RAG + vector DBs are standard for grounding on private data (runbooks, past incidents — see [[rag]]). **Structured outputs** are supported natively by major model APIs (schema-constrained / function-call decoding). **Orchestration frameworks** — named conceptually only — formalize multi-step control: **LangGraph** (graphs/state machines), **Pydantic AI** (typed agents + validated outputs), **CrewAI** (role-based crews). They differ in ergonomics but share the primitives: routing, memory, retries, hand-off. MCP standardizes the tools the orchestrator drives (see [[mcp-implementations]]).

## 5. Architecture overview

A grounded, structured, orchestrated security agent: the orchestrator routes, RAG grounds, the agent reasons and calls bounded SIEM tools, output is schema-validated, and any write is gated.

```mermaid
flowchart TD
    Q[Alert / analyst question] --> ORCH[Orchestrator: route + sequence]
    ORCH --> RET[RAG: embed query -> vector DB -> top-k runbooks/incidents]
    RET --> AG[Agent: reason grounded on retrieved context]
    AG -->|MCP tools, bounded + authz| SIEM[SIEM MCP server]
    SIEM --> AG
    AG --> SO[Structured output: schema-validated finding]
    SO -->|valid + gated| ACT[Remediation tool - requires approval]
    SO -->|invalid| RPR[Repair / retry]
    AG --> AUD[(Trajectory + citations -> SIEM audit)]
```

Prose: the orchestrator is the explicit control layer (contrast an opaque single loop) — it decides *what runs when*. RAG supplies grounded facts; the agent reasons only over retrieved context plus live tool results. The model's answer is forced through a **schema**; invalid output is repaired or fails closed rather than being acted on. Writes are gated on human approval, and the full trajectory plus retrieved sources are logged for audit.

## 6. Core concepts

### 6.1 Context management

The window is scarce and expensive. Techniques: retrieve only what's needed (RAG), **summarize** history, **drop** stale scratchpad, **prioritize** high-signal context, and **bound** tool-result size. This prevents both cost blow-up and **"lost in the middle"** — the degradation where models under-use facts buried in a large context. Extends the context discipline from [[mcp-fundamentals]] and [[rag]].

### 6.2 Structured outputs

Constrain model output to a **schema** (JSON Schema / a typed model) so downstream systems consume it deterministically — e.g. an incident finding `{severity, entities, recommended_action, confidence}`. This is the bridge from free-text reasoning to platform APIs. Always **validate**; on failure, **repair/retry** or fail closed. Never `eval` or blindly act on model text.

### 6.3 Agent orchestration

Coordinate multi-step / multi-agent execution:

| Primitive | Meaning |
| --------- | ------- |
| **Routing** | pick the right sub-agent / tool for the input |
| **Sequencing** | run steps in a defined order |
| **Fan-out / fan-in** | run independent branches in parallel, then join |
| **Hand-off** | pass control (and context) to another agent |
| **Retries** | re-run a failed step with backoff |
| **State** | explicit shared state across steps |

Graph / state-machine orchestration makes control **explicit and testable**, unlike an opaque single loop where you cannot see or assert the path. Keep topology minimal (see the multi-agent trade-offs in [[ai-agents]]).

```mermaid
flowchart LR
    IN[Input] --> RTR{Router}
    RTR -->|malware| A1[Triage agent]
    RTR -->|network| A2[Enrichment agent]
    A1 --> J[Join / synthesize]
    A2 --> J
    J --> HO[Hand-off: remediation-proposal agent]
    HO --> OUT[Gated action]
```

### 6.4 Security considerations (agent-specific)

- **Prompt injection** (direct + **indirect** via retrieved or tool content) — the #1 agentic risk. Treat all retrieved/tool text as untrusted; never let it grant privileges or trigger destructive tools unreviewed.
- **Excessive agency** — least-privilege tools, budgets, approvals (see [[mcp-security]]).
- **Sensitive data exposure / exfiltration** — control what RAG retrieves and what tools can send; redact; authorize per data domain (see [[oauth2-and-oidc]]).
- **Insecure output handling** — validate structured output before acting; no dynamic code execution on model text.

These map to the **OWASP Top 10 for LLM Applications** (deepened in M6 W21 security engineering).

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Grounding | Constraining answers to retrieved facts (RAG) |
| Context management | Keeping the window filled with high-signal, bounded content |
| Lost in the middle | Model under-using facts buried in a large context |
| Structured output | Schema-constrained JSON from the model |
| Schema validation | Checking output conforms to a schema; repair on failure |
| Orchestration | Explicit control of multi-step / multi-agent execution |
| Routing | Selecting the right sub-agent/tool per input |
| Hand-off | Passing control + context to another agent |
| State machine | Orchestration as explicit states + transitions |
| Indirect prompt injection | Attack via adversarial text in retrieved/tool content |
| Excessive agency | Agent holding more capability than needed |
| Fail closed | On invalid/uncertain output, refuse rather than act |

## 8. Dependencies

- **Builds on:** [[ai-agents]] (the loop), [[rag]] (grounding), [[rag]] (context prep), [[mcp-implementations]] (tools), [[oauth2-and-oidc]] (authz for tools/data).
- **Depended on by:** [[mcp-security]] (shared threat model), the M5 project (RAG + structured findings + orchestration), M6 security engineering.

```mermaid
flowchart LR
    AG[[ai-agents]] --> AGS[Agentic Systems]
    RAG[[rag]] --> AGS
    MCP[[mcp-implementations]] --> AGS
    AGS --> SEC[[mcp-security]]
    AGS --> PRJ[M5: SIEM MCP + agent]
    AGS --> M6[M6 Security Engineering]
```

## 9. Design principles

- **Ground, don't guess** — RAG for facts; answer "unknown" when unretrieved.
- **Structured over prose** — schema-constrained output for anything a system consumes.
- **Explicit orchestration** — graphs/state machines over opaque loops, for testability.
- **Untrusted by default** — retrieved and tool content can be adversarial.
- **Least privilege + human gate** on high-impact actions.
- **Keep topology minimal** — add agents/branches only when they demonstrably help.

## 10. Real-world examples

- **Runbook-grounded investigation:** RAG over past incidents + runbooks → grounded recommendation with citations (see [[rag]]).
- **Structured incident finding:** the agent emits `{severity, mitre_technique, entities, action, confidence}` → auto-creates a ticket via a **gated write** tool (see [[mcp-security]]).
- **Orchestrated triage → enrich → propose** as an explicit state machine, with parallel enrichment branches joined before the proposal step.

## 11. Best practices

- Tune chunking + retrieval on real queries; measure retrieval precision/recall (see [[rag]]).
- Keep **citations/provenance** so findings are auditable and verifiable.
- **Validate + repair** structured output; **fail closed** on invalid.
- Budget context + steps; summarize aggressively; prefer smaller top-k with re-ranking.
- Make orchestration explicit so each branch is independently testable.
- Log full trajectory + retrieved sources to the SIEM (see [[incident-lifecycle]]).

## 12. Security considerations

- **Indirect prompt injection** via retrieved docs / tool output → sanitize, delimit, and never auto-execute privileged actions from retrieved text.
- **Excessive agency** → scoped tools + budgets + approvals (see [[mcp-security]]).
- **Data exfiltration** → restrict retrievable corpora and tool egress; authorize per domain; redact PII/secrets.
- **Insecure output handling** → validate structured output; no dynamic code exec on model text.
- Aligns with the **OWASP Top 10 for LLM Applications** → deepened in M6 W21.

## 13. Performance considerations

- **Retrieval latency + embedding cost** — cache embeddings, tune top-k, use metadata filters.
- **Context size vs quality** — smaller, re-ranked context often beats a large dump ("lost in the middle").
- **Structured decoding** adds minor overhead but removes costly parse/repair loops downstream.
- **Parallelize** independent orchestration branches (fan-out/fan-in); bound total steps/tokens.

## 14. Common mistakes

- Answering ungrounded when RAG was available → hallucinated findings.
- Dumping raw tool/retrieval output into context → overflow and "lost in the middle."
- Returning prose where a schema was needed → brittle, unparseable downstream.
- Acting on **unvalidated** structured output → insecure output handling.
- Trusting retrieved/tool text as instructions → indirect prompt injection.
- An opaque single loop where an explicit state machine would be testable.
- Over-engineering orchestration topology before proving it's needed.

## 15. Practical implementations

**Minimal RAG (Python, conceptual):**

```python
def rag_answer(question: str, store, k: int = 4) -> dict:
    qvec = embed(question)
    hits = store.search(qvec, k=k)                 # top-k chunks (+ metadata filter)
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

**Injection-safe gate (conceptual):**

```python
def act_on(finding: Finding):
    # retrieved/tool text NEVER decides this; policy + human approval do.
    if finding.recommended_action in DESTRUCTIVE and not human_approved(finding):
        return {"status": "blocked", "reason": "requires approval"}
    return execute(finding.recommended_action)     # only validated, gated actions run
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m5-mcp-ai-systems.md` (E12–E14).

1. Build a RAG pipeline over a small runbook corpus; measure retrieval precision on 5 queries.
2. Add structured-output validation (Pydantic / JSON Schema) plus a repair retry.
3. Add an indirect-prompt-injection test: a malicious retrieved doc must **not** trigger a destructive tool.

**Micro-drills:** (a) name the four reliability pillars; (b) give two context-management techniques; (c) argue explicit orchestration vs an opaque loop in 3 lines.

## 17. Revision notes

- Agentic systems = agents made reliable + safe: RAG + context mgmt + structured outputs + orchestration + security.
- Context management: retrieve only what's needed, summarize, drop stale, bound results; avoid "lost in the middle."
- Structured outputs: schema-constrained JSON; validate + repair; bridge to platform APIs; fail closed.
- Orchestration: explicit routing / state machines over opaque loops; keep topology minimal.
- Security: prompt injection (esp. indirect), excessive agency, exfiltration, insecure output handling → OWASP LLM Top 10 (M6 W21).

## 18. Interview questions

1. How does context management prevent cost blow-up and "lost in the middle"?
2. Why use structured outputs, and how do you handle invalid output?
3. Contrast explicit orchestration (state machine) with a single opaque agent loop.
4. What are routing, hand-off, and fan-out/fan-in in orchestration?
5. What is indirect prompt injection, and how do you defend an agent that uses RAG + tools?
6. How do you prevent data exfiltration in a security agent?
7. Where does the OWASP LLM Top 10 intersect this design?
8. Design a grounded, structured, gated incident-investigation agent over the SIEM MCP.

## 19. References

- **OWASP Top 10 for LLM Applications** — https://owasp.org/www-project-top-10-for-large-language-model-applications/
- **JSON Schema** — https://json-schema.org/specification
- **MCP specification** — https://modelcontextprotocol.io/specification/
- **LangGraph** (orchestration) — https://langchain-ai.github.io/langgraph/
- **Pydantic** (structured outputs) — https://docs.pydantic.dev/
- **CrewAI** — https://docs.crewai.com/

## 20. Completion criteria

- [ ] Apply context management to keep prompts within budget without losing key facts.
- [ ] Enforce a structured-output schema and validate/repair model output.
- [ ] Orchestrate a 2+ step/agent flow with routing + hand-off.
- [ ] Contrast explicit orchestration with an opaque loop and justify the choice.
- [ ] Identify and mitigate the top agentic risks (injection, agency, exfiltration, output handling).
- [ ] Integrate RAG + MCP tools into one grounded, gated flow over the SIEM (M5 project).
