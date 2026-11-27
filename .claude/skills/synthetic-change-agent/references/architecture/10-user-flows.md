# 10 - User Flows & Cross-Scope Dependencies

## User Journey Maps

### Journey 1: Create a New Monitor

```
User navigates to Synthetic Monitoring > Management
  │
  ├─ Click "New Monitor" button
  │   └─ Navigate to Monitor Form (v2) screen
  │
  ├─ Fill form fields:
  │   ├─ Name (required)
  │   ├─ HTTP Endpoint (cmdb_ci_endpoint_http lookup)
  │   │   └─ Or click "Create Endpoint" to add new CI
  │   ├─ Application Service (auto-populated from CI relationships)
  │   ├─ Support Group (required when endpoint selected)
  │   ├─ HTTP Method (GET/POST/PUT/DELETE/HEAD/OPTIONS/PATCH)
  │   ├─ Headers (key-value pairs, add/remove rows)
  │   ├─ Body (optional, for POST/PUT/PATCH)
  │   ├─ Query String (optional)
  │   ├─ Interval (minutes, default 5)
  │   ├─ Locations (multi-select: Hosted/MID/ACC sections)
  │   ├─ Credential (optional: Basic Auth/API Key/OAuth2)
  │   │   └─ OAuth2 disabled if ACC location selected
  │   └─ Assertions (min 1 required):
  │       ├─ Status Code (equals/regex)
  │       ├─ Max Latency (ms)
  │       └─ Body Condition (regex/xpath/jsonpath/equals/contains)
  │
  ├─ Click "Save"
  │   └─ Client script: onNewMonitorSave
  │       ├─ Client-side validation:
  │       │   ├─ Name non-empty
  │       │   ├─ Location min 1
  │       │   ├─ Endpoint required
  │       │   ├─ Assertions min 1
  │       │   ├─ Status code 100-599 (if equals)
  │       │   └─ Interval non-negative
  │       ├─ On errors: field-level alerts + page banner
  │       └─ On valid: POST /api/sn_sow_synthetics/synthetics_check_single_api/
  │           ├─ On success: toast + navigate to Management list
  │           └─ On error: error banner
  │
  └─ Background: Business rule creates execution artifacts
      └─ Monitor begins executing per interval
```

### Journey 2: View Monitor Results

```
User navigates to Synthetic Monitoring > Management
  │
  ├─ Click monitor name in list
  │   └─ Navigate to Synthetic Record page
  │
  ├─ Record page loads:
  │   ├─ Header: name, status badge, last run, enabled toggle
  │   ├─ Configuration Summary:
  │   │   ├─ Method + Endpoint URL
  │   │   ├─ Locations list
  │   │   └─ Assertions summary
  │   ├─ Tab navigation:
  │   │   ├─ Overview: availability/success rate charts
  │   │   ├─ Results: paginated result list with filters
  │   │   ├─ Alerts: linked em_alert records
  │   │   └─ Logs: filtered syslog entries
  │   └─ Time window selector (1h, 6h, 24h, 7d, 30d)
  │
  └─ User can:
      ├─ Click "Edit" → Monitor Form (v2) pre-populated
      ├─ Toggle "Enabled" → inline update
      ├─ Click result row → result detail view
      └─ Click alert → em_alert record
```

### Journey 3: Bulk Edit Monitors

```
User on Synthetics Management list
  │
  ├─ Select multiple monitors via checkboxes
  ├─ Click "Edit" action
  │   └─ Navigate to Monitor Form - Multi Edit
  │
  ├─ Multi-edit form shows:
  │   ├─ Common fields pre-populated (if all selected share same value)
  │   ├─ Mixed fields shown as "Multiple values"
  │   └─ Only changed fields are submitted
  │
  ├─ Click "Save"
  │   └─ Client script: onMultiMonitorSave
  │       └─ POST /api/sn_sow_synthetics/synthetics_check_bulk/
  │           ├─ Phase 1: Update records with setWorkflow(false)
  │           └─ Phase 2: Batch propagate policies
  │
  └─ Response: { errorCount, recordCount, records[] }
```

### Journey 4: Delete Monitors

