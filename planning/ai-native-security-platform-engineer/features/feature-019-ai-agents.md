# Feature 019 — AI Agents: Architectures, Planning, Memory, Workflows, Multi-Agent Systems, Evaluations, Tool Usage (Week 19)

> **Milestone:** M5 MCP & AI Systems · **Week:** 19 · **Source:** `docs/learning_plan.md` L592–L610; depth from `docs/init.md` L580–L630 (Level 6: agents + frameworks), L100–L110 (agents in the platform), L1016,L1029 (AI security agents/workflows).
> **Week level (source):** **Intermediate** (`learning_plan.md` L598–L600).

---

## Title & Objectives

**Title:** How AI agents plan, remember, use tools, coordinate, and get evaluated.

**Objectives:**

- Explain common **agent architectures** (ReAct-style loop, planner–executor, reflection).
- Describe **planning**, **memory** (short-term/context vs long-term), and **workflows** vs autonomous agents.
- Understand **multi-agent systems** (roles, orchestration, hand-off) and their trade-offs.
- Explain **tool usage** via MCP (feature-017/018) and **evaluations** (how to measure agent quality).
- Situate agents in the platform: *"implement AI-agent workflows that investigate incidents, query security data, and automate remediation"* (`init.md` L1029).

## Milestones (checkpoints)

| # | Done when |
| - | --------- |
| C1 | Explain the perceive→reason→act→observe agent loop |
| C2 | Contrast planning strategies (single-shot plan vs iterative/ReAct vs plan-and-execute) |
| C3 | Distinguish short-term (context/scratchpad) vs long-term memory (vector/DB) |
| C4 | Contrast fixed **workflows** vs autonomous **agents** and when to pick each |
| C5 | Describe a multi-agent pattern (supervisor/worker) + its failure modes |
| C6 | Explain how tools are exposed (MCP) and selected by the model |
| C7 | Define an evaluation approach for a security-investigation agent |

## Dependencies

- **Prereq:** feature-017/018 (MCP = how agents get tools), feature-008 (incident lifecycle — what a security agent automates), feature-013 (chunking — memory/retrieval prep).
- **Feeds:** feature-020 (agentic systems: RAG, orchestration, structured outputs, security), M5 project (agent driving the SIEM MCP), M6 (platform-level agent workflows).

```mermaid
flowchart LR
    F017 & F018 & F008 --> F019[AI Agents]
    F019 --> F020[Agentic Systems]
    F019 --> PRJ[M5 SIEM MCP + agent]
```

## Concepts covered (from `learning_plan.md` L604–L610)

Agent architectures · Planning · Memory · Workflows · Multi-agent systems · Evaluations · Tool usage. (Plus `init.md` L586–L604 adds RAG, reasoning; L607–L622 frameworks: LangGraph, Pydantic AI, OpenAI Agents, CrewAI, AutoGen, Mastra, ADK.)

---

## 1. Introduction

An **AI agent** is an LLM in a loop with tools and memory, pursuing a goal: it observes state, reasons, chooses an action (often a **tool call** via MCP), observes the result, and repeats until done. In this role, agents are the top of the stack — *Users → AI Agents → MCP → Standardized APIs → SIEM/Tools* (`init.md` L15–L39) — and the payoff is agents that *investigate incidents, query security data, and automate remediation* (`init.md` L1029). This week is **Intermediate** (`learning_plan.md` L600): understand the patterns and trade-offs, not frontier research.

## 2. Why this topic exists

Tools + a protocol (MCP) aren't enough — something must **decide** which tool to call, in what order, with what plan and memory, and know when to stop. Agents are that decision layer. Understanding their architectures and failure modes is what lets you deploy them safely against real security systems.

## 3. Historical background

- **Tool-augmented LLMs / ReAct** — interleave reasoning + acting.
- **Planner–executor & reflection** — separate planning from execution; self-critique.
- **Frameworks** (`init.md` L607–L622): LangGraph (graphs/state machines), Pydantic AI (typed), OpenAI Agents SDK, CrewAI (roles/crews), AutoGen (conversational multi-agent), Mastra, ADK — different ergonomics, same primitives.

## 4. Industry adoption

Security operations increasingly pilot investigation/triage agents; the source names *AI Security Agents* as an end goal (`init.md` L1016). Frameworks standardize loops, memory, and tool binding; MCP standardizes the tools themselves (feature-018).

## 5. Core concepts

### 5.1 Agent architectures

