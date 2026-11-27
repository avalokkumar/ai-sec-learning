# Change Patterns by Type

Detailed implementation patterns for each type of repository change. Read the relevant section based on the change request.

> **Note:** All architecture doc references (e.g., `05-security.md`, `09-code-flows.md`) refer to files in `references/architecture/` within this skill.

## Table of Contents

- [Adding a New Table](#adding-a-new-table)
- [Modifying an Existing Table](#modifying-an-existing-table)
- [Adding/Modifying an API Endpoint](#addingmodifying-an-api-endpoint)
- [Business Rule Changes](#business-rule-changes)
- [Client Script Changes](#client-script-changes)
- [Security Changes (ACLs/Roles)](#security-changes-aclsroles)
- [Automation Changes (Events/Jobs)](#automation-changes-eventsjobs)
- [UI Builder Changes](#ui-builder-changes)
- [Cross-Scope Privilege Changes](#cross-scope-privilege-changes)
- [Credential/Integration Changes](#credentialintegration-changes)
- [Bulk Operation Changes](#bulk-operation-changes)

---

## Adding a New Table

**Files to modify:**
1. `src/fluent/tables/new_table.now.ts` — Define table, columns, ACLs
2. `src/fluent/tables/index.ts` — Export the new table
3. `src/server/internal/constants.ts` — Add to `DBTables` constant
4. `src/server/internal/platform_interfaces.ts` — Add GlideRecord types if needed

**Pattern:**
```typescript
// src/fluent/tables/new_table.now.ts
import { Table, Column, ACL } from '@servicenow/sdk/core'
import { syntheticsViewerRole, syntheticsEditorRole, syntheticsAdminRole } from '../roles.now.js'

const newTable = Table({
    $id: 'sn_sow_synthetics_new_table',
    label: 'New Table',
    columns: {
        field_name: Column({ type: 'string', label: 'Field Name', maxLength: 100 }),
    },
})

// ACLs follow the standard pattern from 05-security.md:
// read=Viewer, write/create/delete=Editor, report_view=Admin
ACL({ $id: 'new_table_read', table: newTable, operation: 'read', role: syntheticsViewerRole })
ACL({ $id: 'new_table_write', table: newTable, operation: 'write', role: syntheticsEditorRole })
ACL({ $id: 'new_table_create', table: newTable, operation: 'create', role: syntheticsEditorRole })
ACL({ $id: 'new_table_delete', table: newTable, operation: 'delete', role: syntheticsEditorRole })
```

**Validation checklist:**
- [ ] Table name follows `sn_sow_synthetics_*` convention
- [ ] ACLs match the role matrix in `05-security.md`
- [ ] `sys_domain` and `sys_domain_path` included if domain separation needed
- [ ] Exported from `tables/index.ts`
- [ ] Added to `DBTables` in `constants.ts`

---

## Modifying an Existing Table

**Files to check:**
1. `src/fluent/tables/<table>.now.ts` — Column definitions
2. `src/server/internal/constants.ts` — Column name constants
3. `src/server/internal/common.ts` — If table is read/written by CommonUtils
4. `src/server/internal/business_rules.ts` — If table triggers business rules
5. `src/server/internal/definitions.ts` — If table maps to a Zod schema

**Impact analysis:**
- Check `02-data-architecture.md` for relationships to other tables
- Check `09-code-flows.md` for flows that read/write this table
- Check `06-automation.md` for events triggered by this table

**Safety rules:**
- Never remove a column referenced by existing business rules
- Never change column types without updating all consumers
- Always update Zod schemas if the column is part of an API payload

---

## Adding/Modifying an API Endpoint

**Files to modify:**
1. `src/fluent/apis.now.ts` — REST API definition (method, path, ACL, handler)
2. `src/server/internal/api_handler.ts` — Handler implementation
3. `src/server/entrypoints.ts` — Entry point function
4. `src/server/dependency_graph.ts` — DI container registration
5. `src/server/internal/definitions.ts` — Zod schema for request/response

**Pattern:**
```typescript
// src/server/entrypoints.ts
export function newEndpointEntryPoint(request: RESTAPIRequest, response: RESTAPIResponse) {
    const handler = createGlideRuntimeInjector().injectClass(APIHandler)
    handler.newEndpoint(request, response)
}

// src/server/internal/api_handler.ts — in APIHandler class
newEndpoint(request: GlideRESTAPIRequest, response: GlideRESTAPIResponse) {
    const parseResults = NewSchema.safeParse(request.body.data)
    if (!parseResults.success) {
        response.setStatus(400)
        response.setBody({ message: 'Invalid request', errors: parseResults.error.errors })
        return
    }
    // ... implementation
}
```

**Validation checklist:**
- [ ] Zod schema validates all required fields
- [ ] ACL set correctly (Editor for writes, Viewer for reads)
- [ ] Entry point registered in `entrypoints.ts`
- [ ] API defined in `apis.now.ts` with correct method/path
- [ ] Error responses follow existing pattern (400/404/409)

---

## Business Rule Changes

**Files to modify:**
1. `src/server/internal/business_rules.ts` — Core business rule logic
2. `src/server/entrypoints.ts` — Entry point if new business rule
3. `src/fluent/tables/<table>.now.ts` — Business rule definition (trigger, order)

**Critical flows from `09-code-flows.md`:**
- `onSyntheticTableMod()` — Master dispatcher for all check-related changes
- `propagateUpsert()` — Creates/updates execution artifacts (policies, sysauto_scripts)
- `propagateDelete()` — Cleanup chain (before + after delete)

**Safety rules:**
- Never modify `propagateUpsert()` without testing all 3 execution modes
- Never change business rule order without checking cascade dependencies
- Always use `setWorkflow(false)` when updating execution location records
- Check `06-automation.md` for event chains that depend on the business rule

**Pattern for adding a new trigger to `onSyntheticTableMod()`:**
```typescript
// In propagateUpsert(), add case for new table:
case DBTables.NewTable.Name: {
    const singleApi = this.glideRecordFactory(DBTables.SingleApi)
    // ... resolve to singleApiCheckSysId
    singleApiCheckSysId = singleApi.getUniqueValue()
    break
}
```

---

## Client Script Changes

**Files:**
- `src/client_script/*.cjs` — Extracted UIB scripts (for testing)
- `metadata/update/sys_ux_client_script_*.xml` — Source of truth XML

**Workflow:**
1. Edit in UI Builder (preferred) OR edit `.cjs` files
2. If editing `.cjs`: Run `pnpm run push-scripts [filename]` to push to instance
3. Run `pnpm run copy-xml` to sync XML back
4. Run `pnpm run extract-scripts` to refresh extracted scripts

**Key patterns from `04-client-logic.md`:**
- State: `api.setState(key, value)` — scoped to macroponent
- Events: `api.emit('EVENT_NAME', payload)` — custom events
- HTTP: `helpers.snHttp()` — ServiceNow HTTP helper
- Notifications: `api.emit('NOW_UXF_PAGE#ADD_NOTIFICATIONS', {items})`

**Safety rules:**
- Never rename state keys without updating all bindings
- Never change event names without updating all listeners
- Verify assertions component events if changing validation logic

---

## Security Changes (ACLs/Roles)

**Files:**
1. `src/fluent/roles.now.ts` — Role definitions and hierarchy
2. `src/fluent/tables/<table>.now.ts` — Per-table ACLs
3. `src/fluent/apis.now.ts` — Per-API ACLs
4. `src/fluent/privileges/*.now.ts` — Cross-scope privileges

**Role hierarchy from `05-security.md`:**
```
syntheticsAdminRole
  ├── syntheticsEditorRole
  │     ├── syntheticsViewerRole
  │     │     ├── sow_user, cmdb_read, credentialReaderRole
  │     ├── credential_admin, sn_cmdb_editor
  ├── agent_client_collector_admin
  └── sow_admin_sow_admin_center_user
```

**Safety rules:**
- Never reduce ACL requirements without explicit approval
- Never remove a role from the hierarchy without checking all ACLs that reference it
- Verify API ACLs match the matrix in `05-security.md`
- Document any new cross-scope privileges in `05-security.md`

**Known issues to check:**
- HIGH: `mid_location_member` ACLs target wrong table — fix if touching this area
- MEDIUM: Location/Role APIs use `readAcl` instead of `editAcl` — fix if touching these APIs

---

## Automation Changes (Events/Jobs)

**Files:**
1. `src/fluent/tables/<table>.now.ts` — Event/script action definitions
2. `src/server/entrypoints.ts` — Event handler entry points
3. `src/server/internal/constants.ts` — Event name constants

**Event chains from `06-automation.md`:**
- `sow.synthetics.check.delete` → Check deletion cleanup (async)
- `sow.synthetics.policy.delete` → ACC policy deletion (async)
- `sow.synthetics.bulk.cleanup` → Bulk delete cleanup (async)
- `sn_sow_synthetics.bulk_job_process` → Async bulk processing (self-chaining)

**Safety rules:**
- Never break event chain ordering (before/after delete sequence)
- Self-chaining events must have max iteration guard (1000)
- Bulk job events must respect governance limits

---

## UI Builder Changes

**Files:**
- `metadata/update/sys_ux_macroponent_*.xml` — Macroponent definitions
- `metadata/update/sys_ux_screen_*.xml` — Screen definitions
- `metadata/update/sys_ux_client_script_*.xml` — Client scripts
- `metadata/update/sys_ux_data_broker_*.xml` — Data brokers
- `metadata/update/sys_ux_event_*.xml` — Event definitions

**Workflow:**
1. Make changes in UI Builder at `localhost:8080/now/uib`
2. Run `pnpm run copy-xml` to sync to source control
3. Run `pnpm run extract-scripts` to update test-ready scripts

**Component hierarchy from `07-ui-architecture.md`:**
```
SOW Synthetics Home
  ├── Overview (dashboard)
  ├── Synthetics Management (monitor list)
  ├── Monitor Form v2 (create/edit)
  │     └── Assertions Component
  ├── Manage Locations
  ├── Assign Roles
  ├── Alerts
  └── Synthetic Record (detail page)
```

---

## Cross-Scope Privilege Changes

**Files:**
- `src/fluent/privileges/global.now.ts` — Global scope privileges (~78)
- `src/fluent/privileges/agent_client_collector.now.ts` — ACC scope (~20)
- `src/fluent/privileges/old_app.now.ts` — Legacy migration (~9)

**Safety rules:**
- Never remove a privilege without verifying no code uses the target API/table
- All privileges must have `status: 'allowed'`
- Document the reason for any new privilege
- Check `10-user-flows.md` cross-scope dependency matrix

---

## Credential/Integration Changes

**Files:**
1. `src/server/internal/credential_helper.ts` — Credential resolution
2. `src/server/internal/instance_runner.ts` — Hosted execution (credentials applied)
3. `src/server/internal/request_mid_run.ts` — MID execution (credential ID in ECC)
4. `src/server/internal/business_rules.ts` — ACC execution (secure params)

**Per-mode handling from `08-api-architecture.md`:**
| Mode | Basic Auth | API Key | OAuth2 |
|------|-----------|---------|--------|
| Hosted | `req.setBasicAuth()` | Bearer header | Token via GlideOAuthClient |
| MID | Credential sys_id in ECC | Same | Encrypted token |
| ACC | Secure params | Secure param | NOT SUPPORTED |

**Safety rules:**
- Never expose credentials in logs
- OAuth2 + ACC = unsupported combination — validate this constraint
- MID credentials must use `AutomationAPI.encrypt()` for OAuth tokens

---

## Bulk Operation Changes

**Files:**
1. `src/server/internal/bulk_updater.ts` — Bulk update logic
2. `src/server/internal/bulk_creator.ts` — V2 bulk create
3. `src/server/internal/async_bulk_api_handler.ts` — V1 async bulk
4. `src/server/internal/bulk_job_cleanup.ts` — Stale job cleanup

**Governance limits from `06-automation.md`:**
| Limit | Value |
|-------|-------|
| Concurrent jobs/user | 5 |
| Pending jobs/user | 10 |
| Rate limit (per minute) | 10 |
| Payload size | 10 MB |
| Monitors per request | 5,000 |
| Batch size | 500 |
| Job timeout | 15-30 min |

**Safety rules:**
- Bulk update uses `setWorkflow(false)` then manual propagation — keep this pattern
- Self-chaining events must have max iteration guard
- Always validate governance limits before processing