```
User on Synthetics Management list
  │
  ├─ Select monitors via checkboxes
  ├─ Click "Delete" action
  │   └─ Confirmation dialog
  │
  ├─ On confirm:
  │   └─ Event: DELETE_SYNTHETICS_CHECKS
  │       ├─ Info toast: "Deleting monitors..."
  │       ├─ Data broker: delete_synthetics_checks
  │       │   └─ Fires BULK_CLEANUP event
  │       ├─ Success toast: "Monitors deleted"
  │       └─ List refresh
  │
  └─ Background: Async cleanup of execution artifacts
```

### Journey 5: Manage Locations

```
User navigates to Admin Center > Manage Locations
  │
  ├─ Locations Landing page:
  │   ├─ Hosted section (built-in, always present)
  │   ├─ MID Server section (admin-created groups)
  │   └─ ACC Cluster section (admin-created)
  │
  ├─ Click "Create Location"
  │   └─ Modal form:
  │       ├─ Name, Description
  │       ├─ Type (MID/ACC)
  │       ├─ For MID: select MID servers
  │       └─ For ACC: select agent cluster
  │
  ├─ Submit:
  │   └─ POST /api/sn_sow_synthetics/location/
  │       ├─ Duplicate check by name
  │       ├─ Create location record
  │       └─ aceUtils.refreshContentBlock("create_location")
  │
  └─ Edit/Delete existing locations via list actions
```

### Journey 6: Assign Roles

```
User navigates to Admin Center > Assign Roles
  │
  ├─ Role assignment form:
  │   ├─ Users section: search and add users
  │   ├─ Groups section: search and add groups
  │   └─ Role selector: Admin/Editor/Viewer
  │
  └─ Click "Save"
      └─ POST /api/sn_sow_synthetics/synthetics_user_groups_roles_api/
          ├─ Assign roles to sys_user_has_role
          ├─ Assign roles to sys_group_has_role
          └─ Response: { errorCount, userCount, groupCount }
```

### Journey 7: Recommendation Workflow (Next Best Action)

```
User views incident form in Service Operations Workspace
  │
  ├─ Data broker: Show recommendation tile for Incident
  │   └─ Checks: app installed? locations exist? CI has HTTP endpoints?
  │
  ├─ If eligible: NBA card appears
  │   └─ "How to Proceed" recommendation card (v2)
  │
  ├─ User clicks "Discover Endpoints"
  │   └─ Data broker: Get Synthetics Discovery Endpoints
  │       └─ POST /api/sn_sow_synthetics/v2/synthetics_bulk_endpoints/
  │           ├─ Traverse CMDB: incident → CI → services → HTTP endpoints
  │           └─ Return discovered endpoints with monitoring status
  │
  ├─ User reviews endpoints:
  │   ├─ Select endpoints to monitor
  │   ├─ See which are already monitored
  │   └─ Review warnings (unreachable URLs, etc.)
  │
  ├─ User clicks "Create Monitors"
  │   └─ Data broker: Create Bulk Monitors
  │       └─ POST /api/sn_sow_synthetics/v2/synthetics_bulk_create/
  │           ├─ Creates monitors with sensible defaults
  │           └─ Updates recommendation_state + telemetry
  │
  └─ Telemetry recorded:
      └─ sn_sow_synthetics_recommendation_telemetry
          ├─ Workflow stage (discovered, created, dismissed)
          ├─ Endpoint counts
          └─ Timing data
```

### Journey 8: Async Bulk Create (API-Driven)

```
External system / script calls API
  │
  ├─ POST /api/sn_sow_synthetics/v1/synthetics_async_bulk_create/
  │   ├─ Content-Type: application/json or text/csv
  │   └─ Body: array of monitor definitions (up to 5,000)
  │
  ├─ Immediate response: 202
  │   └─ { job_id, status: 'pending', status_check_url }
  │
  ├─ Poll for status:
  │   └─ GET /api/sn_sow_synthetics/v1/synthetics_async_bulk_create/{job_id}
  │       └─ { status, total, processed, errors, created }
  │
  └─ Background processing:
      ├─ Batches of 500
      ├─ Self-re-firing events (up to 1000 iterations)
      └─ Final status: completed/failed
```

---

## Cross-Scope Dependency Analysis

### Privilege Breakdown by Target Scope

#### Global Scope (~78 privileges)

