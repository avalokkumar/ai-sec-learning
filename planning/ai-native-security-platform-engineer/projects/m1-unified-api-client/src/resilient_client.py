"""M1 project — Resilient API client (STUB, intentionally incomplete).

Implement content negotiation, retry (transient only), backoff+jitter, timeout,
and a simple circuit breaker. Reference: feature-002 §5.8, feature-004 §9.
"""
from __future__ import annotations
import random
import time

# TODO(W2/W4): import an HTTP lib (httpx/requests) and an auth token provider


class CircuitBreaker:
    """Trip open after N consecutive failures; half-open after a cooldown.

    ponytail: in-memory, single-process breaker; ceiling: not shared across workers;
    upgrade path: shared state (Redis) when you scale horizontally.
    """

    def __init__(self, threshold: int = 5, cooldown_s: float = 10.0):
        self.threshold = threshold
        self.cooldown_s = cooldown_s
        self.failures = 0
        self.opened_at: float | None = None

    def allow(self) -> bool:
        # TODO(W4): if open and cooldown elapsed -> half-open (allow one trial)
        raise NotImplementedError

    def record(self, ok: bool) -> None:
        # TODO(W4): reset on success; increment + maybe open on failure
        raise NotImplementedError


def backoff_delay(attempt: int, base: float = 1.0, cap: float = 30.0) -> float:
    """Exponential backoff with full jitter. This IS unit-testable (see tests)."""
    return min(cap, base * (2 ** attempt)) + random.uniform(0, base)


def is_retryable(status_code: int) -> bool:
    """Only transient failures are retryable. This IS unit-testable (see tests)."""
    return status_code >= 500 or status_code == 429


def get_with_retry(url: str, max_attempts: int = 5):
    # TODO(W2/W4): obtain token (client-credentials), send with Accept header,
    #   retry only when is_retryable(), honor Retry-After, respect the breaker + timeout.
    raise NotImplementedError
