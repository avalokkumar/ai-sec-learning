# 12 - Architecture Summary

## High-Level Architecture

**app-sow-synthetics** is a ServiceNow scoped application (v1.5.1) that provides synthetic HTTP monitoring. It follows a three-layer architecture:

```
API Layer (9 REST endpoints) → Business Logic (TypeScript + DI) → Execution (Hosted/MID/ACC)
```

### Key Metrics

| Category | Count |
|----------|-------|
| Custom Tables | 16 |
| REST API Endpoints | 9 (across 7 APIs) |
| Business Rules | 15 |
| Script Includes | 5 |
| System Events | 6 |
| Custom Roles | 5 |
| Cross-Scope Privileges | 123 |
| UI Macroponents | 18 |
| UI Screens | 15 |
| Client Scripts | 159+ |
| Server TypeScript Classes | 17 |
| Go Build Utilities | 3 |
| Unit Test Files | 14 (server) + 3 (client) |

---

## Architecture Strengths

### 1. Modern Development Stack
- **TypeScript** with strict typing for server-side logic
- **Fluent SDK** for type-safe metadata declarations (prevents XML drift)
- **Zod** for runtime API payload validation
- **typed-inject** for dependency injection (testability, clean architecture)
- **Go** for fast, deterministic build utilities

### 2. Clean Separation of Concerns
- API Layer handles validation and routing only
- Business Logic Layer handles propagation and orchestration
- Execution Layer handles HTTP requests across three modes
- All three execution modes converge at a single result processing path (`CheckTypeScript.handleUpdateBatch`)

### 3. Comprehensive Security Model
- Role hierarchy with proper containment (Admin > Editor > Viewer)
- ACL matrix covering all 16 tables with appropriate role requirements
- Credential security with per-mode handling (Hosted/MID/ACC)
- ACC binary signing for supply chain integrity

### 4. Scalable Execution Model
- Three modes (Hosted/MID/ACC) for different scale requirements
- ACC agents pull policies (eventual consistency, no polling from instance)
- Async bulk job processing with self-re-firing events (up to 5000 monitors per request)
- Governance limits prevent resource exhaustion

### 5. Developer Experience
- Bidirectional sync between IDE and instance (`copy-xml` / `push-scripts`)
- Full environment reset in 10-15 minutes
- Extracted UIB scripts enable unit testing outside ServiceNow
- `fluent_enforcement` Go utility prevents accidental manual XML edits

### 6. Event-Driven Architecture
- Business rules trigger system events for async processing
- ECC queue protocol for MID server communication with deduplication
- Bulk operations use self-chaining events with batch processing
- Event Management integration for alerting lifecycle

---

## Technical Debt

### 1. Security Issues

**HIGH: mid_location_member ACL Bug**
- ACLs in `mid_location_member.now.ts` reference `sn_sow_synthetics_mid_location` instead of `sn_sow_synthetics_mid_location_member`
- The member table inherits only platform-default ACLs
- Impact: Potential unauthorized access to MID location membership data

**MEDIUM: API ACL Misconfiguration**
- `POST /location/` uses `readAcl` (Viewer) instead of write ACL
- `POST /synthetics_user_groups_roles_api/` uses `readAcl` (Viewer)
- Platform table ACLs provide secondary protection, but API-level check is insufficient
- Impact: Viewers could potentially invoke write operations

### 2. Hardcoded Values

**LOW: Hardcoded mid_server Role sys_id**
- `e76b74ba0ab3015700a3263b26e5e9d5` hardcoded with comment "seems stable across instances"
- Could break silently on instances where this sys_id differs
- Should use role name lookup instead

**LOW: Hardcoded SyntheticCheckDefinitionSysID**
- ACC check definition referenced by sys_id constant
- Same fragility concern across instance variants

### 3. Code Patterns

**Business Rule Complexity**
- `propagateUpsert()` (business_rules.ts:100-247) handles all location types in a single method
- Creates/updates policies, sysauto_scripts, execution locations, secure params
- High cyclomatic complexity; could benefit from strategy pattern per location type

**Limited Error Context in Bulk Operations**
- Bulk update uses `setWorkflow(false)` which suppresses all business rules
- Then manually calls `propagateUpsert()` — if this pattern diverges from the normal path, bugs can emerge silently

---

## Risks

### Operational Risks

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| ECC queue backup (MID) | Medium | High | 2000-entry capacity limit per MID, dedup check |
| Hosted check overload | Low | High | Glide limit validation before creation |
| Bulk job timeout | Medium | Medium | 15-30 min timeout, cleanup job, governance limits |
| ACC policy drift | Low | Medium | publish_status = Queued forces re-sync |
| Result table growth | Medium | Low | 21-day auto-flush via sys_auto_flush |

### Security Risks

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| mid_location_member ACL gap | High | Medium | Fix ACL target table |
| OAuth token in ECC payload | Low | High | AutomationAPI.encrypt() used |
| Viewer accessing write APIs | Medium | Medium | Fix readAcl to editAcl |
| Broad cross-scope surface (123) | Low | Medium | All privileges are "allowed" and reviewed |