**Execute API (Scriptable)**: 25+
- GlideRecord operations: `insert`, `update`, `deleteRecord`, `deleteMultiple`, `setWorkflow`, `autoSysFields`, `setNewGuidValue`
- REST API: `RESTAPIRequest`, `RESTAPIRequestBody`, `RESTAPIResponse`
- Service Result: `ScriptableServiceResultBuilder.setBody/setStatus`
- OAuth: `GlideOAuthClient`, `GlideOAuthClientRequest`, `GlideOAuthClientResponse`
- Credentials: `ScriptableStandardCredentialsProvider`
- Events: `GlideEventManager`
- Utilities: `GlideStringUtil`, `GlideSecurityUtils`, `AutomationAPI`

**Read (Tables)**: ~20
- `ecc_queue`, `ecc_agent` (MID server communication)
- `cmdb_ci`, `cmdb_ci_endpoint_http`, `cmdb_ci_service` (CMDB)
- `cmdb_rel_ci`, `cmdb_rel_type` (relationships)
- `em_event`, `em_alert` (Event Management)
- `sys_user`, `sys_user_has_role`, `sys_group_has_role` (access control)
- `sysauto_script` (scheduled jobs)
- `sys_properties` (configuration)
- `discovery_credentials`, `oauth_2_0_credentials` (credentials)

**Write (Tables)**: ~13
- `ecc_queue` (insert MID messages)
- `cmdb_ci_endpoint_http`, `cmdb_rel_ci` (CMDB management)
- `em_event` (alert generation)
- `sys_user_has_role`, `sys_group_has_role` (role assignment)
- `sysauto_script` (scheduled job management)

**Create (Tables)**: ~14
- Same tables as write, plus `ecc_queue` inserts

**Delete (Tables)**: ~8
- `cmdb_rel_ci`, `ecc_queue`, `sysauto_script`
- `sys_user_has_role`, `sys_group_has_role`

#### ACC Framework Scope (~20 privileges)

- Read/Write/Create/Delete: `sn_agent_policy`, `sn_agent_check`, `sn_agent_check_secure_param`
- Read: `sn_agent_cluster`, `sn_agent_asset`, `sn_agent_check_def`, `sn_agent_policy_state`
- Execute: ACC-specific scriptable APIs

#### Old sn_synthetics App Scope (9 privileges)

- Read/Write/Delete on legacy `sn_synthetics_*` tables
- Used for migration support from old Synthetics app

#### Scoped App Client (1 privilege)

- Read: `sys_store_app` (check if app is installed)

### Cross-Scope Risk Assessment

| Risk Level | Area | Detail |
|-----------|------|--------|
| LOW | GlideRecord ops | Standard operations needed for any scoped app |
| LOW | CMDB read | Required for endpoint discovery |
| MEDIUM | CMDB write | Creates endpoints and relationships |
| MEDIUM | ecc_queue CRUD | Full access to MID communication channel |
| MEDIUM | Role assignment | Write to sys_user_has_role / sys_group_has_role |
| LOW | em_event write | Standard Event Management integration |
| LOW | Credential read | Read-only via ScriptableStandardCredentialsProvider |
| LOW | sysauto_script CRUD | Managed lifecycle (create on monitor create, delete on monitor delete) |
| MEDIUM | deleteMultiple | Bulk delete capability on global tables |

### Integration Dependency Map

```
sn_sow_synthetics (this app)
  │
  ├── Global Platform
  │   ├── GlideRecord API (CRUD on 20+ tables)
  │   ├── REST API framework (request/response handling)
  │   ├── OAuth2 framework (token management)
  │   ├── Credential framework (secure storage)
  │   ├── Event system (gs.eventQueue)
  │   └── Scheduled Jobs (sysauto_script)
  │
  ├── CMDB
  │   ├── cmdb_ci_endpoint_http (monitoring targets)
  │   ├── cmdb_ci_service (service context)
  │   └── cmdb_rel_ci (relationships)
  │
  ├── Event Management
  │   ├── em_event (alert source)
  │   └── em_alert (alert tracking)
  │
  ├── MID Server
  │   ├── ecc_queue (message transport)
  │   └── ecc_agent (server status)
  │
  ├── ACC Framework
  │   ├── sn_agent_policy (execution policies)
  │   ├── sn_agent_check (check definitions)
  │   ├── sn_agent_check_secure_param (credentials)
  │   ├── sn_agent_cluster (cluster config)
  │   └── sn_agent_asset (binary distribution)
  │
  ├── Service Operations Workspace
  │   └── UI integration (screens, record pages)
  │
  ├── Next Best Action
  │   └── Recommendation cards in incident forms
  │
  └── Admin Center (ACE)
      └── Location and role management pages
```
