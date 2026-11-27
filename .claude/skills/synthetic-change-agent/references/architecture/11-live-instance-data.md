# Live Instance Data Report

> **Source**: Local GLL instance at `localhost:8080` (admin:admin)
> **App Version**: 1.5.1
> **App Scope**: `sn_sow_synthetics`
> **App Name**: Synthetic Monitoring
> **App sys_id**: `16ade75aa323021035ce4514d31e61aa`

---

## 1. Table Record Counts (Live Snapshot)

| Table | Record Count | Notes |
|-------|-------------|-------|
| `sn_sow_synthetics_check` | 14 | All monitors for "Search & Discovery" service |
| `sn_sow_synthetics_check_single_api` | 14 | 1:1 with check records |
| `sn_sow_synthetics_check_single_api_result` | 0 | No executions have completed |
| `sn_sow_synthetics_location` | 2 | "Current Instance" (Hosted) + "TestMidLocation" (MID) |
| `sn_sow_synthetics_check_execution_location` | 14 | 1 per check (all on TestMidLocation) |
| `sn_sow_synthetics_check_alert` | 0 | No alerts generated |
| `sn_sow_synthetics_recommendation_state` | 105 | Endpoint discovery results |
| `sn_sow_synthetics_recommendation_telemetry` | 3 | Workflow tracking for 3 incidents |
| `sn_sow_synthetics_bulk_job` | 1 | 1 completed job (1 error) |
| `sn_sow_synthetics_check_single_api_header` | 0 | No custom headers configured |
| `sn_sow_synthetics_mid_location` | 1 | MID server group |
| `sn_sow_synthetics_mid_location_member` | 0 | No MID servers assigned to group |
| `sn_sow_synthetics_check_single_api_policy` | 0 | No ACC policies (no ACC locations) |
| `sn_sow_synthetics_private_location` | 0 | No ACC clusters configured |
| `sn_sow_synthetics_bulk_job_governance` | 1 | Governance record for bulk job |

---

## 2. Configured Locations

| Name | Type | sys_id | Description |
|------|------|--------|-------------|
| Current Instance | Hosted Location | `335c38f5534332308e4dedeefa7b1314` | Run synthetic checks hosted on the current instance |
| TestMidLocation | Mid Location | `fbf2f378ff1b3210b25fffffffffff1a` | testing |

---

## 3. Active Monitors (14 Total)

All monitors were auto-created from incident **INC0010071** for the service **"Search & Discovery - SVC-1771913332038-3589"**.

| Monitor Name | Method | Interval | Location | Severity | CMDB Endpoint |
|-------------|--------|----------|----------|----------|---------------|
| GET /beta/products/0-80 | GET | 5 min | TestMidLocation | Critical | https://api.ecommerce.example.com/beta/products/0-80 |
| GET /v4/products/0-69 | GET | 5 min | TestMidLocation | Critical | https://catalog.example.com/v4/products/0-69 |
| GET /beta/products/0-84 | GET | 5 min | TestMidLocation | Critical | https://notify.example.com/beta/products/0-84 |
| GET /v1/products/0-3 | GET | 5 min | TestMidLocation | Critical | https://inventory.example.com/v1/products/0-3 |
| GET /v2/products/0-23 | GET | 5 min | TestMidLocation | Critical | https://inventory.example.com/v2/products/0-23 |
| GET /beta/products/0-90 | GET | 5 min | TestMidLocation | Critical | https://support.example.com/beta/products/0-90 |
| GET /v2/products/0-30 | GET | 5 min | TestMidLocation | Critical | https://support.example.com/v2/products/0-30 |
| GET /v3/products/0-41 | GET | 5 min | TestMidLocation | Critical | https://payment.example.com/v3/products/0-41 |
| GET /v4/products/0-61 | GET | 5 min | TestMidLocation | Critical | https://payment.example.com/v4/products/0-61 |
| GET /v1/products/0-14 | GET | 5 min | TestMidLocation | Critical | https://mobile-api.example.com/v1/products/0-14 |
| GET /v2/products/0-31 | GET | 5 min | TestMidLocation | Critical | https://helpdesk.example.com/v2/products/0-31 |
| GET /v1/products/0-5 | GET | 5 min | TestMidLocation | Critical | https://analytics.example.com/v1/products/0-5 |
| GET /beta/products/0-82 | GET | 5 min | TestMidLocation | Critical | https://auth.example.com/beta/products/0-82 |
| GET /v2/products/0-38 | GET | 5 min | TestMidLocation | Critical | https://reports.example.com/v2/products/0-38 |

