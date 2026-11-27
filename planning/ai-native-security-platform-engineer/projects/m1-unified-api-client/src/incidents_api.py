"""M1 project — Incidents API (STUB, intentionally incomplete).

You implement the TODOs. This is a learning template, not a finished solution.
Reference: features/feature-001..004. Recommended stack: FastAPI (see README).

Run (after you fill it in):
    uvicorn incidents_api:app --reload
"""
from __future__ import annotations

# TODO(W1): import your framework (e.g. FastAPI) + models (e.g. pydantic BaseModel)
# from fastapi import FastAPI, HTTPException, Response, Header, status
# from pydantic import BaseModel

# app = FastAPI(title="Incidents API", version="1.0.0")

# In-memory store. ponytail: no persistence; ceiling: lost on restart; upgrade: SQLite later.
STORE: dict[int, dict] = {}
_IDEMPOTENCY: dict[str, int] = {}  # TODO(W1): map Idempotency-Key -> created id


# ---- Model -----------------------------------------------------------------
# TODO(W1): define Incident with fields id:int, title:str, severity:enum(low|medium|high|critical)


# ---- Handlers --------------------------------------------------------------
# TODO(W1): GET /v1/incidents/{iid} -> 200 or 404
# TODO(W1): POST /v1/incidents -> 201 + Location, 409 on conflict, honor Idempotency-Key
# TODO(W1): PUT /v1/incidents/{iid} -> idempotent replace (200/204)
# TODO(W1): DELETE /v1/incidents/{iid} -> 204 / 404
# TODO(W1): return 422 on schema-invalid input (framework usually does this for you)
# TODO(W1): ETag on items + If-None-Match -> 304

# TODO(W2): GET /v1/incidents (collection) with cursor pagination (cursor, limit<=100, next_cursor)
# TODO(W2): token-bucket rate limiter middleware -> 429 + Retry-After + X-RateLimit-*

# TODO(W3): JWT validation dependency (verify sig via JWKS, iss, aud, exp/nbf, alg allowlist)
# TODO(W3): RBAC/ABAC check on mutating endpoints

# TODO(W4): structured request logging (method, path, status, latency_ms); SIGTERM graceful shutdown


def _make_etag(incident: dict) -> str:
    """Deterministic ETag for an incident. Implemented as a helper you can unit-test."""
    import hashlib, json
    payload = json.dumps(incident, sort_keys=True).encode()
    return '"' + hashlib.sha256(payload).hexdigest()[:16] + '"'
