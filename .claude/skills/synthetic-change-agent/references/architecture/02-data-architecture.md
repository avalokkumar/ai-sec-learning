# 02 - Data Architecture

## Table Overview (16 Custom Tables)

| Table | Label | Extends | Record Count (Live) |
|-------|-------|---------|-------------------|
| sn_sow_synthetics_check | Check | - | 14 |
| sn_sow_synthetics_check_single_api | Single API | - | 14 |
| sn_sow_synthetics_check_single_api_header | Single API Header | - | 0 |
| sn_sow_synthetics_check_single_api_sysauto_script | Single API Sysauto Script | sysauto_script | 14 |
| sn_sow_synthetics_check_single_api_policy | Single API to Policy | - | 0 |
| sn_sow_synthetics_check_single_api_result | Single API Result | - | 0 |
| sn_sow_synthetics_check_execution_location | Check Execution Location | - | 14 |
| sn_sow_synthetics_check_alert | Check to Alert | - | 0 |
| sn_sow_synthetics_location | Synthetic Location | - | 2 |
| sn_sow_synthetics_private_location | Synthetic Private Locations | sn_agent_cluster | 0 |
| sn_sow_synthetics_mid_location | Synthetic Mid Location | - | 1 |
| sn_sow_synthetics_mid_location_member | Synthetic Mid Location Member | - | 0 |
| sn_sow_synthetics_recommendation_state | Recommendation State | - | 105 |
| sn_sow_synthetics_recommendation_telemetry | Recommendation Telemetry | - | 3 |
| sn_sow_synthetics_bulk_job | Synthetics Bulk Job | - | 1 |
| sn_sow_synthetics_bulk_job_governance | Synthetics Bulk Job Governance | - | 1 |

## Entity Relationship Diagram

```
                        ┌──────────────────────┐
                        │  sn_sow_synthetics   │
                        │       _check         │
                        │──────────────────────│
                        │ name (string, 256)   │
                        │ type (choice)        │
                        │ interval (integer)   │
                        │ enabled (boolean)    │
                        │ should_create_alert  │
                        │ alert_severity       │
                        │ alert_tags           │
                        │ locations (list) ────────────> sn_sow_synthetics_location
                        │ open_alert_count     │
                        └──────────┬───────────┘
                                   │ 1:1
                        ┌──────────┴───────────┐
                        │  ..._check_single    │
                        │       _api           │
                        │──────────────────────│
                        │ method (choice)      │
                        │ body (string, 2048)  │
                        │ query_string         │
                        │ valid_http_code      │
                        │ max_latency_ms       │
                        │ body_condition_type  │
                        │ body_condition_expr  │
                        │ latest_status        │
                        │ latest_run           │
                        │ cmdb_ci ─────────────────────> cmdb_ci
                        │ credential ──────────────────> discovery_credentials
                        └──┬────┬────┬────┬────┘
                           │    │    │    │
              ┌────────────┘    │    │    └────────────┐
              │                 │    │                  │
    ┌─────────┴──────┐  ┌──────┴────┴──┐    ┌─────────┴──────────┐
    │ ..._header     │  │ ..._sysauto  │    │ ..._policy         │
    │ (cascade del)  │  │   _script    │    │ (cascade del)      │
    │────────────────│  │ extends      │    │────────────────────│
    │ key (string)   │  │ sysauto_     │    │ policy ───────────────> sn_agent_policy
    │ value (string) │  │ script       │    └────────────────────┘
    └────────────────┘  └──────────────┘
              │
    ┌─────────┴────────────┐         ┌────────────────────────┐
    │ ..._result           │         │ ..._check_alert        │
    │ (cascade del)        │         │────────────────────────│
    │──────────────────────│         │ check ────────────────────> _check
    │ result (choice)      │         │ alert ────────────────────> em_alert
    │ response_time_full   │         └────────────────────────┘
    │ response_code        │
    │ error_message        │         ┌────────────────────────┐
    │ response_body        │         │ ..._execution_location │
    │ location ────────────────────> │────────────────────────│
    │ alert ───────────────────────> │ check ────────────────────> _check
    │ location_type        │  em_    │ location ─────────────────> _location
    │ location_acc_...     │  alert  │ type (choice)          │
    └──────────────────────┘         │ latest_status          │
                                     │ acc_proxy_cluster ─────> _private_location
                                     │ mid_location ──────────> _mid_location
                                     └────────────────────────┘

    ┌────────────────────┐     ┌──────────────────────┐
    │ _location          │     │ _private_location    │
    │────────────────────│     │ extends              │
    │ name, description  │     │ sn_agent_cluster     │
    │ type (choice)      │     │──────────────────────│
    │ mid_list ──────────────> │ description          │
    │ acc_cluster ─────────>   └──────────────────────┘
    └──────┬─────────────┘
           │
    ┌──────┴──────────────┐    ┌──────────────────────┐
    │ _mid_location       │    │ _mid_location_member │
    │────────────────────│    │──────────────────────│
    │ name, description  │<───│ mid_location         │
    └────────────────────┘    │ ecc_agent ───────────────> ecc_agent
                              └──────────────────────┘

    ┌────────────────────────┐  ┌───────────────────────────┐
    │ _recommendation_state  │  │ _recommendation_telemetry │
    │────────────────────────│  │───────────────────────────│
    │ incident ──────> incident│  │ incident ─────> incident  │
    │ endpoint_id, url       │  │ incident_number           │
    │ is_monitored           │  │ card_shown, card_dismissed│
    │ creation_status        │  │ endpoints_discovered      │
    │ monitor_sys_id ──> _check│  │ monitors_created/failed   │
    │ single_api_check_sys_id│  │ workflow_status           │
    │ business_service       │  │ user ──────────> sys_user  │
    │ created_by_user        │  │ correlation_id            │
    │ idempotency_key        │  └───────────────────────────┘
    │ correlation_id         │
    └────────────────────────┘

    ┌────────────────────────┐  ┌────────────────────────────┐
    │ _bulk_job              │  │ _bulk_job_governance       │
    │────────────────────────│  │────────────────────────────│
    │ job_id (string)        │<─│ bulk_job                   │
    │ status (choice)        │  │ payload_size_bytes         │
    │ total/processed/       │  │ user_request_count_*       │
    │   success/error_count  │  │ instance_concurrent_jobs   │
    │ payload_json           │  │ timeout_*                  │
    │ file_attachment        │  └────────────────────────────┘
    │ created_by ──> sys_user│
    └────────────────────────┘
```