**Common Configuration**:
- All monitors: `enabled=true`, `should_create_alert=true`, `alert_severity=Critical`
- All use `valid_http_code=200`, no credentials, no body conditions
- All assigned to MID location "TestMidLocation"
- None have executed yet (`latest_run` and `latest_status` are empty)

---

## 4. Dynamically Created Scheduled Scripts (14 Active)

Each monitor has a corresponding `sn_sow_synthetics_check_single_api_sysauto_script` record:

| Scheduled Script Name | run_type | Active |
|----------------------|----------|--------|
| ...GET /v2/products/0-23...-s | Periodically | true |
| ...GET /v2/products/0-38...-s | Periodically | true |
| ...GET /beta/products/0-82... | Periodically | true |
| ...GET /beta/products/0-80... | Periodically | true |
| ...GET /beta/products/0-84... | Periodically | true |
| ...GET /v4/products/0-69...-s | Periodically | true |
| ...GET /beta/products/0-90... | Periodically | true |
| ...GET /v2/products/0-30...-s | Periodically | true |
| ...GET /v3/products/0-41...-s | Periodically | true |
| ...GET /v4/products/0-61...-s | Periodically | true |
| ...GET /v1/products/0-14...-s | Periodically | true |
| ...GET /v1/products/0-3...-sy | Periodically | true |
| ...GET /v2/products/0-31...-s | Periodically | true |
| ...GET /v1/products/0-5...-sy | Periodically | true |

---

## 5. Business Rules (15 Active)

| Name | Table | When | Insert | Update | Delete | Order | Filter |
|------|-------|------|--------|--------|--------|-------|--------|
| Delete Recommendation State on Single AP | check_single_api | before | - | - | Y | 50 | - |
| SingleApiPolicyCRUD | check_single_api_policy | after | - | - | Y | 100 | - |
| HostedLocationBR | location | before | Y | Y | Y | 100 | - |
| LocationAfterUpsertBR | location | after | Y | Y | - | 300 | - |
| LocationDelBR | location | before | - | - | Y | 200 | - |
| Bulk Job Event Trigger | bulk_job | after | Y | - | - | 100 | - |
| SingleApiCRUD | check_single_api | after | Y | Y | - | 100 | - |
| SingleApiBeforeDelete | check_single_api | before | - | - | Y | 100 | - |
| Synthetics Mid Runner Result Processor | ecc_queue | async | Y | - | - | 100 | `queue=input^name=SyntheticMonitoringCheckRunner` |
| Synthetic Monitoring alert mapping (delete) | em_alert | after | - | - | Y | 100 | `source=Synthetic Monitoring` |
| Synthetic Monitoring alert mapping (upsert) | em_alert | after | Y | Y | - | 100 | `source=Synthetic Monitoring^additional_infoVALCHANGES^ORstateVALCHANGES` |
| SingleApiCRUD (delete) | check_single_api | after | - | - | Y | 100 | - |
| SingleApiHeaderCRUD | check_single_api_header | after | Y | Y | Y | 100 | - |
| CheckCRUD | check | after | Y | Y | - | 100 | - |
| SingleApiPolicyCRUD (upsert) | check_single_api_policy | after | Y | Y | - | 100 | - |

---

## 6. Script Includes (5)

| Name | API Name | Client Callable | Active |
|------|----------|----------------|--------|
| SyntheticMonitorResourceGenerator | sn_sow_synthetics.SyntheticMonitorResourceGenerator | No | Yes |
| Add monitor count | sn_sow_synthetics.Add monitor count | No | Yes |
| SyntheticsConstants | sn_sow_synthetics.SyntheticsConstants | No | Yes |
| SyntheticsListTransform | sn_sow_synthetics.SyntheticsListTransform | No | Yes |
| SyntheticsResultListTransform | sn_sow_synthetics.SyntheticsResultListTransform | No | Yes |

---

## 7. REST API Definitions (7 APIs, 9 Operations)

| API Name | Base URI | Operations |
|----------|---------|------------|
| SyntheticsCRUD | `/api/sn_sow_synthetics/synthetics_check_single_api` | POST /, GET /{id} |
| SyntheticsBulkCRUD | `/api/sn_sow_synthetics/synthetics_check_bulk` | POST / |
| SyntheticsUserGroupsCRUD | `/api/sn_sow_synthetics/synthetics_user_groups_roles_api` | POST / |
| SyntheticsLocationCRUD | `/api/sn_sow_synthetics/location` | POST / |
| SyntheticsEndpointDiscovery | `/api/sn_sow_synthetics/synthetics_bulk_endpoints` | POST / |
| SyntheticsAsyncBulkCreate | `/api/sn_sow_synthetics/synthetics_async_bulk_create` | POST /, GET /{job_id} |
| SyntheticsBulkCreate | `/api/sn_sow_synthetics/synthetics_bulk_create` | POST / |

