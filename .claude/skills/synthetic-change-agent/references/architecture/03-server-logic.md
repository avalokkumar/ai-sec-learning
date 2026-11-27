# 03 - Server-Side Logic

## Dependency Injection Architecture

Uses `typed-inject` for compile-time safe DI:

```
createInjector()
  ├── VALUES (platform bindings):
  │   ├── glideRecordFactory -> GlideRecord constructor (decorated for null handling)
  │   ├── glideAggregateFactory, glideDateTimeFactory
  │   ├── glideFunctions -> {info, error, base64Encode/Decode, eventQueue, ...}
  │   ├── restMessageV2Factory -> RESTMessageV2 constructor
  │   ├── glideOAuthClient/RequestFactory
  │   ├── credentialsProviderFactory -> StandardCredentialsProvider
  │   ├── valueMatchers -> {matchesRegex, matchesXpath, matchesJSONPath}
  │   └── eccPayloadAsJson -> XML payload parser
  └── CLASSES (resolution order):
      ├── commonUtils: CommonUtils
      ├── businessRules: BusinessRules
      ├── statusAggregator: StatusAggregator
      ├── checkTypeScript: CheckTypeScript
      ├── bulkUpdater: BulkUpdater
      ├── bulkCreator: BulkCreator
      ├── apiHandler: APIHandler
      ├── credentialHelper: CredentialHelper
      ├── bulkJobValidator: BulkJobValidator
      ├── bulkJobCleanup: BulkJobCleanup
      ├── instanceRunner: InstanceRunner
      └── midRunnerResultProcessor: MidRunnerResultProcessor
```

**Separately injected** (not in main container):
- `EmAlertBusinessRule`, `AsyncBulkAPIHandler`, `RequestMidRun`, `EndpointDiscoveryHandler`

## Business Rules (15 Active)

### On `sn_sow_synthetics_check_single_api`

| Name | When | Actions | Order | Logic |
|------|------|---------|-------|-------|
| SingleApiCRUD | after | insert, update | 100 | Propagates config to policies/sysauto_scripts via `BusinessRules.onSyntheticTableMod()` |
| SingleApiBeforeDelete | before | delete | 100 | Fires `sow.synthetics.policy.delete` events for ACC policy cleanup |
| SingleApiCRUD (delete) | after | delete | 100 | Fires `sow.synthetics.check.delete` event for async check cleanup |
| Delete Recommendation State | before | delete | 50 | Deletes all related `recommendation_state` records |

### On `sn_sow_synthetics_check`

| Name | When | Actions | Order | Logic |
|------|------|---------|-------|-------|
| CheckCRUD | after | insert, update | 100 | Propagates parent table changes to child artifacts |

### On `sn_sow_synthetics_check_single_api_header`

| Name | When | Actions | Order | Logic |
|------|------|---------|-------|-------|
| SingleApiHeaderCRUD | after | insert, update, delete | 100 | Re-propagates parent config on header changes |

### On `sn_sow_synthetics_location`

| Name | When | Actions | Order | Logic |
|------|------|---------|-------|-------|
| HostedLocationBR | before | insert, update, delete | 100 | Prevents hosted location modification |
| LocationDelBR | before | delete | 200 | Removes location from checks, deletes ACC cluster |
| LocationAfterUpsertBR | after | insert, update | 300 | Creates/updates mid_location records |

### On `em_alert`

| Name | When | Actions | Order | Filter |
|------|------|---------|-------|--------|
| Alert mapping (upsert) | after | insert, update | 100 | `source=Synthetic Monitoring^additional_infoVALCHANGES^ORstateVALCHANGES` |
| Alert mapping (delete) | after | delete | 100 | `source=Synthetic Monitoring` |

### On `ecc_queue`

| Name | When | Actions | Order | Filter |
|------|------|---------|-------|--------|
| Mid Runner Result Processor | async | insert | 100 | `queue=input^name=SyntheticMonitoringCheckRunner` |

### On `sn_sow_synthetics_bulk_job`

