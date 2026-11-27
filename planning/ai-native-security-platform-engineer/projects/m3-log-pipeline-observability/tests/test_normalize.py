"""Runnable check for the M3 normalizer's pure logic.

These pass now and guard the normalization footguns (outcome/severity/timestamp
unification + canonical assembly). Run:  pytest -q
The per-source PARSERS you build in W10 should add their own tests here.
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from normalize import (  # noqa: E402
    normalize_outcome, normalize_severity, normalize_timestamp, to_canonical,
)


def test_outcome_unification():
    for raw in ["FAIL", "failed", "denied", "Error"]:
        assert normalize_outcome(raw) == "failure"
    for raw in ["success", "OK", "allowed"]:
        assert normalize_outcome(raw) == "success"
    assert normalize_outcome("weird") == "unknown"
    assert normalize_outcome(None) == "unknown"


def test_severity_unification():
    assert normalize_severity("3") == "high"      # syslog level
    assert normalize_severity("warn") == "medium"
    assert normalize_severity("CRITICAL") == "critical"
    assert normalize_severity(None) == "info"


def test_timestamp_is_utc_rfc3339():
    out = normalize_timestamp("2026-01-15T09:12:33Z")
    assert out.startswith("2026-01-15T09:12:33")
    assert out.endswith("+00:00")
    # epoch seconds also supported
    assert normalize_timestamp("0").startswith("1970-01-01")


def test_to_canonical_shapes_event():
    raw = {"ts": "2026-01-15T09:12:33Z", "category": "authentication",
           "action": "login_failed", "outcome": "FAILED", "user": "alice",
           "src_ip": "203.0.113.9", "severity": "warn", "source_system": "okta"}
    ev = to_canonical(raw)
    assert ev["event"]["outcome"] == "failure"   # normalized despite "FAILED"
    assert ev["severity"] == "medium"            # normalized from "warn"
    assert ev["user"]["name"] == "alice"
    assert ev["source"]["ip"] == "203.0.113.9"
    assert ev["labels"]["source_system"] == "okta"
