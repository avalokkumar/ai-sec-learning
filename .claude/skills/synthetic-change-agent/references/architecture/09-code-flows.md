# 09 - End-to-End Code Flows

## Flow 1: Monitor Creation (API -> Business Rule -> Execution Artifacts)

```
Client POST /api/sn_sow_synthetics/synthetics_check_single_api/
  │
  ├─ entrypoints.ts:21 → upsertSingleApiCheckEntryPoint()
  │   └─ Creates DI container via createGlideRuntimeInjector()
  │       └─ Injects APIHandler class
  │
  ├─ api_handler.ts:51 → APIHandler.upsertSingleApiCheck()
  │   ├─ Zod parse: SingleAPICheck.safeParse(request.body.data)
  │   │   └─ On failure: 400 with validation errors
  │   ├─ Validate body_condition (regex/xpath/jsonpath/equals)
  │   ├─ Validate valid_http_code (equals must be 100-599, regex must compile)
  │   ├─ validateLocations(): Check hosted glide limit (avgUsagePerMinute)
  │   ├─ validateCredential(): OAuth2 cannot use ACC locations
  │   └─ commonUtils.upsertSingleApiCheck(singleApiCheck)
  │       └─ common.ts → Creates/updates check + single_api records
  │           ├─ Insert check record (sn_sow_synthetics_check)
  │           ├─ Insert single_api record (sn_sow_synthetics_check_single_api)
  │           ├─ Sync headers (delete old, insert new)
  │           └─ Record insert triggers business rule
  │
  ├─ [Business Rule fires: br_single_api_after_upsert]
  │   └─ entrypoints.ts:16 → businessRuleEntryPoint(current, previous)
  │       └─ business_rules.ts:33 → BusinessRules.onSyntheticTableMod()
  │           └─ business_rules.ts:100 → propagateUpsert()
  │
  └─ business_rules.ts:100-247 → propagateUpsert()
      ├─ Determine singleApiCheckSysId from trigger table
      ├─ Fetch full SingleAPICheck via commonUtils
      ├─ Sync CheckExecutionLocation records (add new, delete removed)
      ├─ For each location:
      │   ├─ ACC → upsertPolicyForLocation() (line 249)
      │   │   ├─ Create/update sn_agent_policy
      │   │   ├─ Set publish_status = Queued
      │   │   ├─ Create/update sn_agent_check (command with flags)
      │   │   └─ Sync sn_agent_check_secure_param (credentials)
      │   └─ Hosted/MID → upsertSysautoScriptForLocation() (line 422)
      │       ├─ Create sysauto_script with interval
      │       ├─ Hosted script: runCheckOnInstance('<id>', '<locId>')
      │       └─ MID script: runCheckOnMid('<id>', '<locId>')
      └─ Delete excess policies/sysauto_scripts
```

## Flow 2: Hosted Check Execution

```
Scheduled Job (sysauto_script) fires
  │
  ├─ Script: runCheckOnInstance('<checkId>', '<locationId>')
  │   └─ entrypoints.ts:46 → runCheckOnInstance()
  │       └─ instance_runner.ts:37 → InstanceRunner.runCheckOnInstance()
  │
  ├─ instance_runner.ts:37-44
  │   ├─ Fetch check via commonUtils.fetchOneSingleApiCheck()
  │   ├─ If disabled: skip (log and return)
  │   └─ Call runCheck()
  │
  ├─ instance_runner.ts:46-113 → runCheck()
  │   ├─ Lookup cmdb_ci_endpoint_http for URL
  │   ├─ Create RESTMessageV2
  │   │   ├─ Set endpoint (URL + query_string)
  │   │   ├─ Set HTTP method
  │   │   ├─ Set timeout: 10,000ms
  │   │   ├─ Set headers from check definition
  │   │   └─ Apply credentials via CredentialHelper
  │   ├─ Record start time
  │   ├─ Execute HTTP request: req.execute()
  │   ├─ Record end time
  │   └─ Build CheckResult object
  │
  └─ checkTypeScript.handleUpdateBatch([result])
      └─ [See Flow 6: Result Processing]
```

## Flow 3: MID Server Check Execution

