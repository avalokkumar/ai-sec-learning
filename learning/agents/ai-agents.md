# AI Agents

> **Domain:** agents
> **Target level:** Intermediate
> **Source specs:** feature-019 (Week 19) — planning/ai-native-security-platform-engineer/features/feature-019-ai-agents.md
> **Prerequisites:** [[mcp-fundamentals]], [[mcp-implementations]], [[incident-lifecycle]], [[rag]]
> **Feeds into:** [[agentic-systems]], [[rag]], [[mcp-security]]

---

## 1. Introduction

An **AI agent** is an LLM running in a loop with **tools** and **memory**, pursuing a goal. It observes state, reasons about what to do, chooses an action (usually a **tool call** exposed via [[mcp-fundamentals]]), observes the result, and repeats until the goal is met or a budget is exhausted. In this platform the agent sits at the top of the stack — *Users → AI Agents → MCP → Standardized APIs → SIEM/Tools* — and the payoff is agents that **investigate incidents, query security data, and automate remediation**. This is an Intermediate topic: learn the patterns, trade-offs, and safe-deployment discipline, not frontier research.

## 2. Learning objectives

- Explain the **perceive → reason → act → observe** agent loop and bound it.
- Contrast agent **architectures**: ReAct, plan-and-execute, reflection, supervisor/router.
- Contrast **planning** strategies (single-shot vs iterative/re-plan) by task determinism.
- Distinguish **short-term** memory (context/scratchpad) from **long-term** memory (vector/DB).
- Decide between a fixed **workflow** and an autonomous **agent** and justify the choice.
- Describe a **multi-agent** pattern (supervisor/worker) and name its failure modes.
- Explain how **tools** are exposed (MCP) and selected by the model.
- Define an **evaluation** approach for a security-investigation agent.

## 3. Why this topic exists

Tools plus a protocol (MCP) are not enough — something must **decide** which tool to call, in what order, with what plan and memory, and know when to stop. Agents are that decision layer. Without understanding their architectures and failure modes you cannot deploy them safely against real security systems, where a wrong action (or a hijacked one) has real blast radius.

## 4. Industry adoption

Security operations increasingly pilot **triage** and **investigation** agents that cluster alerts, pivot across logs, and draft incident summaries. Agent frameworks standardize the loop, memory, and tool binding — named here conceptually only: **LangGraph** (graphs/state machines), **Pydantic AI** (typed agents), **OpenAI Agents SDK**, **CrewAI** (roles/crews), **AutoGen** (conversational multi-agent). They differ in ergonomics but share the same primitives. MCP standardizes the tools themselves (see [[mcp-implementations]]).

## 5. Architecture overview

A security investigation agent: goal in, bounded reasoning loop, tools via an MCP client, long-term memory via RAG, and a **gated** write path for anything destructive.

```mermaid
flowchart TD
    G[Goal: investigate alert #123] --> AG[Agent loop: reason]
    AG -->|tool: search_logs| MCP[MCP Client]
    MCP --> S[SIEM MCP server]
    S --> AG
    AG -->|retrieve facts| MEM[(Long-term memory / RAG)]
    AG -->|need input| ELI[Elicitation to analyst]
    AG --> OUT[Structured finding + recommended action]
    OUT -->|gated: requires approval| ACT[Remediation tool]
```

Prose: the loop reasons over a **scratchpad**, emits either a tool call or a final answer, and folds each observation back into context. Reads (querying the SIEM) run freely; writes (remediation) are gated behind human approval. Every step is traced for audit.

## 6. Core concepts

### 6.1 Agent architectures

| Architecture | Loop | Best for |
| ------------ | ---- | -------- |
| **ReAct** | Thought → Action (tool) → Observation → repeat | general, exploratory tasks |
| **Plan-and-execute** | plan all steps up front, then execute | multi-step tasks; cheaper reasoning |
| **Reflection / critic** | act, then self-review and retry on failure | quality-sensitive output |
| **Router / supervisor** | a controller dispatches to specialized sub-agents | heterogeneous sub-tasks |

### 6.2 Planning

Decompose a goal into steps. **Single-shot** plans are cheap but brittle; **iterative** planning (re-plan after each observation) adapts but costs more tokens and latency. Choose by task determinism: known, stable path → plan once; uncertain, branching path → re-plan.

### 6.3 Memory

- **Short-term:** the context window plus a scratchpad of recent steps — bounded (see context management in [[agentic-systems]]). Summarize/compress to fit.
- **Long-term:** an external store (vector DB / relational) retrieved on demand — this is [[rag]]. Facts live here, not in the model's parameters.

