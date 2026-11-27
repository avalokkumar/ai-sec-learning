"""M5 project — SIEM MCP server (STUB, you complete it).

Expose SIEM/K8s capabilities to AI agents SAFELY over MCP (feature-017/018).
The authorization + gating logic already lives in authz.py (tested). Your job is
to wire real tools + transports + OAuth on top of it.

Design rules (feature-018 §5.7): focused scope, read-only defaults, schema-first
tools, bounded results, gate destructive tools, audit every call to the SIEM.
"""
from __future__ import annotations

from authz import authorize, AuthzError  # server-side authz (feature-018 §5.5)

# TODO(W17): initialize the MCP server + declare capabilities (resources/tools/prompts).
#   Use the official MCP SDK (e.g. FastMCP). Choose transport at run time:
#   stdio (local) or streamable-http (remote + OAuth).

# TODO(W18): implement READ tools (safe defaults), each with a typed input schema:
#   - search_logs(query: str, limit: int)   # bound limit; no shell/query injection
#   - get_incident(incident_id: str)
#   Return SMALL, structured results (context management, feature-017 §5.6).

# TODO(W18): implement ONE gated WRITE tool (e.g. create_ticket / restart_pod):
#   - call authorize(tool, token.scopes, approvals) BEFORE doing anything
#   - require idempotency key; audit actor/agent + args + outcome to the SIEM

# TODO(W18): for streamable-http transport, validate the OAuth bearer token
#   (audience per RFC 8707, expiry, scopes) and pass token.scopes into authorize().


def call_tool(tool: str, args: dict, token_scopes: set[str], approvals: set[str] | None = None):
    """Single choke point every tool call MUST pass through (fail closed)."""
    try:
        authorize(tool, token_scopes, approvals)   # deny unknown / unscoped / ungated
    except AuthzError as e:
        # TODO: return this as a structured tool error + audit the denial (do not crash).
        raise
    # TODO: dispatch to the validated tool handler, bound the result, audit success.
    raise NotImplementedError("wire the tool handlers (W18)")


if __name__ == "__main__":
    # TODO(W17/W18): mcp.run(transport="streamable-http" if "--http" in argv else "stdio")
    raise SystemExit("STUB: implement the MCP server (see TODO.md)")