```
Scheduled Job (sysauto_script) fires
  │
  ├─ Script: runCheckOnMid('<checkId>', '<locationId>')
  │   └─ entrypoints.ts:51 → runCheckOnMid()
  │       └─ request_mid_run.ts → RequestMidRun.runCheckOnMid()
  │
  ├─ RequestMidRun.runCheckOnMid()
  │   ├─ Fetch check definition
  │   ├─ Fetch location → mid_location → mid_location_members
  │   ├─ Select random MID from UP + validated members
  │   ├─ Check ECC queue capacity (2000 limit per MID)
  │   ├─ Check for duplicate pending entry (same agent_correlator)
  │   ├─ Build MidRunnerParams (JSON payload)
  │   │   ├─ synthetic_check_sys_id, location_sys_id
  │   │   ├─ url, httpMethod, headers
  │   │   └─ credential_sys_id (or encrypted OAuth token)
  │   ├─ Base64 encode JSON → XML wrapper
  │   └─ Insert ecc_queue output record
  │       ├─ topic: JavascriptProbe
  │       ├─ name: SyntheticMonitoringCheckRunner
  │       └─ agent_correlator: SyntheticMonitoring:<checkId>
  │
  ├─ [MID Server picks up ECC message]
  │   ├─ Executes HTTP request
  │   └─ Posts result back to ecc_queue (input)
  │
  └─ [Business Rule on ecc_queue input]
      └─ entrypoints.ts:56 → midRunnerResultProcessor()
          └─ mid_runner_result_processor.ts → MidRunnerResultProcessor.process()
              ├─ Parse XML payload → extract JSON
              ├─ Convert to CheckResult[] format
              └─ checkTypeScript.handleUpdateBatch(results)
                  └─ [See Flow 6: Result Processing]
```

## Flow 4: ACC Check Execution

```
[Policy created by propagateUpsert - Flow 1]
  │
  ├─ sn_agent_policy + sn_agent_check records exist
  │   ├─ publish_status: Queued
  │   ├─ command: sow-synthetic-monitoring run <url> -m GET --synthetic-id <id> ...
  │   └─ check_def: SyntheticCheckDefinitionSysID
  │
  ├─ [ACC Agent pulls policy updates]
  │   ├─ Downloads sow-synthetic-monitoring binary
  │   ├─ Verifies digital signature
  │   └─ Executes per interval schedule
  │
  ├─ [Agent executes binary]
  │   ├─ Makes HTTP request to target URL
  │   ├─ Collects timing data (DNS, TLS, connect, first_byte, full)
  │   └─ Posts batch JSON results to ECC queue
  │
  └─ [Business Rule on ecc_queue input]
      └─ mid_runner_result_processor.ts → MidRunnerResultProcessor.process()
          ├─ Parse batch results (can be multiple checks)
          ├─ Convert each to CheckResult format
          └─ checkTypeScript.handleUpdateBatch(results)
              └─ [See Flow 6: Result Processing]
```

## Flow 5: Monitor Deletion

```
Delete sn_sow_synthetics_check_single_api record
  │
  ├─ [BEFORE DELETE - Business Rule, order 50]
  │   └─ entrypoints.ts:148 → checkSingleApiDeleteEntryPoint()
  │       └─ business_rules.ts → onCheckSingleApiDelete()
  │           └─ Update recommendation_state: is_monitored = false
  │
  ├─ [BEFORE DELETE - Business Rule, order 100]
  │   └─ business_rules.ts:33 → onSyntheticTableMod()
  │       └─ business_rules.ts:491 → propagateDelete()
  │           └─ propagateDeleteForSingleAPI(deleted, isBefore=true)
  │               └─ firePolicyDeleteEvents() (line 527)
  │                   ├─ Query SingleApiPolicy for this check
  │                   └─ For each policy: gs.eventQueue('sow.synthetics.policy.delete')
  │
  ├─ [CASCADE DELETE by ServiceNow platform]
  │   ├─ Delete headers (sn_sow_synthetics_check_single_api_header)
  │   ├─ Delete policies (sn_sow_synthetics_check_single_api_policy)
  │   ├─ Delete sysauto_scripts
  │   └─ Delete results (sn_sow_synthetics_check_single_api_result)
  │
  ├─ [AFTER DELETE - Business Rule, order 100]
  │   └─ propagateDeleteForSingleAPI(deleted, isBefore=false)
  │       └─ fireCheckDeleteEvent()
  │           └─ gs.eventQueue('sow.synthetics.check.delete')
  │
  ├─ [ASYNC] Script Action: sow.synthetics.check.delete
  │   └─ Delete CheckExecutionLocation records
  │   └─ Delete remaining check records
  │
  └─ [ASYNC] Script Action: sow.synthetics.policy.delete
      └─ Delete sn_agent_policy + sn_agent_check records
```