## Platform Table Dependencies (20+ tables)

| Platform Table | Access | Purpose |
|---------------|--------|---------|
| em_event | Create, Write | Alert event creation on check failure |
| em_alert | Read (via reference) | Alert status tracking |
| sn_agent_policy | Full CRUD | ACC policy lifecycle |
| sn_agent_check | Full CRUD | ACC check definitions |
| sn_agent_check_secure_param | Full CRUD | ACC credential params |
| sn_agent_cluster | Create, Write, Extend | ACC cluster management |
| sn_agent_in_agentcluster | Read, Create, Write | Cluster membership |
| ecc_agent | Read | MID server validation |
| ecc_queue | Full CRUD | MID server communication |
| sysauto_script | Extend | Scheduled job execution |
| incident | Read | Recommendation workflow |
| cmdb_ci_endpoint_http | Read, Create, Write | HTTP endpoint CIs |
| cmdb_rel_ci | Full CRUD | Service-endpoint relationships |
| cmdb_ci_service | Read | Business service lookup |
| discovery_credentials | Read | Credential lookup |
| oauth_2_0_credentials | Read | OAuth2 config |
| sys_user | Read | User references |
| sys_user_has_role | Read, Create, Write | Role assignment |
| sys_group_has_role | Read, Create, Write | Group role assignment |
| sys_attachment | Read (via reference) | Bulk job file attachments |

## Database View

**Name**: `sn_sow_synthetics_view_check_to_service`

Joins check to service through CMDB relationships:
```
cmdb_rel_ci (rel)
  JOIN sn_sow_synthetics_check_single_api (singleapi) ON rel.child = singleapi.cmdb_ci
  JOIN sn_sow_synthetics_check (check) ON singleapi.check = check.sys_id
```

## Data Retention

- **Results table**: 21-day auto-flush via `sys_auto_flush` (1,814,400 seconds)
- **All other tables**: No automatic cleanup (persist until manually deleted)

## Indexes

| Table | Index | Column | Unique |
|-------|-------|--------|--------|
| check_single_api_result | Single API Index | check_single_api | No |
| recommendation_state | Correlation ID Index | correlation_id | No |
| recommendation_telemetry | Correlation ID Index | correlation_id | No |

## Domain Support

All 16 custom tables include `sys_domain` and `sys_domain_path` columns for multi-tenant domain separation.

## Notable Issue

**ACL Bug on mid_location_member**: ACLs in `mid_location_member.now.ts` reference `DBTables.MidLocation.Name` instead of `DBTables.MidLocationMember.Name`, leaving the member table without dedicated ACLs.