---

## 8. Roles (5 Custom Roles)

| Role Name | sys_id |
|-----------|--------|
| sn_sow_synthetics.synthetics_viewer | `23d831da4f954692aa69541e9c2e38cc` |
| sn_sow_synthetics.synthetics_editor | `53c14a84e21643dda3207b143727cf46` |
| sn_sow_synthetics.synthetics_admin | `eea14590d3594e1380d82bc27df5ef8a` |
| sn_sow_synthetics.synthetics_event_writer | `840b66ba0ab3015700a3263b263940ce` |
| sn_sow_synthetics.credential_reader | `d017fb56fb1f48ba91733fa9a7366e55` |

---

## 9. System Events (6 Registered) & Script Actions (6)

| Event Name | Fired By | Script Action | Active |
|-----------|----------|---------------|--------|
| `sn_sow_synthetic_migration` | fixscript | Migrate synthetic version | Yes |
| `sow.synthetics.policy.delete` | script | Synthetics Policy Deletion Handler | Yes |
| `sow.synthetics.bulk.cleanup` | script | Synthetics Bulk Cleanup Handler | Yes |
| `sn_sow_synthetic_bsm` | synthetics_service_association | Trigger business service manager | Yes |
| `sow.synthetics.check.delete` | script | Synthetics Check Deletion Handler | Yes |
| `sn_sow_synthetics.bulk_job_process` | Business Rule | Process Bulk Job Batch | Yes |

---

## 10. System Properties (1)

| Property | Type | Value | Description |
|----------|------|-------|-------------|
| `sn_sow_synthetics.logger` | string | (empty) | Controls logging output. Levels: debug, info, notice, warning, err, crit. Default: notice |

---

## 11. Cross-Scope Privileges (123 Total)

| Operation Type | Count |
|---------------|-------|
| Execute API | 55 |
| Read | 33 |
| Create | 14 |
| Write | 13 |
| Delete | 8 |
| **Total** | **123** |

All privileges have status: **Allowed**.

---

## 12. UI Builder Components (from Instance)

### 12.1 Macroponents (16)

| Name | Category | sys_id |
|------|----------|--------|
| Synthetic Record (SRP Record Copy) | Page | `08fcc03d879c5e10513fcb75dabb35d7` |
| logs connector | Page | `0d4e2df2a17bc610f87719d9c06dc312` |
| default (Overview) | Sub Page | `0f2d16b6873b0e50879f87f7dabb3593` |
| Synthetic Monitoring - How to Proceed | Page | `11346542537132103dd9565b21f7b4d3` |
| Synthetics Monitor Form - Default | Component | `1d05bba687f41290513fcb75dabb35ba` |
| Synthetics Alerts | Sub Page | `1ff8f19aff1322105458ffffffffff87` |
| New Synthetic Monitor | Page | `20ac16d5433b06106748b9ef8ab8f212` |
| Assign roles default | Page | `45c8ce997f021210c84659275c866551` |
| Synthetics Management - Default | Page | `5ddf6b52a363021035ce4514d31e6187` |
| Assertions Component | Page | `5e2ea529436312106748b9ef8ab8f28e` |
| Manage locations default | Page | `68171a1d7f421210c84659275c8665f8` |
| Locations landing | Component | `bd9586b8ff992210c846ffffffffff70` |
| Synthetics Monitor Form - Multi Edit | Component | `bf4a438a7f002210c84659275c86653d` |
| Synthetic Monitoring - How to Proceed (v2) | Page | `c5572f3d532132106eb9ddeeff7b125f` |
| SOW Synthetics Home | Page | `e9366d71879d5210879f87f7dabb35c2` |
| Create new location | Component | `ef21927cffd92210c846ffffffffff8a` |

### 12.2 Screen Types (8)

| Name | sys_id |
|------|--------|
| Synthetics New Monitor | `10ac1695433b06106748b9ef8ab8f2fc` |
| Assign roles | `34c8ce997f021210c84659275c86654e` |
| Synthetics Management | `49df6b52a363021035ce4514d31e6180` |
| Synthetics New Monitor V2 | `510537a687f41290513fcb75dabb35a0` |
| Alerts | `5bf8f19aff1322105458ffffffffff81` |
| Manage locations | `6c171a1d7f421210c84659275c8665f5` |
| Configuration Item | `6e486a49870c9210513fcb75dabb353a` |
| Overview | `c32d5676873b0e50879f87f7dabb35ed` |

