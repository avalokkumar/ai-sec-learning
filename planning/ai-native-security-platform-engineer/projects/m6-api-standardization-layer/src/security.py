"""M6 project — security layer for the standardization API (STUB, you complete it).

Wrap the unified API (unified_api.py) with the security platform from feature-021:
OIDC authn, OPA/Rego per-object authz (stop BOLA), Vault-issued per-vendor secrets,
and audit to the SIEM. The standardization logic is already tested; this is the
cross-cutting security that every capability inherits (feature-023 §5.3).
"""
from __future__ import annotations

# TODO(W21): validate the incoming OIDC/OAuth token (issuer, audience per RFC 8707,
#   expiry, scopes). Reject unauthenticated requests (fail closed).

# TODO(W21): per-OBJECT authorization to prevent BOLA (OWASP API #1):
#   check the caller's tenant/ownership against the requested alert BEFORE returning it.
#   Prefer OPA/Rego (policy-as-code) over inline checks.

# TODO(W21): fetch per-vendor credentials from Vault as DYNAMIC, short-lived secrets
#   inside each adapter — never static creds in code/env/logs.

# TODO(W21): audit every request (actor, capability, object, decision) -> SIEM (M3/M4).


def authorize_object(token: dict, alert: dict) -> None:
    """Deny-by-default per-object authz. Prevents cross-tenant reads (BOLA)."""
    # TODO: replace with an OPA query; this stub just documents the required check.
    caller_tenant = token.get("tenant")
    object_tenant = alert.get("raw", {}).get("tenant")
    if caller_tenant is None or caller_tenant != object_tenant:
        raise PermissionError("object-level authorization denied (tenant mismatch)")


if __name__ == "__main__":
    raise SystemExit("STUB: wire OIDC + OPA + Vault + audit (see TODO.md)")