| Name | When | Actions | Order | Logic |
|------|------|---------|-------|-------|
| Bulk Job Event Trigger | after | insert | 100 | Fires `sn_sow_synthetics.bulk_job_process` event |

### On `sn_sow_synthetics_check_single_api_policy`

| Name | When | Actions | Logic |
|------|------|---------|-------|
| SingleApiPolicyCRUD (upsert) | after | insert, update | No-op (returns early) |
| SingleApiPolicyCRUD (delete) | after | delete | No-op (returns early) |

## Script Includes (5)

| Name | API Name | Purpose |
|------|----------|---------|
| SyntheticMonitorResourceGenerator | sn_sow_synthetics.SyntheticMonitorResourceGenerator | Resource generation |
| Add monitor count | sn_sow_synthetics.Add monitor count | Monitor count utility |
| SyntheticsConstants | sn_sow_synthetics.SyntheticsConstants | Shared constants |
| SyntheticsListTransform | sn_sow_synthetics.SyntheticsListTransform | List display transform |
| SyntheticsResultListTransform | sn_sow_synthetics.SyntheticsResultListTransform | Result list transform |

## Core Server Classes

### CommonUtils (`common.ts`)
- `fetchOneSingleApiCheck(sysID)` - Reads Check + SingleApi + Headers + Locations
- `upsertSingleApiCheck(check)` - Writes Check, SingleApi, Headers; syncs CMDB relationships
- `upsertSyntheticsLocation(location)` - Creates ACC clusters or MID locations
- `upsertSyntheticsRoles(roles)` - Manages user/group role assignments

### BusinessRules (`business_rules.ts`)
- `onSyntheticTableMod(current, previous)` - Routes to propagateUpsert or propagateDelete
- `propagateUpsert(current)` - Creates/updates ACC policies OR sysauto_scripts per location
- `propagateDelete(deleted)` - Fires async cleanup events

### CheckTypeScript (`check_type_script.ts`)
- `handleUpdateBatch(checkResults[])` - Validates HTTP code, latency, body conditions; writes results + events

### InstanceRunner (`instance_runner.ts`)
- `runCheckOnInstance(singleCheckId, locationId)` - HTTP request via RESTMessageV2

### RequestMidRun (`request_mid_run.ts`)
- `runCheckOnMid(singleCheckId, locationId)` - Enqueues check on ECC queue for MID execution

### StatusAggregator (`status_aggregator.ts`)
- `run(singleApiSysID, datetime)` - Aggregates worst status across all execution locations

### CredentialHelper (`credential_helper.ts`)
- Supports Basic Auth, API Key, OAuth2 with token refresh

## Zod Schema Validation

All API inputs validated via Zod schemas in `definitions.ts`:

- **SingleAPICheck**: 20+ fields with refinement (at least one assertion required)
- **BulkUpdate**: check_sys_ids + at least one update field
- **BulkCreateRequest**: incident_id, idempotency_key, correlation_id, endpoints[]
- **MidRunnerResult/Params**: Validated on ECC queue response parsing
- **SyntheticsLocation**: type, name, description, mid_list/acc_agents
- **SyntheticsRoles**: users/groups with roleId mappings

## Error Handling Patterns

1. **API Layer**: Zod `.safeParse()` -> 400 with structured errors
2. **Business Rules**: try/catch -> `gs.addErrorMessage()` + re-throw
3. **Event Processing**: Individual failures caught, processing continues
4. **Bulk Operations**: Partial success pattern (failures don't abort batch)
5. **em_event writes**: Inner try/catch prevents Event Mgmt errors from blocking status updates
6. **Governance validators**: Fail-open pattern (validation errors allow request through)

## Key Design Pattern: `setWorkflow(false)`

Used extensively to prevent infinite business rule loops:
- During `upsertSingleApiCheck()` on the Check record (prevents BR before SingleApi is ready)
- During `BulkUpdater.update()` Phase 1 (performance optimization)
- During async deletion handlers (prevents re-triggering BRs)
- When updating execution location status fields