### 6.4 Workflows vs agents

- **Workflow:** predefined steps/branches, LLM used at fixed points. Predictable, testable, cheaper. Preferred when the path is known.
- **Agent:** the model decides the path dynamically. Flexible but less predictable. Use only when the task genuinely needs autonomy.

This is a key engineering judgment: **do not reach for an autonomous agent when a workflow suffices.**

### 6.5 Multi-agent systems

Multiple specialized agents (e.g., triage, enrichment, remediation) coordinated by a **supervisor** or via message passing.

- **Benefits:** separation of concerns, parallelism.
- **Costs:** coordination overhead, error propagation, harder evaluation, higher token spend.

Prefer the simplest topology that works.

### 6.6 Tool usage

Tools are exposed via **MCP**. The model reads `tools/list`, selects a tool, and emits typed arguments; the runtime executes (`tools/call`) and returns the result. Good tool design — clear names, typed schemas, bounded result size — directly improves agent reliability. See [[mcp-implementations]].

### 6.7 Evaluations

Measure agents on **task success, groundedness, tool-call correctness, cost/latency, and safety**. Techniques: golden test cases with expected outcomes, **trajectory** (step-by-step) evaluation, LLM-as-judge (with caution), and regression suites in CI. For a security agent: did it find the real incident? did it avoid unsafe actions?

## 7. Important terminologies

| Term | Meaning |
| ---- | ------- |
| Agent loop | The perceive→reason→act→observe cycle the LLM runs |
| ReAct | Reason+Act pattern: interleave thoughts and tool actions |
| Plan-and-execute | Produce a full plan, then run its steps |
| Reflection | Agent critiques and retries its own output |
| Scratchpad | Short-term working memory of recent steps in context |
| Tool call | A model-emitted request to invoke an MCP tool |
| Supervisor | A controller agent that routes to worker sub-agents |
| Trajectory | The full ordered record of an agent's steps |
| Step budget | Hard cap on loop iterations to prevent runaway |
| Excessive agency | An agent having more capability/permission than needed |
| LLM-as-judge | Using a model to score another model's output |

## 8. Dependencies

- **Builds on:** [[mcp-fundamentals]] / [[mcp-implementations]] (how agents get tools), [[incident-lifecycle]] (what a security agent automates), [[rag]] (memory/retrieval prep).
- **Depended on by:** [[agentic-systems]] (RAG, orchestration, structured outputs, security), the M5 project (agent driving the SIEM MCP), M6 platform-level agent workflows.

```mermaid
flowchart LR
    MCP[[mcp-implementations]] --> AGENTS[AI Agents]
    IL[[incident-lifecycle]] --> AGENTS
    CE[[rag]] --> AGENTS
    AGENTS --> AGS[[agentic-systems]]
    AGENTS --> RAG[[rag]]
    AGENTS --> PRJ[M5: SIEM MCP + agent]
```

## 9. Design principles

- **Prefer workflows to autonomy** unless the task needs dynamic decisions.
- **Bound everything** — steps, tokens, tool scope, result size.
- **Ground with tools/RAG** — do not rely on the model's parametric memory for facts.
- **Observe + evaluate** — trace every step; keep a regression eval suite as a release gate.
- **Human-in-the-loop** for destructive actions (tool gating, see [[mcp-security]]).

## 10. Real-world examples

- **Alert triage agent:** clusters and prioritizes SIEM alerts, drafts an incident summary (see [[incident-lifecycle]]).
- **Investigation agent:** pivots across logs via the SIEM MCP, correlates, recommends containment — remediation approval-gated.
- **Multi-agent SOC:** triage → enrichment → remediation-proposal agents under a supervisor.

## 11. Best practices

- Keep the scratchpad **summarized** to protect the context window.
- Make tools **idempotent** and confirmable; separate **read** from **write**.
- Start **single-agent**; add multi-agent only when it demonstrably helps.
- **Version** prompts and tools; treat eval scores as a release gate.
- Log full **trajectories** to the SIEM for audit and debugging (see [[security]]).

## 12. Security considerations

- **Prompt injection** in tool/resource output can hijack the agent's plan → gate high-impact tools, never auto-escalate. Deepened in [[mcp-security]] and [[agentic-systems]].
- **Excessive agency** → least-privilege tools + budgets + approvals.
- **Data exfiltration** → restrict what memory and tools can read and send.
- **Auditability** → every action attributable to the agent *and* the originating user.

