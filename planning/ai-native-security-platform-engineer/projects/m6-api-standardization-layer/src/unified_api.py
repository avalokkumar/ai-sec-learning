"""M6 project — API standardization layer: unified model + vendor adapters + compat (partial STUB).

The helpers below ARE implemented (and tested in tests/test_unified_api.py) so the
core standardization logic has a runnable check: heterogeneous vendor payloads map
to ONE unified Alert shape (with explicit severity-enum mapping + preserved raw
fidelity), unknown vendors/severities fail loud, and change compatibility is
classified (additive = safe, remove/rename = breaking). Auth/OPA/Vault wiring +
outbound transforms are left as TODO (see src/security.py, TODO.md).
References: feature-022 §5 (contracts/transform/compat), feature-021 (secure the layer).
"""
from __future__ import annotations
from typing import Any

# Per-vendor adapter: unified-field -> vendor-field(s). Adapters absorb vendor
# difference so the CORE (unified model) stays clean (anti-corruption layer).
ADAPTERS: dict[str, dict[str, Any]] = {
    "crowdstrike": {"id": "detection_id", "sev": "severity",
                    "ts": "created_timestamp", "entities": ["hostname", "user_name"]},
    "splunk":      {"id": "sid", "sev": "urgency",
                    "ts": "_time", "entities": ["host", "user"]},
    "servicenow":  {"id": "number", "sev": "priority",
                    "ts": "opened_at", "entities": ["cmdb_ci", "caller_id"]},
}

# Explicit severity mapping per vendor -> ONE canonical enum. Vendor scales never leak out.
CANONICAL_SEVERITIES = ("low", "medium", "high", "critical")
SEVERITY_MAP: dict[str, dict[str, str]] = {
    "crowdstrike": {"1": "low", "2": "low", "3": "medium", "4": "high", "5": "critical"},
    "splunk":      {"low": "low", "medium": "medium", "high": "high", "critical": "critical"},
    "servicenow":  {"1": "critical", "2": "high", "3": "medium", "4": "low"},   # P1 = highest
}

# The unified contract consumers depend on: Alert{id, source, severity, entities, created_at, raw}.
UNIFIED_ALERT_FIELDS = {"id", "source", "severity", "entities", "created_at", "raw"}


def to_unified(vendor: str, payload: dict) -> dict:
    """Map a vendor alert payload to the unified Alert model (feature-022 §5.3).

    - Unknown vendor -> KeyError (add an adapter; don't special-case callers).
    - Unknown severity value -> ValueError (fail loud; never leak a raw vendor scale).
    - Preserves the raw payload under `raw` for forensic fidelity.
    """
    if vendor not in ADAPTERS:
        raise KeyError(f"no adapter for vendor '{vendor}' — add one to ADAPTERS")
    a = ADAPTERS[vendor]
    raw_sev = str(payload.get(a["sev"]))
    try:
        severity = SEVERITY_MAP[vendor][raw_sev]
    except KeyError:
        raise ValueError(f"unmapped {vendor} severity '{raw_sev}' — extend SEVERITY_MAP")
    return {
        "id": payload[a["id"]],
        "source": vendor,
        "severity": severity,
        "entities": [payload[f] for f in a["entities"] if payload.get(f)],   # drop nulls
        "created_at": payload[a["ts"]],
        "raw": payload,                       # fidelity preserved (feature-022 §5.2)
    }


def classify_change(old_fields: set[str], new_fields: set[str]) -> str:
    """Classify a contract change for versioning (feature-022 §5.4).

    Removing/renaming a field breaks consumers -> 'breaking'.
    Adding a field is additive -> 'compatible'. No change -> 'none'.
    """
    if old_fields - new_fields:      # something removed/renamed
        return "breaking"
    if new_fields - old_fields:      # only additions
        return "compatible"
    return "none"