## Flow 6: Result Processing (Common Path)

```
check_type_script.ts:80 → CheckTypeScript.handleUpdateBatch(checkResults[])
  │
  For each CheckResult:
  │
  ├─ If processFailure == false (normal result):
  │   ├─ Fetch SingleAPICheck definition
  │   ├─ Evaluate assertions:
  │   │   ├─ HTTP Code Match
  │   │   │   ├─ equals: exact match (e.g., "200" == "200")
  │   │   │   └─ regex: pattern match via valueMatchers.matchesRegex()
  │   │   ├─ Latency Check
  │   │   │   └─ timing_full <= max_latency_ms
  │   │   └─ Body Condition (line 120-180)
  │   │       ├─ regex → valueMatchers.matchesRegex()
  │   │       ├─ xpath → valueMatchers.matchesXpath()
  │   │       ├─ jsonpath → valueMatchers.matchesJSONPath()
  │   │       ├─ equals/not_equals → strict comparison
  │   │       └─ contains/not_contains → String.includes()
  │   ├─ Determine success: httpCodeMatches && withinMaxLatency && bodyMatches
  │   ├─ writeResultRecord() (line 253) → insert sn_sow_synthetics_check_single_api_result
  │   └─ writeEventRecord() (line 277) → insert em_event (if should_create_alert)
  │       ├─ source: "Synthetic Monitoring"
  │       ├─ message_key: "<checkSysId>_#_<locationSysId>"
  │       ├─ severity: configured (1-5) or "5" (OK) on success
  │       ├─ resolution_state: "Closing" on success
  │       └─ additional_info: JSON with URL, check IDs, alert_tags
  │
  ├─ If processFailure == true (agent/connection failure):
  │   ├─ Extract IDs from command string via extractSysIdFromCommand()
  │   ├─ Set status = Failure
  │   └─ Set datetime to now (avoid epoch timestamps)
  │
  ├─ updateExecutionLocationRecord() (line 225)
  │   ├─ Find CheckExecutionLocation by check + location
  │   ├─ Update latest_status and latest_run
  │   └─ setWorkflow(false) — prevent triggering business rules
  │
  └─ statusAggregator.run(singleApiCheckSysID, datetime)
      └─ Aggregate per-location statuses into overall check status
```

## Flow 7: Alert Lifecycle

```
em_event inserted by CheckTypeScript (Flow 6)
  │
  ├─ [Event Management processes em_event]
  │   └─ Creates or updates em_alert based on message_key
  │
  ├─ [Business Rule on em_alert insert/update]
  │   └─ entrypoints.ts:76 → emAlertBREntrypointUpsert()
  │       └─ em_alert_business_rule.ts → EmAlertBusinessRule.onUpsert()
  │           ├─ Extract synthetic_check_sys_id from additional_info
  │           ├─ Upsert sn_sow_synthetics_check_alert mapping
  │           │   ├─ Links check to alert
  │           │   └─ Stores latest_synthetic_result_sys_id
  │           ├─ Update open_alert_count on check record
  │           └─ Link result record to alert
  │
  └─ [Business Rule on em_alert delete]
      └─ entrypoints.ts:81 → emAlertBREntrypointDel()
          └─ EmAlertBusinessRule.onDelete()
              ├─ Delete check_alert mapping
              └─ Decrement open_alert_count
```

## Flow 8: V2 Bulk Create (Synchronous)

```
Client POST /api/sn_sow_synthetics/v2/synthetics_bulk_create/
  │
  ├─ entrypoints.ts:99 → bulkCreateApiCheckEntryPoint()
  │   └─ api_handler.ts → APIHandler.bulkCreate()
  │
  ├─ Zod parse: BulkCreateRequest.safeParse()
  │   ├─ incident_id (required)
  │   ├─ endpoints[] (required, array of endpoint configs)
  │   ├─ idempotency_key (required)
  │   └─ correlation_id (optional)
  │
  ├─ bulk_creator.ts → BulkCreator.create()
  │   ├─ Get incident context (CI, service)
  │   ├─ For each endpoint:
  │   │   ├─ Create cmdb_ci_endpoint_http if needed
  │   │   ├─ Create cmdb_rel_ci relationship
  │   │   ├─ Build SingleAPICheck payload with defaults
  │   │   │   ├─ method: GET, interval: 5 min
  │   │   │   ├─ enabled: true
  │   │   │   ├─ valid_http_code: "200"
  │   │   │   └─ locations: from request or default
  │   │   ├─ Call commonUtils.upsertSingleApiCheck()
  │   │   │   └─ [Triggers Flow 1 business rule cascade]
  │   │   └─ Update recommendation_state (is_monitored = true)
  │   └─ Return per-endpoint results with timing
  │
  └─ Response: { results: [...], timing_ms, correlation_id }
```

