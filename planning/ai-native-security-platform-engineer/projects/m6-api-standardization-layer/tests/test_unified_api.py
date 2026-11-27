"""Runnable check for M6 API standardization: unified model + adapters + compat.

Passes now; guards the standardization footguns (vendor scale leaks, silent
unknowns, lost fidelity, undetected breaking changes). Run: pytest -q
Adding a vendor? Add its adapter + severity map + a test here.
"""
import sys, os
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))
from unified_api import to_unified, classify_change, UNIFIED_ALERT_FIELDS  # noqa: E402


def test_three_vendors_map_to_same_unified_shape():
    cs = to_unified("crowdstrike", {"detection_id": "d1", "severity": 5,
                                     "created_timestamp": "2026-02-01T10:00:00Z",
                                     "hostname": "web01", "user_name": "alice"})
    sp = to_unified("splunk", {"sid": "s1", "urgency": "critical",
                               "_time": "2026-02-01T10:00:00Z", "host": "web01", "user": "alice"})
    sn = to_unified("servicenow", {"number": "INC1", "priority": 1,
                                   "opened_at": "2026-02-01T10:00:00Z", "cmdb_ci": "web01"})
    # different vendor scales -> ONE canonical severity
    assert cs["severity"] == sp["severity"] == sn["severity"] == "critical"
    # every result conforms to the unified contract
    for ev in (cs, sp, sn):
        assert set(ev) == UNIFIED_ALERT_FIELDS
        assert ev["source"] in {"crowdstrike", "splunk", "servicenow"}


def test_unknown_vendor_fails_loud():
    with pytest.raises(KeyError):
        to_unified("mystery_vendor", {})


def test_unmapped_severity_fails_loud():
    # a vendor scale value we haven't mapped must NOT silently pass through
    with pytest.raises(ValueError):
        to_unified("crowdstrike", {"detection_id": "d1", "severity": 99,
                                   "created_timestamp": "t", "hostname": "h"})


def test_raw_fidelity_preserved():
    ev = to_unified("splunk", {"sid": "s1", "urgency": "high", "_time": "t",
                               "host": "h", "user": "u", "vendor_only": "keep-me"})
    assert ev["raw"]["vendor_only"] == "keep-me"   # nothing lost


def test_entities_drop_nulls():
    ev = to_unified("servicenow", {"number": "INC2", "priority": 3, "opened_at": "t",
                                   "cmdb_ci": "srv", "caller_id": None})
    assert ev["entities"] == ["srv"]               # missing entity dropped, not None


def test_compatibility_classification():
    base = {"id", "source", "severity"}
    assert classify_change(base, base | {"tags"}) == "compatible"   # additive
    assert classify_change(base, {"id", "source"}) == "breaking"    # removed 'severity'
    assert classify_change(base, {"id", "src", "severity"}) == "breaking"  # renamed source->src
    assert classify_change(base, base) == "none"
