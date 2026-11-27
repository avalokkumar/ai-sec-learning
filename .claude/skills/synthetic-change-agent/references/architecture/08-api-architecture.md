# 08 - API Architecture

## REST API Registry (7 APIs, 9 Endpoints)

### Single Monitor Management

**POST** `/api/sn_sow_synthetics/synthetics_check_single_api/`
- **ACL**: Editor
- **Handler**: `APIHandler.upsertSingleApiCheck()`
- **Request**: `SingleAPICheck` Zod schema (20+ fields)
- **Response**: `{ sys_id: string }` (200) or validation errors (400)
- **Logic**: Validates payload, body conditions, HTTP codes, hosted limits, credential compatibility -> `CommonUtils.upsertSingleApiCheck()` -> business rule cascade

**GET** `/api/sn_sow_synthetics/synthetics_check_single_api/{id}`
- **ACL**: Viewer
- **Handler**: `APIHandler.fetchSingleApiCheck()`
- **Response**: Full `SingleAPICheck` object (200) or 404

### Bulk Operations

**POST** `/api/sn_sow_synthetics/synthetics_check_bulk/`
- **ACL**: Editor
- **Request**: `BulkUpdate` (check_sys_ids + update fields)
- **Response**: `{ errorCount, recordCount, records[] }`
- **Logic**: Two-phase: (1) update records with `setWorkflow(false)`, (2) batch propagate policies

### Location Management

**POST** `/api/sn_sow_synthetics/location/`
- **ACL**: Viewer (see security note)
- **Request**: `SyntheticsLocation` (name, description, type, mid_list/acc_agents)
- **Response**: `{ sys_id: string }`

### Role Assignment

**POST** `/api/sn_sow_synthetics/synthetics_user_groups_roles_api/`
- **ACL**: Viewer (see security note)
- **Request**: `SyntheticsRoles` (users[], groups[])
- **Response**: `{ errorCount, userCount, groupCount }`

### Endpoint Discovery (V2)

**POST** `/api/sn_sow_synthetics/v2/synthetics_bulk_endpoints/`
- **ACL**: Editor
- **Request**: `{ incident_id, validate_urls?, correlation_id? }`
- **Response**: Discovered endpoints with monitoring status, warnings
- **Logic**: Traverses CMDB relationships from incident -> services -> HTTP endpoints

### Bulk Create (V2 - Synchronous)

**POST** `/api/sn_sow_synthetics/v2/synthetics_bulk_create/`
- **ACL**: Editor
- **Request**: `BulkCreateRequest` (incident_id, endpoints[], idempotency_key, correlation_id)
- **Response**: Per-endpoint results with timing
- **Logic**: Gets incident/service context, creates monitors with defaults, updates recommendation state

### Async Bulk Create (V1)

**POST** `/api/sn_sow_synthetics/v1/synthetics_async_bulk_create/`
- **ACL**: Editor
- **Request**: JSON array/object or CSV
- **Response**: 202 `{ job_id, status: 'pending', status_check_url }`
- **Logic**: Validates governance limits, creates bulk_job record, returns immediately

**GET** `/api/sn_sow_synthetics/v1/synthetics_async_bulk_create/{job_id}`
- **ACL**: Viewer
- **Response**: Job status with summary counts

## API Payload Schemas

### SingleAPICheck
```typescript
{
  name: string,                    // required
  type: "single_api",              // required
  interval: number,                // positive integer
  enabled: boolean,
  method: "GET"|"POST"|"PUT"|"DELETE"|"HEAD"|"OPTIONS"|"PATCH",
  cmdb_ci: string,                 // sys_id of cmdb_ci_endpoint_http
  locations: string[],             // min 1, unique
  should_create_alert: boolean,
  alert_severity: number,          // 1-5
  headers: { key, value }[],
  // At least one required:
  valid_http_code?: string,
  max_latency_ms?: number,
  body_condition?: { type, expression },
  // Optional:
  body?: string, query_string?: string, credential?: string,
  alert_tags?: Record<string,string>, description?: string
}
```

### MidRunnerParams (ECC payload)
```typescript
{
  synthetic_check_sys_id: string,
  location_sys_id: string,
  ci_sys_id: string,
  url: string,
  httpMethod: string,
  headers: { key, value }[],
  body?: string,
  credential_sys_id?: string
}
```

## Outbound Integrations

### HTTP Check Execution (Hosted)
- **Mechanism**: RESTMessageV2
- **Timeout**: 10,000ms
- **Auth**: Basic Auth, API Key, or OAuth2 (via CredentialHelper)

### MID Server Communication
- **Mechanism**: ECC queue (XML payload with base64-encoded JSON)
- **Topic**: JavascriptProbe / SyntheticMonitoringCheckRunner
- **Dedup**: Per-check + per-MID capacity (2000 limit)
- **MID Selection**: Random from UP+validated MIDs in location group

### ACC Framework
- **Policy**: sn_agent_policy (proxy_cluster, publish_status=Queued)
- **Check**: sn_agent_check (sow-synthetic-monitoring binary command)
- **Credentials**: sn_agent_check_secure_param (Basic Auth/API Key only)

### Event Management
- **Table**: em_event
- **Source**: "Synthetic Monitoring"
- **Message Key**: `<checkSysId>_#_<locationSysId>` (dedup per check+location)
- **Severity**: Configurable (1-5), `5` (OK) on success with `resolution_state=Closing`

### Business Service Manager
- **Event**: `sn_sow_synthetic_bsm`
- **API**: `BusinessServiceManagerAPI.addEntryPointWithoutStartDiscovery()` / `removeEntryPoint()`

### CMDB
- **Tables**: cmdb_ci_endpoint_http (CRUD), cmdb_rel_ci (CRUD), cmdb_ci_service (Read)
- **Relationship**: "Connects to::Connected by" (type `5599a965c0a8010e00da3b58b113d70e`)

## Authentication & Credential Flow

| Mode | Basic Auth | API Key | OAuth2 |
|------|-----------|---------|--------|
| Hosted | `req.setBasicAuth()` | Bearer header | Token via GlideOAuthClient (auto-refresh) |
| MID | Credential sys_id in ECC params | Same | Encrypted token in ECC XML |
| ACC | Secure params (user+pass) | Secure param (key) | NOT SUPPORTED |

### OAuth2 Token Refresh
- Checks `expiresIn` < 60 seconds
- Initiates refresh via `GlideOAuthClientRequest` with `grant_type: refresh_token`
- Falls back to error if no refresh token available