## Flow 9: Async Bulk Job Processing

```
Client POST /api/sn_sow_synthetics/v1/synthetics_async_bulk_create/
  │
  ├─ entrypoints.ts:108 → bulkAsyncCreateApiCheckEntryPoint()
  │   └─ async_bulk_api_handler.ts → AsyncBulkAPIHandler.bulkAsyncCreateChecks()
  │
  ├─ Governance validation:
  │   ├─ Concurrent jobs per user ≤ 5
  │   ├─ Pending jobs per user ≤ 10
  │   ├─ Rate limits: 10/min, 100/hour, 1000/day
  │   ├─ Payload size ≤ 10 MB
  │   └─ Monitor count ≤ 5,000
  │
  ├─ Create bulk_job record (status: pending)
  │   └─ [Business Rule fires on insert]
  │       └─ entrypoints.ts:138 → bulkJobEventTriggerEntryPoint()
  │           └─ gs.eventQueue('sn_sow_synthetics.bulk_job_process')
  │
  ├─ Response: 202 { job_id, status: 'pending', status_check_url }
  │
  └─ [ASYNC] Script Action: sn_sow_synthetics.bulk_job_process
      ├─ Process batch of 500 items
      │   ├─ Parse CSV or JSON payload
      │   ├─ For each monitor definition:
      │   │   └─ commonUtils.upsertSingleApiCheck()
      │   │       └─ [Triggers Flow 1 cascade]
      │   └─ Update job progress (processed_count, error_count)
      ├─ If more items remain:
      │   └─ Re-fire event (self-chain, max 1000 iterations)
      └─ On completion:
          └─ Update job status: completed/failed

Status Check:
  GET /api/sn_sow_synthetics/v1/synthetics_async_bulk_create/{job_id}
  └─ entrypoints.ts:117 → bulkAsyncCreateApiJobStatusEntryPoint()
      └─ Returns job status, progress counts, errors
```

## Flow 10: Recommendation Discovery

```
Client POST /api/sn_sow_synthetics/v2/synthetics_bulk_endpoints/
  │
  ├─ entrypoints.ts:90 → discoverEndpointsEntryPoint()
  │   └─ api_handler.ts → APIHandler.discoverEndpoints()
  │
  ├─ Input: { incident_id, validate_urls?, correlation_id? }
  │
  ├─ Discovery logic:
  │   ├─ Lookup incident → get cmdb_ci
  │   ├─ Traverse CMDB relationships:
  │   │   ├─ cmdb_ci → cmdb_ci_service (parent services)
  │   │   └─ cmdb_ci_service → cmdb_ci_endpoint_http (connected endpoints)
  │   ├─ For each discovered endpoint:
  │   │   ├─ Check if already monitored (recommendation_state)
  │   │   ├─ Optionally validate URL accessibility
  │   │   └─ Build DiscoveredEndpoint response
  │   └─ Create/update recommendation_state records
  │
  └─ Response: {
      endpoints: [{
        url, ci_sys_id, service_name,
        is_monitored, monitor_sys_id,
        warnings: [...]
      }],
      metadata: { incident_id, correlation_id }
    }
```

## Key Patterns Across Flows

### DI Container Pattern
Every entry point creates a fresh DI container:
```typescript
const handler = createGlideRuntimeInjector().injectClass(TargetClass)
```
This ensures clean state per request and testability via mock injection.

### setWorkflow(false) Pattern
Used in `updateExecutionLocationRecord()` (check_type_script.ts:249) to prevent the CheckExecutionLocation update from re-triggering `onSyntheticTableMod()`, which would cause infinite recursion.

### Error Boundary Pattern
All flows wrap in try-catch at the entry point level. Business rule errors are surfaced via `glideFunctions.addErrorMessage()` for UI display, then re-thrown for logging.

### Batch Processing Pattern
All three execution modes converge at `CheckTypeScript.handleUpdateBatch()`, which processes results identically regardless of source. This single processing path ensures consistent result storage, event generation, and status aggregation.
