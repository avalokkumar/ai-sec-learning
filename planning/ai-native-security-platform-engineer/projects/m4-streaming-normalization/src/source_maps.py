"""M4 project — multi-source canonical mapping + idempotent dedupe (partial STUB).

The helpers below ARE implemented (and tested in tests/test_source_maps.py) so the
non-trivial integration logic — resolving conflicting field names to one canonical
schema, preserving source fidelity, and idempotent dedupe — has a runnable check.
Adding NEW sources = add a map to SOURCE_MAPS (+ a test). Reference: feature-014 §14.
"""
from __future__ import annotations
from typing import Any

# Per-source field mapping: source-field (dotted path, numeric index for lists) -> canonical field.
# Different sources name the same concept differently; we resolve to one schema.
SOURCE_MAPS: dict[str, dict[str, str]] = {
    "okta": {
        "actor.alternateId": "user.name",
        "client.ipAddress": "source.ip",
        "eventType": "event.action",
        "outcome.result": "event.outcome",
    },
    "cloudtrail": {
        "userIdentity.userName": "user.name",
        "sourceIPAddress": "source.ip",
        "eventName": "event.action",
        "errorCode": "event.outcome",
    },
    "k8s_audit": {
        "user.username": "user.name",
        "sourceIPs.0": "source.ip",
        "verb": "event.action",
        "responseStatus.code": "event.outcome",
    },
}


def _get(obj: Any, path: str) -> Any:
    """Resolve a dotted path with optional numeric list indices. Returns None if missing."""
    cur = obj
    for part in path.split("."):
        if cur is None:
            return None
        if part.isdigit() and isinstance(cur, list):
            idx = int(part)
            cur = cur[idx] if idx < len(cur) else None
        elif isinstance(cur, dict):
            cur = cur.get(part)
        else:
            return None
    return cur


def _set(obj: dict, path: str, value: Any) -> None:
    """Set a dotted canonical path, creating intermediate dicts."""
    parts = path.split(".")
    for p in parts[:-1]:
        obj = obj.setdefault(p, {})
    obj[parts[-1]] = value


def map_source(source: str, record: dict) -> dict:
    """Map a raw source record to the canonical schema.

    - Unknown source -> raises (fail loud; onboarding must add a map).
    - Preserves the raw record under a source namespace (fidelity, feature-014 §5.7).
    """
    if source not in SOURCE_MAPS:
        raise KeyError(f"no canonical map for source '{source}' — add one to SOURCE_MAPS")
    canonical: dict = {"labels": {"source_system": source}}
    for src_path, canon_path in SOURCE_MAPS[source].items():
        val = _get(record, src_path)
        if val is not None:
            _set(canonical, canon_path, val)
    canonical[source] = record          # keep raw source fields namespaced
    return canonical


def dedupe_key(event: dict) -> str:
    """Stable idempotency key for at-least-once sinks (feature-012/013).

    ponytail: key = source_system + action + user + ip + timestamp; ceiling: collides if a
    source emits identical events same-second; upgrade: use a source-provided unique event id.
    """
    ev = event.get("event", {})
    return "|".join([
        event.get("labels", {}).get("source_system", "?"),
        str(ev.get("action")),
        str((event.get("user") or {}).get("name")),
        str((event.get("source") or {}).get("ip")),
        str(event.get("@timestamp")),
    ])
