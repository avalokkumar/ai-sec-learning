# 06 - Automation Architecture

## System Events (6 Registered)

| Event Name | Fired By | Script Action | Async |
|-----------|----------|---------------|-------|
| `sow.synthetics.check.delete` | BR (after SingleApi delete) | Synthetics Check Deletion Handler | Yes |
| `sow.synthetics.policy.delete` | BR (before SingleApi delete) | Synthetics Policy Deletion Handler | Yes |
| `sow.synthetics.bulk.cleanup` | Script (after bulk delete) | Synthetics Bulk Cleanup Handler | Yes |
| `sn_sow_synthetics.bulk_job_process` | BR (after bulk_job insert) | Process Bulk Job Batch | Yes |
| `sn_sow_synthetic_bsm` | Monitor create/delete | Trigger business service manager | Yes |
| `sn_sow_synthetic_migration` | Fix script | Migrate synthetic version | Yes |

## Scheduled Jobs

### Dynamic Scheduled Jobs (sysauto_script)
Created/destroyed by business rules per monitor+location combination:
- **Type**: Periodic (run_type: 'periodically')
- **Interval**: Configurable per monitor (5-1440 minutes)
- **Hosted script**: `runCheckOnInstance('<singleApiCheckSysId>', '<locationSysId>')`
- **MID script**: `runCheckOnMid('<singleApiCheckSysId>', '<locationSysId>')`
- **Lifecycle**: Created on insert/update, cascade deleted on monitor delete

### Table Cleaner (sys_auto_flush)
- **Table**: `sn_sow_synthetics_check_single_api_result`
- **Retention**: 21 days (1,814,400 seconds)

### Bulk Job Cleanup (designed for external schedule)
- Entry point: `bulkJobCleanupEntryPoint()`
- Recommended: every 5-10 minutes
- Detects timed-out (30min) and stale (60min) jobs

## Event Processing Chains

### Chain 1: Monitor Creation/Update
```
SingleApi record insert/update
  -> BR: br_single_api_after_upsert (after)
    -> BusinessRules.onSyntheticTableMod()
      -> propagateUpsert()
        -> ACC: create/update sn_agent_policy + sn_agent_check + secure_params
        -> Hosted/MID: create/update sysauto_script
        -> Sync CheckExecutionLocation records
```

### Chain 2: Check Execution (Hosted)
```
Scheduled Job fires
  -> InstanceRunner.runCheckOnInstance()
    -> RESTMessageV2.execute() (HTTP request)
    -> CheckTypeScript.handleUpdateBatch()
      -> Write result record
      -> Write em_event (if alerting enabled)
      -> Update CheckExecutionLocation
      -> StatusAggregator.run()
```

### Chain 3: Check Execution (MID)
```
Scheduled Job fires
  -> RequestMidRun.runCheckOnMid()
    -> Insert ECC queue output (JavascriptProbe)
      -> MID picks up, executes HTTP request
      -> MID posts result to ECC queue input
        -> BR (async): MidRunnerResultProcessor.process()
          -> CheckTypeScript.handleUpdateBatch()
```

### Chain 4: Check Execution (ACC)
```
Business Rule creates sn_agent_policy + sn_agent_check
  -> ACC agent pulls policy updates
  -> Agent downloads & verifies binary
  -> Agent executes per schedule
  -> Agent posts batch results to ECC queue
    -> MidRunnerResultProcessor.process()
      -> CheckTypeScript.handleUpdateBatch()
```

### Chain 5: Alert Lifecycle
```
CheckTypeScript writes em_event
  -> Event Management creates/updates em_alert
    -> BR: EmAlertBusinessRule.onUpsert()
      -> Upsert check_alert mapping
      -> Update open_alert_count on check
      -> Link result record to alert
```

### Chain 6: Monitor Deletion
```
Delete SingleApi record
  -> BR (before, order 50): Delete recommendation_state records
  -> BR (before, order 100): Fire sow.synthetics.policy.delete (per ACC policy)
  -> Cascade: Delete headers, policies, sysauto_scripts, results
  -> BR (after, order 100): Fire sow.synthetics.check.delete
    -> [async] Delete execution_location + check records
    -> [async] Delete ACC policy records
```

### Chain 7: Async Bulk Job Processing
```
POST /v1/synthetics_async_bulk_create
  -> Validate governance (concurrency, rate limits, payload)
  -> Create bulk_job record (status=pending)
  -> BR fires sn_sow_synthetics.bulk_job_process event
    -> Script Action: process batch (500 items)
    -> If more items: re-fire event (self-chain, max 1000 iterations)
    -> On completion: status=completed
```

## Governance Limits (Bulk Operations)

| Limit | Value |
|-------|-------|
| Concurrent jobs per user | 5 |
| Pending jobs per user | 10 |
| Rate limit (per minute) | 10 |
| Rate limit (per hour) | 100 |
| Rate limit (per day) | 1000 |
| Payload size | 10 MB |
| Monitors per request | 5,000 |
| Batch size | 500 items |
| Job timeout | 15-30 minutes |
| Max event iterations | 1,000 |

## ECC Queue Protocol (MID Server)

- **Output**: Instance -> MID (topic: JavascriptProbe, name: SyntheticMonitoringCheckRunner)
- **Input**: MID -> Instance (results)
- **Deduplication**: Per-check check for pending entries (same agent_correlator)
- **Capacity limit**: 2,000 pending entries per MID server
- **Correlation**: `SyntheticMonitoring:<checkSysId>`