### Architectural Risks

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Single check type (single_api) | N/A | N/A | Table hierarchy supports extension |
| No circuit breaker for hosted checks | Medium | Medium | 10s timeout per request |
| Cascade delete chain complexity | Low | High | Before/after delete events + async cleanup |
| UIB script extraction fragility | Low | Low | XML remains source of truth |

---

## Recommendations

### Priority 1: Security Fixes

1. **Fix mid_location_member ACLs** — Change target table from `sn_sow_synthetics_mid_location` to `sn_sow_synthetics_mid_location_member` in all ACL definitions
2. **Fix Location/Role API ACLs** — Change from `readAcl` to `editAcl` (or `writeAcl`) for POST endpoints that perform write operations
3. **Replace hardcoded sys_ids** — Use GlideRecord lookups by name for `mid_server` role and check definition references

### Priority 2: Code Quality

4. **Extract location-type strategies** — Refactor `propagateUpsert()` into separate handlers per location type (Hosted, MID, ACC) to reduce complexity
5. **Add integration test coverage** — Current tests focus on unit level; add end-to-end tests covering the full business rule cascade

### Priority 3: Operational

6. **Add monitoring for bulk job failures** — Currently relies on manual status polling; add alerting for stale/timed-out jobs
7. **Document ECC queue capacity planning** — The 2000-entry limit per MID could be hit at scale; document sizing guidelines

---

## Architecture Decision Records

| Decision | Rationale | Trade-off |
|----------|-----------|-----------|
| TypeScript + Fluent SDK | Type safety, prevents XML drift | Requires build step, team TypeScript familiarity |
| Three execution modes | Flexibility for different scales | Complexity in propagation logic |
| Dependency injection (typed-inject) | Testability, clean architecture | Learning curve, boilerplate |
| Zod validation | Runtime type safety at API boundary | Bundle size, Zod-specific patterns |
| Go for build tools | Fast, portable, no runtime deps | Separate language from main codebase |
| Event-driven deletion | Handles cascade + cross-scope cleanup | Eventual consistency, debugging difficulty |
| ECC queue for MID | Platform-standard, reliable | Latency, capacity limits |
| ACC pull model | Scalable, no instance polling | Eventual consistency, no OAuth2 support |
| setWorkflow(false) for status updates | Prevents infinite loops | Bypasses all business rules on that update |
| 21-day result retention | Balances storage vs history | Limited historical analysis |

---

## Component Interaction Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        UI Layer (UIB)                           │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌───────────────────┐  │
│  │ Monitor  │ │  Record  │ │ Location │ │  Recommendation   │  │
│  │  Form    │ │  Page    │ │ Manager  │ │  Card (NBA)       │  │
│  └────┬─────┘ └────┬─────┘ └────┬─────┘ └────────┬──────────┘  │
└───────┼────────────┼────────────┼─────────────────┼─────────────┘
        │            │            │                 │
        ▼            ▼            ▼                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                     REST API Layer                              │
│  POST /single_api  GET /{id}  POST /bulk  POST /v2/endpoints   │
│  POST /location    POST /roles POST /v2/create  POST/GET /v1   │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Business Logic Layer                           │
│  ┌────────────┐ ┌──────────────┐ ┌────────────────────────┐    │
│  │ APIHandler │ │BusinessRules │ │ CheckTypeScript        │    │
│  │            │ │              │ │  (result processing)   │    │
│  └─────┬──────┘ └──────┬───────┘ └───────────┬────────────┘    │
│        │               │                     │                  │
│  ┌─────▼──────┐ ┌──────▼───────┐ ┌───────────▼────────────┐   │
│  │CommonUtils │ │BulkCreator   │ │ StatusAggregator       │   │
│  │            │ │BulkUpdater   │ │ EmAlertBusinessRule     │   │
│  └────────────┘ └──────────────┘ └────────────────────────┘    │
└────────────────────────────┬────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Execution Layer                              │
│  ┌──────────────┐ ┌───────────────┐ ┌────────────────────┐     │
│  │   Hosted     │ │   MID Server  │ │       ACC          │     │
│  │ Instance     │ │  ECC Queue    │ │  Agent Policy      │     │
│  │ Runner       │ │  Protocol     │ │  Pull Model        │     │
│  └──────┬───────┘ └───────┬───────┘ └─────────┬──────────┘     │
│         │                 │                    │                 │
│         ▼                 ▼                    ▼                 │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │        CheckTypeScript.handleUpdateBatch()              │   │
│  │        (common result processing for all modes)         │   │
│  └─────────────────────────┬────────────────────────────────┘   │
└────────────────────────────┼────────────────────────────────────┘
                             │
                    ┌────────┴────────┐
                    ▼                 ▼
            ┌─────────────┐   ┌──────────────┐
            │ Result Table│   │  em_event     │
            │ (21-day TTL)│   │  → em_alert   │
            └─────────────┘   └──────────────┘
```
