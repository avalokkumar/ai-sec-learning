"""M3 project — log normalizer (partial STUB).

The pure helpers below ARE implemented (and tested in tests/test_normalize.py) so
the pipeline's non-trivial normalization logic has a runnable check. The full
per-source parsing + routing is left as TODO for you to build.

Canonical target: see schema/canonical-event.schema.json (OCSF/ECS-inspired).
Reference: feature-009 §5.3, feature-008 §14.
"""
from __future__ import annotations
from datetime import datetime, timezone

# Outcome vocabulary unification — the classic normalization footgun (feature-009).
_OUTCOME = {
    "fail": "failure", "failed": "failure", "failure": "failure", "denied": "failure",
    "deny": "failure", "error": "failure",
    "success": "success", "succeeded": "success", "ok": "success", "allow": "success",
    "allowed": "success",
}

# Severity unification across sources (numbers, words, syslog levels).
_SEVERITY = {
    "0": "critical", "1": "critical", "2": "critical", "3": "high", "4": "medium",
    "5": "low", "6": "info", "7": "info",
    "crit": "critical", "critical": "critical", "high": "high", "err": "high",
    "error": "high", "warn": "medium", "warning": "medium", "medium": "medium",
    "notice": "low", "low": "low", "info": "info", "informational": "info", "debug": "info",
}


def normalize_outcome(raw: str | None) -> str:
    """Map many vendor spellings to {success, failure, unknown}. Pure + tested."""
    if raw is None:
        return "unknown"
    return _OUTCOME.get(str(raw).strip().lower(), "unknown")


def normalize_severity(raw: str | int | None) -> str:
    """Map words / syslog levels / numbers to a fixed severity set. Pure + tested."""
    if raw is None:
        return "info"
    return _SEVERITY.get(str(raw).strip().lower(), "info")


def normalize_timestamp(raw: str | None) -> str:
    """Return an RFC3339 UTC timestamp. Falls back to now() if unparseable.

    ponytail: only handles ISO-8601 + epoch seconds; ceiling: no syslog BSD-format
    date parsing yet; upgrade path: add dateparser/grok in the collector before this.
    """
    if raw:
        try:
            if str(raw).isdigit():
                dt = datetime.fromtimestamp(int(raw), tz=timezone.utc)
            else:
                dt = datetime.fromisoformat(str(raw).replace("Z", "+00:00"))
            return dt.astimezone(timezone.utc).isoformat()
        except (ValueError, OSError):
            pass
    return datetime.now(timezone.utc).isoformat()


def to_canonical(parsed: dict) -> dict:
    """Assemble a canonical event from already-parsed fields.

    `parsed` is expected to contain source-neutral keys after per-source parsing.
    TODO(W10): write the per-source PARSERS that produce `parsed` from raw syslog/JSON/CEF.
    """
    return {
        "@timestamp": normalize_timestamp(parsed.get("ts")),
        "event": {
            "category": parsed.get("category", "unknown"),
            "action": parsed.get("action"),
            "outcome": normalize_outcome(parsed.get("outcome")),
        },
        "user": {"name": parsed.get("user")},
        "source": {"ip": parsed.get("src_ip")},
        "severity": normalize_severity(parsed.get("severity")),
        "labels": {"source_system": parsed.get("source_system", "unknown")},
    }
    # TODO(W10): redact secrets/PII before returning (feature-003/009).