## 13. Performance considerations

- Token/latency cost grows with loop length and multi-agent chatter — cap steps, prefer plans, cache retrieval.
- Parallelize independent tool calls; stream long results.
- Right-size the model per step — a cheap model for routing, a stronger one for synthesis.

## 14. Common mistakes

- Using an autonomous agent where a **workflow** would be predictable and cheaper.
- No **step/tool budget** → runaway loops calling the same tool forever.
- Stuffing raw tool output into context → window overflow and "lost in the middle."
- Auto-executing **write** actions from model reasoning without a human gate.
- Adding multiple agents before proving a single agent is insufficient.
- Shipping without a **regression eval** suite, so quality silently drifts.

## 15. Practical implementations

**ReAct-style loop with MCP tools (Python, conceptual):**

```python
def agent(goal: str, tools, memory, max_steps: int = 8):
    scratch = [f"GOAL: {goal}"]
    for _ in range(max_steps):                      # bound the loop
        step = llm_decide(scratch, tools.schemas)   # -> {"tool": "...", "args": {...}} or {"final": ...}
        if step.get("final"):
            return step["final"]
        result = tools.call(step["tool"], step["args"])   # MCP tools/call
        scratch.append(summarize(result))                 # keep context bounded
    return {"status": "incomplete", "reason": "step budget exhausted"}
```

**Workflow vs agent decision (conceptual):**

```python
# Known, fixed path -> workflow (predictable, testable, cheap):
def triage_workflow(alert):
    ctx = search_logs(alert.query)          # fixed step 1
    score = classify(ctx)                   # fixed step 2
    return route(score)                     # fixed step 3
# Only when the path must be decided at runtime do you hand control to an agent loop.
```

## 16. Hands-on exercises

See `planning/ai-native-security-platform-engineer/exercises/m5-mcp-ai-systems.md` (E9–E11).

1. Implement a bounded ReAct loop over 2 MCP tools; add a step budget + kill switch.
2. Add short-term memory summarization to keep context under a token budget.
3. Write 5 evaluation cases for an investigation agent (success + safety checks).

**Micro-drills:** (a) given a task, argue workflow vs agent in 3 lines; (b) list two mechanisms to stop a runaway loop; (c) sketch a supervisor/worker topology for SOC triage and name two failure modes.

## 17. Revision notes

- Agent = LLM in a loop with tools (MCP) + memory pursuing a goal.
- Architectures: ReAct, plan-and-execute, reflection, supervisor/router.
- Memory: short-term (context/scratchpad, bounded) vs long-term (vector/DB → RAG).
- Workflow (fixed path, predictable) vs agent (dynamic path) — prefer workflow when possible.
- Multi-agent adds power + cost/failure modes — keep it simple.
- Evaluate on success/groundedness/tool-correctness/cost/safety; gate destructive actions; audit trajectories.

## 18. Interview questions

1. Describe the agent loop and contrast ReAct vs plan-and-execute.
2. Short-term vs long-term memory — how do you keep context bounded?
3. When do you choose a fixed workflow over an autonomous agent?
4. What are the trade-offs of a multi-agent system vs a single agent?
5. How are tools exposed to an agent, and what makes a tool "agent-friendly"?
6. How would you evaluate a security-investigation agent?
7. How do you prevent excessive agency and prompt-injection-driven actions?
8. An agent loops forever calling the same tool — give two mechanisms to stop it.

## 19. References

- **MCP specification** — https://modelcontextprotocol.io/specification/
- **LangGraph** — https://langchain-ai.github.io/langgraph/
- **Pydantic AI** — https://ai.pydantic.dev/
- **OpenAI Agents SDK** — https://openai.github.io/openai-agents-python/
- **CrewAI** — https://docs.crewai.com/
- **AutoGen** — https://microsoft.github.io/autogen/

## 20. Completion criteria

- [ ] Explain the perceive→reason→act→observe loop and how to bound it.
- [ ] Contrast ReAct, plan-and-execute, reflection, and supervisor architectures.
- [ ] Distinguish short-term vs long-term memory and describe summarization.
- [ ] Justify a workflow-vs-agent choice for a given task.
- [ ] Describe a supervisor/worker multi-agent pattern and two failure modes.
- [ ] Explain MCP tool exposure and model tool selection.
- [ ] Define an evaluation approach (success + safety) for an investigation agent.
- [ ] Build a bounded single agent that drives the SIEM MCP with gating (M5 project).
