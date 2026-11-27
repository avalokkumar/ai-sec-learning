"""Runnable check for M4 multi-source mapping + idempotent dedupe.

Passes now; guards the integration footguns (field-name conflicts across sources,
list-index paths, source fidelity, and idempotency-key stability). Run: pytest -q
Adding a new source? Add its map to SOURCE_MAPS and a test here.
"""
import sys, os
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))
from source_maps import map_source, dedupe_key, SOURCE_MAPS  # noqa: E402


def test_conflicting_field_names_resolve_to_canonical():
    okta = {"actor": {"alternateId": "alice"}, "client": {"ipAddress": "203.0.113.9"},
            "eventType": "user.session.start", "outcome": {"result": "SUCCESS"}}
    cloud = {"userIdentity": {"userName": "alice"}, "sourceIPAddress": "203.0.113.9",
             "eventName": "ConsoleLogin", "errorCode": None}
    a = map_source("okta", okta)
    c = map_source("cloudtrail", cloud)
    # both sources -> the SAME canonical field despite different source names
    assert a["user"]["name"] == "alice"
    assert c["user"]["name"] == "alice"
    assert a["source"]["ip"] == c["source"]["ip"] == "203.0.113.9"


def test_list_index_path_k8s():
    rec = {"user": {"username": "system:admin"}, "sourceIPs": ["10.0.0.5"],
           "verb": "delete", "responseStatus": {"code": 200}}
    ev = map_source("k8s_audit", rec)
    assert ev["source"]["ip"] == "10.0.0.5"      # sourceIPs.0 resolved
    assert ev["event"]["action"] == "delete"


def test_source_fidelity_preserved():
    rec = {"userIdentity": {"userName": "bob"}, "sourceIPAddress": "1.2.3.4",
           "eventName": "PutObject", "extra": "keep-me"}
    ev = map_source("cloudtrail", rec)
    assert ev["cloudtrail"]["extra"] == "keep-me"   # raw kept under source namespace
    assert ev["labels"]["source_system"] == "cloudtrail"


def test_unknown_source_fails_loud():
    with pytest.raises(KeyError):
        map_source("mystery", {})


def test_dedupe_key_is_stable_and_distinct():
    e1 = {"labels": {"source_system": "okta"}, "event": {"action": "login_failed"},
          "user": {"name": "alice"}, "source": {"ip": "203.0.113.9"}, "@timestamp": "2026-01-15T09:12:33+00:00"}
    e2 = dict(e1, user={"name": "bob"})
    assert dedupe_key(e1) == dedupe_key(dict(e1))   # stable
    assert dedupe_key(e1) != dedupe_key(e2)         # distinct actors