### 12.3 Screens (14)

| Screen Name | Screen Type | Macroponent |
|------------|------------|-------------|
| Assign roles default | Assign roles | Assign roles default |
| Synthetic Record (SRP Record Copy) | Record | Synthetic Record (SRP Record Copy) |
| Synthetics Overview | Overview | default |
| Synthetic Monitoring - How to Proceed | Recommendation card base | Synthetic Monitoring - How to Proceed |
| SOW Synthetics Home | Home | SOW Synthetics Home |
| Create new location | Manage locations | Create new location |
| Synthetics Monitor Form - Multi Edit | Synthetics New Monitor V2 | Synthetics Monitor Form - Multi Edit |
| Synthetic Monitoring - How to Proceed | Base Guidance Experience | Synthetic Monitoring - How to Proceed |
| Synthetics Management - Default | Synthetics Management | Synthetics Management - Default |
| Synthetics Alerts | Alerts | Synthetics Alerts |
| New Synthetic Monitor | Synthetics New Monitor | New Synthetic Monitor |
| Manage locations default | Manage locations | Manage locations default |
| Synthetics Monitor Form - Default | Synthetics New Monitor V2 | Synthetics Monitor Form - Default |
| Locations landing | Manage locations | Locations landing |

### 12.4 Data Brokers (4)

| Name | sys_id |
|------|--------|
| Delete Synthetics Checks | `526b40c9ff7532109a07ffffffffffcf` |
| Check Synthetic Installation | `5b350853ff1a3210b25fffffffffffae` |
| Check Synthetic Location | `6a9ef3c3ff7e3610b25fffffffffff48` |
| Show recommendation tile for Incident | `eff2a1acff7a7610b25fffffffffffce` |

---

## 13. ACC Framework Configuration

### Check Type (1)

| Name | Instance Script |
|------|----------------|
| SOW Synthetic Monitoring | `checkTypeHandleBatchUpdate(checkResults)` via `src/server/entrypoints.js` |

### Check Definition (1)

| Name | sys_id |
|------|--------|
| sow-synthetic.monitoring | `b173882b663940cdb0e18ee4f3d1611f` |

### Asset Name (1)

| Name | sys_id |
|------|--------|
| sow-synthetic-monitoring | `1a16a87034ac4907b69650ffee6e499c` |

---

## 14. Navigation Modules (6)

| Title | Link Type | Required Roles |
|-------|----------|---------------|
| Synthetic Locations | List of Records | synthetics_admin |
| Single API | List of Records | (none) |
| Mid Locations | List of Records | synthetics_admin |
| Single API Results | List of Records | (none) |
| Execution Locations | List of Records | synthetics_admin |
| Logs | List of Records | synthetics_admin |

---

## 15. Recommendation Telemetry (3 Workflow Instances)

| Incident | Service | Endpoints Discovered | Selected | Created | Failed | Status |
|----------|---------|---------------------|----------|---------|--------|--------|
| INC0010004 | Analytics API Service | 40 | 40 | 37 | 0 | Completed |
| INC0010058 | Inventory Management API Service | 5 | 0 | 0 | 0 | Shown |
| INC0010071 | Search & Discovery | 100 | 2 | 2 | 0 | Completed |

---

## 16. Bulk Jobs (1)

| Job ID | Status | Total | Processed | Success | Errors | Type |
|--------|--------|-------|-----------|---------|--------|------|
| BCJ-1772694327822-224c39f7 | Completed | 1 | 1 | 0 | 1 | JSON |

---

## 17. Instance Observations

1. **No results yet**: All 14 monitors are active but have not produced any execution results. This suggests the MID server (`TestMidLocation`) has no members assigned (0 records in `mid_location_member`), so checks cannot execute.

2. **Auto-created monitors**: All monitors were created via the recommendation workflow from incident INC0010071, demonstrating the end-to-end recommendation flow is functional.

3. **Recommendation workflow active**: 3 incidents have triggered the recommendation workflow with varying success (37, 0, and 2 monitors created respectively).

4. **No ACC setup**: Zero private locations and zero ACC policies indicate the ACC execution mode is not configured on this instance.

5. **Hosted location exists but unused**: "Current Instance" hosted location exists but no monitors are assigned to it -- all 14 monitors use the MID location.

6. **Bulk job had an error**: The single bulk job completed but with 1 error out of 1 total items, indicating a validation or creation failure.
