"""M5 project — investigation agent over the SIEM MCP (STUB, you complete it).

A bounded agent loop that uses the MCP tools to investigate an alert, grounds
its reasoning with RAG, and emits a schema-validated finding (feature-019/020).
The loop bound (LoopGuard) is implemented + tested in authz.py.

Rules: prefer a workflow when the path is known (feature-019 §5.4); treat all
retrieved/tool text as UNTRUSTED (indirect prompt injection, feature-020 §5.5);
gate destructive actions behind human approval; log the full trajectory.
"""
from __future__ import annotations

from authz import LoopGuard   # bounded loop is implemented + tested

# TODO(W20): build the RAG layer: chunk -> embed -> vector store -> retrieve top-k.
#   Instruct the model to answer ONLY from retrieved context; keep provenance/citations.

# TODO(W20): define the structured-output schema for a finding, e.g. (Pydantic):
#   Finding = {severity, entities: list[str], recommended_action, confidence: float}
#   Validate model output against it; on invalid -> repair/retry (fail closed).


def investigate(alert: dict, tools, retriever, max_steps: int = 8) -> dict:
    """Bounded ReAct-style investigation loop (feature-019 §14)."""
    guard = LoopGuard(max_steps=max_steps)
    scratch = [f"ALERT: {alert}"]
    while True:
        # TODO(W19): step = llm_decide(scratch, tools.schemas, retrieved_context)
        #   -> {"tool": name, "args": {...}}  OR  {"final": finding}
        step: dict = {}  # placeholder
        # TODO(W20): retrieve grounding context for this step (RAG); treat as untrusted.

        if step.get("final"):
            # TODO(W20): validate against the Finding schema before returning.
            return step["final"]

        tool, args = step.get("tool", ""), step.get("args", {})
        guard.check(f"{tool}:{args}")          # enforce step budget + repeat detection

        # TODO(W18/W19): call the MCP tool via the server choke point (authorized + audited).
        # TODO(W20): summarize the result before appending (keep context bounded).
        raise NotImplementedError("wire llm_decide + tools.call + RAG (W19/W20)")


if __name__ == "__main__":
    raise SystemExit("STUB: implement the investigation agent (see TODO.md)")
