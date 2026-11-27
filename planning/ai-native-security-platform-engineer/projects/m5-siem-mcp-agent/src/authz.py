"""M5 project — MCP tool authorization + agent loop guard (partial STUB).

The helpers below ARE implemented (and tested in tests/test_authz.py) so the
security-critical logic has a runnable check: per-tool authorization is
fail-closed (unknown tool = deny), destructive tools need explicit approval on
top of scope, and the agent loop is bounded (step budget + repeat detection).
The MCP server/agent wiring (src/server.py, src/agent.py) is left as TODO.
References: feature-018 §5.5–5.7 (authz/security/server design), feature-019 §11.
"""
from __future__ import annotations
from dataclasses import dataclass


@dataclass(frozen=True)
class ToolPolicy:
    """Server-side policy for one MCP tool. authorization is enforced HERE, never by the model."""
    required_scope: str
    destructive: bool = False


# Map each exposed tool to its required OAuth scope + whether it mutates state.
# Read tools are safe defaults; write/destructive tools are gated (feature-018 §5.7).
TOOL_POLICIES: dict[str, ToolPolicy] = {
    "search_logs": ToolPolicy("siem:read"),
    "get_incident": ToolPolicy("siem:read"),
    "create_ticket": ToolPolicy("snow:write", destructive=True),
    "restart_pod": ToolPolicy("k8s:write", destructive=True),
}


class AuthzError(PermissionError):
    """Raised when a tool call is not authorized. Callers must fail closed."""


def authorize(tool: str, token_scopes: set[str], approvals: set[str] | None = None) -> None:
    """Fail-closed per-tool authorization (feature-018 §5.5).

    - Unknown tool -> deny (never default-allow an unrecognized tool).
    - Missing required scope -> deny.
    - Destructive tool -> also requires the tool name in `approvals` (human/policy gate),
      so a prompt-injected model with a valid read token still can't mutate state.
    """
    approvals = approvals or set()
    policy = TOOL_POLICIES.get(tool)
    if policy is None:
        raise AuthzError(f"unknown tool '{tool}' — deny by default")
    if policy.required_scope not in token_scopes:
        raise AuthzError(f"tool '{tool}' requires scope '{policy.required_scope}'")
    if policy.destructive and tool not in approvals:
        raise AuthzError(f"destructive tool '{tool}' requires explicit approval")


class LoopGuard:
    """Bounds an agent loop so it can't run away (feature-019 §5.1, §11).

    ponytail: guards on step count + identical-action repeats; ceiling: a loop that
    varies args slightly each step evades repeat detection; upgrade: add a token budget
    and semantic (not exact-string) repeat detection.
    """

    def __init__(self, max_steps: int = 8, max_repeats: int = 2) -> None:
        self.max_steps = max_steps
        self.max_repeats = max_repeats
        self.steps = 0
        self._counts: dict[str, int] = {}

    def check(self, action_signature: str) -> None:
        """Call once per planned action; raises RuntimeError when a bound is hit."""
        self.steps += 1
        if self.steps > self.max_steps:
            raise RuntimeError("step budget exhausted — stopping agent")
        self._counts[action_signature] = self._counts.get(action_signature, 0) + 1
        if self._counts[action_signature] > self.max_repeats:
            raise RuntimeError(f"repeated action '{action_signature}' — possible loop")
