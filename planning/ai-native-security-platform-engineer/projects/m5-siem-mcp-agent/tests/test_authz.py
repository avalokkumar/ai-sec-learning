"""Runnable check for M5 MCP tool authorization + agent loop guard.

Passes now; guards the security footguns (default-allow, model self-authorization,
ungated destructive tools, runaway loops). Run: pytest -q
Adding a new tool? Add its policy to TOOL_POLICIES and a test here.
"""
import sys, os
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))
from authz import authorize, AuthzError, LoopGuard  # noqa: E402


def test_read_tool_allowed_with_scope():
    authorize("search_logs", {"siem:read"})   # no raise = allowed


def test_read_tool_denied_without_scope():
    with pytest.raises(AuthzError):
        authorize("search_logs", {"snow:write"})


def test_unknown_tool_denied_fail_closed():
    with pytest.raises(AuthzError):
        authorize("rm_rf_everything", {"siem:read", "k8s:write"})


def test_destructive_tool_denied_without_approval_even_with_scope():
    # A prompt-injected model holding a valid write scope still cannot mutate state.
    with pytest.raises(AuthzError):
        authorize("restart_pod", {"k8s:write"})


def test_destructive_tool_allowed_with_scope_and_approval():
    authorize("restart_pod", {"k8s:write"}, approvals={"restart_pod"})   # gated path


def test_loop_guard_step_budget():
    g = LoopGuard(max_steps=3, max_repeats=99)
    g.check("a"); g.check("b"); g.check("c")
    with pytest.raises(RuntimeError):
        g.check("d")


def test_loop_guard_repeat_detection():
    g = LoopGuard(max_steps=99, max_repeats=2)
    g.check("search_logs:failed login")
    g.check("search_logs:failed login")
    with pytest.raises(RuntimeError):
        g.check("search_logs:failed login")