- **ReAct loop:** Thought → Action (tool) → Observation → repeat. Simple, general.
- **Plan-and-execute:** make a plan up front, then execute steps (better for multi-step, cheaper reasoning).
- **Reflection/critic:** agent reviews its own output, retries on failure.
- **Router/supervisor:** a controller dispatches to specialized sub-agents.

### 5.2 Planning

Decompose a goal into steps. Trade-off: single-shot plans are cheap but brittle; iterative planning (re-plan after each observation) adapts but costs more tokens/latency. Choose by task determinism.

### 5.3 Memory

- **Short-term:** the context window + a scratchpad of recent steps (bounded — feature-017 context mgmt).
- **Long-term:** external store (vector DB / relational) retrieved on demand (feature-020 RAG). Summarize/compress history to fit the window (feature-013 chunking/compression).

### 5.4 Workflows vs agents

- **Workflow:** predefined steps/branches, LLM used at fixed points — predictable, testable, cheaper. Preferred when the path is known.
- **Agent:** the model decides the path dynamically — flexible but less predictable. Use only when the task genuinely needs autonomy. (A key engineering judgment: don't reach for an autonomous agent when a workflow suffices.)

### 5.5 Multi-agent systems

Multiple specialized agents (e.g., triage, enrichment, remediation) coordinated by a supervisor or via message passing. Benefits: separation of concerns, parallelism. Costs: coordination overhead, error propagation, harder evaluation, higher token spend. Prefer the simplest topology that works.

### 5.6 Tool usage

Tools are exposed via **MCP** (feature-017/018). The model selects a tool from `tools/list` and emits arguments; the runtime executes and returns results. Good tool design (clear names, typed schemas, bounded results) directly improves agent reliability.

### 5.7 Evaluations

Measure agents on **task success, groundedness, tool-call correctness, cost/latency, and safety**. Techniques: golden test cases with expected outcomes, trajectory/step evaluation, LLM-as-judge (with caution), regression suites in CI. For security agents: did it find the real incident? did it avoid unsafe actions? (feature-020 security).

## 6. Architecture — a security investigation agent

```mermaid
flowchart TD
    G[Goal: investigate alert #123] --> AG[Agent loop: reason]
    AG -->|tool: search_logs| MCP[MCP Client] --> S[SIEM MCP server]
    S --> AG
    AG -->|retrieve| MEM[(Long-term memory / RAG)]
    AG -->|need input| ELI[Elicitation to analyst]
    AG --> OUT[Structured finding + recommended action]
    OUT -->|gated| ACT[Remediation tool - requires approval]
```

## 7. Components

Agent runtime/loop · planner · memory (short-term scratchpad + long-term store) · tool interface (MCP client) · orchestrator (single or multi-agent) · evaluator/eval harness · observability (trace each step — feature-010).

## 8. Workflows

- **Investigate an incident:** get alert → plan → query SIEM (tools) → enrich (RAG) → summarize finding → propose action (gated) → log trajectory.
- **Add a capability:** expose a new MCP tool → let the agent discover it → add eval cases → measure regression.
- **Contain a runaway agent:** step/tool budget, timeouts, kill switch, human approval on high-impact tools.

## 9. Design principles

- **Prefer workflows to autonomy** unless the task needs dynamic decisions.
- **Bound everything** — steps, tokens, tool scope, result size.
- **Ground with tools/RAG**, don't rely on model memory for facts.
- **Observe + evaluate** — trace every step; keep a regression eval suite.
- **Human-in-the-loop** for destructive actions (feature-018 gating).

## 10. Best practices

- Keep the scratchpad summarized to protect the context window.
- Make tools idempotent + confirmable; separate read from write.
- Start single-agent; add multi-agent only when it demonstrably helps.
- Version prompts + tools; treat eval scores as a release gate.
- Log full trajectories to the SIEM for audit + debugging.

## 11. Security considerations

- **Prompt injection** in tool/resource output can hijack the agent's plan → gate high-impact tools, don't auto-escalate (feature-018).
- **Excessive agency** — least-privilege tools + budgets + approvals.
- **Data exfiltration** — restrict what memory/tools can read + send.
- **Auditability** — every action attributable to the agent + originating user.

## 12. Performance considerations

- Token/latency cost grows with loop length + multi-agent chatter — cap steps, prefer plans, cache retrieval.
- Parallelize independent tool calls; stream long results.
- Right-size the model per step (cheap model for routing, stronger for synthesis).

## 13. Real-world examples

- **Alert triage agent:** clusters + prioritizes SIEM alerts, drafts an incident summary (feature-008).
- **Investigation agent:** pivots across logs via SIEM MCP, correlates, recommends containment (approval-gated).
- **Multi-agent SOC:** triage → enrichment → remediation-proposal agents under a supervisor.

## 14. Practical implementations

**ReAct-style loop with MCP tools (Python, conceptual):**

```python
def agent(goal: str, tools, memory, max_steps: int = 8):
    scratch = [f"GOAL: {goal}"]
    for _ in range(max_steps):                      # bound the loop
        step = llm_decide(scratch, tools.schemas)   # -> {"tool": "...", "args": {...}} or {"final": ...}
        if step.get("final"):
            return step["final"]
        result = tools.call(step["tool"], step["args"])   # MCP tools/call (feature-018)
        scratch.append(summarize(result))                 # keep context bounded (feature-013)
    return {"status": "incomplete", "reason": "step budget exhausted"}
```

**Workflow vs agent decision (conceptual):**

```python
# If the path is known and fixed -> workflow (predictable, testable, cheap):
def triage_workflow(alert):
    ctx = search_logs(alert.query)          # fixed step 1
    score = classify(ctx)                   # fixed step 2
    return route(score)                     # fixed step 3
# Only when the path must be decided dynamically do you hand control to an agent loop.
```

## 15. Interview questions

1. Describe the agent loop and contrast ReAct vs plan-and-execute.
2. Short-term vs long-term memory — how do you keep context bounded?
3. When do you choose a fixed workflow over an autonomous agent?
4. Trade-offs of multi-agent systems vs a single agent?
5. How are tools exposed to an agent, and what makes a tool "agent-friendly"?
6. How would you evaluate a security-investigation agent?
7. How do you prevent excessive agency / prompt-injection-driven actions?

## 16. Quiz questions (answers in `quizzes/m5-mcp-ai-systems-answers.md`)

- **(I · MCQ)** A predefined, branch-fixed sequence using an LLM at set points is a: (a)autonomous agent (b)workflow (c)multi-agent swarm (d)RAG store
- **(I · MCQ)** Long-term agent memory is typically backed by: (a)the prompt only (b)a vector/DB store (c)stdout (d)the OS page cache
- **(I · Conceptual)** Why prefer a workflow over an autonomous agent when the path is known?
- **(I · Scenario)** Design a multi-agent SOC triage system + name two failure modes.
- **(I · Debugging)** An agent loops forever calling the same tool. Give two mechanisms to stop it.

## 17. Exercises (see `exercises/m5-mcp-ai-systems.md` E9–E11)

1. Implement a bounded ReAct loop over 2 MCP tools; add a step budget + kill switch.
2. Add short-term memory summarization to keep context under a token budget.
3. Write 5 evaluation cases for an investigation agent (success + safety checks).

## 18. Milestone exercises (M5 project)

- Build the investigation agent that drives the SIEM MCP: bounded loop, summarized memory, gated remediation, trajectory logged.

## 19. References (official)

- **MCP (tool usage)** — <https://modelcontextprotocol.io/specification/> (`init.md` L852)
- **LangGraph** — <https://langchain-ai.github.io/langgraph/> (`init.md` L610)
- **Pydantic AI** — <https://ai.pydantic.dev/> (`init.md` L612)
- **OpenAI Agents SDK** — <https://openai.github.io/openai-agents-python/> (`init.md` L614)
- **CrewAI** — <https://docs.crewai.com/> · **AutoGen** — <https://microsoft.github.io/autogen/> (`init.md` L616–L618)

## 20. Revision notes (also `revisions/m5.md`)

- Agent = LLM in a loop with tools (MCP) + memory pursuing a goal.
- Architectures: ReAct, plan-and-execute, reflection, supervisor/router.
- Memory: short-term (context/scratchpad, bounded) vs long-term (vector/DB, RAG).
- Workflow (fixed path, predictable) vs agent (dynamic path) — prefer workflow when possible.
- Multi-agent adds power + cost/failure modes — keep it simple.
- Evaluate on success/groundedness/tool-correctness/cost/safety; gate destructive actions; audit trajectories.

---

## Recommended target level

**Intermediate** (`learning_plan.md` L600). Understand patterns, trade-offs, and safe deployment; build a working single agent — frontier multi-agent research is out of scope.

## Completion criteria (Week 19)

- [ ] C1–C7 met.
- [ ] Exercises E9–E11 done.
- [ ] Week-19 quiz ≥ 80%.
- [ ] Investigation agent drives the SIEM MCP with bounds + gating in the M5 project.
