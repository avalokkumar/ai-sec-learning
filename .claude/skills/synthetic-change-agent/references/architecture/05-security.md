# 05 - Security Architecture

## Role Hierarchy

```
syntheticsAdminRole (sn_sow_synthetics.synthetics_admin)
  ├── syntheticsEditorRole (sn_sow_synthetics.synthetics_editor)
  │     ├── syntheticsViewerRole (sn_sow_synthetics.synthetics_viewer)
  │     │     ├── sow_user (platform)
  │     │     ├── cmdb_read (platform)
  │     │     ├── agent_client_collector_user (platform)
  │     │     ├── evt_mgmt_operator (platform)
  │     │     └── credentialReaderRole (sn_sow_synthetics.credential_reader)
  │     ├── credential_admin (platform)
  │     └── sn_cmdb_editor (platform)
  ├── agent_client_collector_admin (platform)
  └── sn_sow_admin.sow_admin_center_user (platform)

syntheticMonitorResultWriterRole (sn_sow_synthetics.synthetics_event_writer)
  └── Contained by: mid_server (platform role, hardcoded sys_id)
```

## ACL Matrix

| Table | read | write | create | delete | report_view |
|-------|------|-------|--------|--------|-------------|
| check | Viewer | Editor | Editor | Editor | Admin |
| check_single_api | Viewer | Editor | Editor | Editor | Admin |
| check_single_api_header | Viewer | Editor | Editor | Editor | Admin |
| check_single_api_result | Viewer | EventWriter | EventWriter | Admin | Viewer |
| check_single_api_policy | Admin | Admin | Admin | Admin | Admin |
| check_execution_location | Viewer | Editor | Editor | Editor | Admin |
| location | Viewer | Admin | Admin | Admin | Admin |
| private_location | Viewer | Admin | Admin | Admin | Admin |
| mid_location | Viewer | Admin | Admin | Admin | Admin |
| check_alert | Viewer | Admin | Admin | Admin | - |
| recommendation_state | Viewer | Editor | Editor | Admin | Admin |
| recommendation_telemetry | Viewer | Editor | Editor | Admin | Admin |
| bulk_job | Admin | Admin | Admin | Admin | Admin |
| bulk_job_governance | Admin | Admin | Admin | Admin | - |

### REST API ACLs

| API Route | Method | Required Role |
|-----------|--------|--------------|
| `/synthetics_check_single_api/` | POST | Editor |
| `/synthetics_check_single_api/{id}` | GET | Viewer |
| `/synthetics_check_bulk/` | POST | Editor |
| `/location/` | POST | Viewer* |
| `/synthetics_user_groups_roles_api/` | POST | Viewer* |
| `/v2/synthetics_bulk_endpoints/` | POST | Editor |
| `/v2/synthetics_bulk_create/` | POST | Editor |
| `/v1/synthetics_async_bulk_create/` | POST | Editor |
| `/v1/synthetics_async_bulk_create/{job_id}` | GET | Viewer |

*Security concerns noted below

## Cross-Scope Privileges (123 Total)

| Category | Count |
|----------|-------|
| Execute API (GlideRecord, REST, OAuth, etc.) | 55 |
| Read (tables) | 33 |
| Create (tables) | 14 |
| Write (tables) | 13 |
| Delete (tables) | 8 |

All privileges status: **Allowed** (zero denied).

### By Target Scope
- **Global scope**: ~78 privileges (GlideRecord ops, REST, OAuth, platform tables)
- **ACC Framework**: ~20 privileges (sn_agent_policy, sn_agent_check, etc.)
- **Old sn_synthetics app**: 9 privileges (migration support)
- **Scoped App Client**: 1 privilege (sys_store_app read)

## Credential Security

### Types Supported
| Type | Storage | Resolution |
|------|---------|-----------|
| Basic Auth | discovery_credentials | ScriptableStandardCredentialsProvider |
| API Key | discovery_credentials | ScriptableStandardCredentialsProvider |
| OAuth2 | oauth_2_0_credentials | GlideOAuthClient with token refresh |

### Per-Execution Mode
- **Hosted**: Credentials resolved server-side, applied to RESTMessageV2
- **MID**: Credential sys_id sent in ECC params; MID resolves locally. OAuth token encrypted via `AutomationAPI.encrypt()`
- **ACC**: Credentials as secure parameters (sn_agent_check_secure_param). **OAuth2 NOT supported**

## Security Concerns

### HIGH: mid_location_member ACLs Target Wrong Table
ACLs in `mid_location_member.now.ts` all reference `sn_sow_synthetics_mid_location` instead of `sn_sow_synthetics_mid_location_member`, leaving the member table unprotected.

### MEDIUM: Location/Role APIs Use readAcl
- `POST /location/` uses `readAcl` (Viewer) instead of `editAcl` -- platform table ACLs still protect writes
- `POST /synthetics_user_groups_roles_api/` uses `readAcl` (Viewer) -- potential privilege escalation risk

### LOW: Hardcoded mid_server Role sys_id
The `mid_server` role sys_id `e76b74ba0ab3015700a3263b26e5e9d5` is hardcoded with comment "seems stable across instances."

### LOW: Sysauto_script Table Has No Custom ACLs
Inherits from platform `sysauto_script` ACLs (typically admin only).

### INFORMATIONAL: Broad Cross-Scope Surface
123 privileges is wide -- includes full CRUD on `ecc_queue`, `cmdb_rel_ci`, `GlideRecord.deleteMultiple`, and write to `sys_user_has_role`/`sys_group_has_role`.
