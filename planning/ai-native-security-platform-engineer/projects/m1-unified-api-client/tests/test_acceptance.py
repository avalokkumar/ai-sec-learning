"""M1 acceptance checks.

Two kinds of tests:
  1) IMPLEMENTED helpers -> these pass now and guard the small non-trivial logic
     shipped in the stubs (is_retryable, backoff_delay, _make_etag).
  2) TODO endpoint tests -> xfail until you implement the API; flip to real asserts.

Run:  pytest -q   (no framework beyond pytest needed for the helper checks)
"""
import sys, os
import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "src"))

from resilient_client import is_retryable, backoff_delay          # noqa: E402
from incidents_api import _make_etag                              # noqa: E402


# --- 1) runnable checks for shipped logic (must pass) -----------------------

def test_is_retryable_only_transient():
    assert is_retryable(500) and is_retryable(503) and is_retryable(429)
    assert not is_retryable(200)
    assert not is_retryable(400) and not is_retryable(404)  # client errors NOT retried


def test_backoff_is_bounded_and_grows():
    # capped at 30 + up to `base` jitter
    assert all(backoff_delay(n) <= 30 + 1.0 for n in range(0, 12))
    # monotonic-ish: later attempts have a higher floor
    assert backoff_delay(0) < backoff_delay(5) + 1.0


def test_etag_is_deterministic_and_content_sensitive():
    a = {"id": 1, "title": "x", "severity": "high"}
    b = {"id": 1, "title": "x", "severity": "high"}
    c = {"id": 1, "title": "x", "severity": "low"}
    assert _make_etag(a) == _make_etag(b)   # same content -> same etag
    assert _make_etag(a) != _make_etag(c)   # different content -> different etag


# --- 2) endpoint acceptance (implement, then remove xfail) ------------------

@pytest.mark.xfail(reason="TODO(W1): implement POST create", strict=False)
def test_post_creates_201_with_location():
    raise NotImplementedError

@pytest.mark.xfail(reason="TODO(W1): implement idempotency key", strict=False)
def test_idempotency_key_prevents_duplicates():
    raise NotImplementedError

@pytest.mark.xfail(reason="TODO(W3): implement JWT validation", strict=False)
def test_rejects_alg_none_and_expired_tokens():
    raise NotImplementedError

@pytest.mark.xfail(reason="TODO(W2): implement rate limiter", strict=False)
def test_rate_limit_returns_429_with_retry_after():
    raise NotImplementedError
