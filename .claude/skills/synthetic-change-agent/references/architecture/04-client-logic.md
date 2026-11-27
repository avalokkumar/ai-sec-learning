# 04 - Client-Side Logic

## Overview

- **Total Client Scripts**: 159+
- **Extracted for Testing**: 167 `.cjs` files in `src/client_script/`
- **UI Framework**: ServiceNow UI Builder (UIB)
- **State Management**: `api.setState()` (no external state library)
- **HTTP Calls**: `helpers.snHttp()` (ServiceNow HTTP helper)
- **No UI Policies, UI Scripts, or UI Actions** - all logic via UIB client scripts

## Script Categories

### Core Business Logic (38 scripts)

| Script | Purpose | API Calls |
|--------|---------|-----------|
| `onNewMonitorSave` | Main save handler for monitor form | POST `/api/sn_sow_synthetics/v1/synthetics_check_single_api` |
| `onMultiMonitorSave` | Bulk edit save handler | POST `/api/sn_sow_synthetics/v1/synthetics_check_bulk` |
| `On save (roles)` | Role assignment save | POST `/api/sn_sow_synthetics/v1/synthetics_user_groups_roles_api` |
| `Submit location form` | Create new location | POST `/api/sn_sow_synthetics/v1/location` |
| `Add HTTP endpoint` | Create new endpoint CI | POST `/api/now/table/cmdb_ci_endpoint_http` |
| `populateSingleRecordForm` | Populates edit form from record data | - |
| `Process synthetics checks` | Extracts check data for multi-edit | - |
| `Populate location items` | Formats locations into sections (Hosted/MID/ACC) | - |
| `Populate credentials items` | Formats credentials; disables OAuth for ACC | - |
| `Initialize (assertions)` | Sets up assertion component state | - |
| `Add condition` | Adds assertion row | - |
| `Emit value changed` | Dispatches VALUE_CHANGED from assertions | - |

### Record Page & Navigation (16 scripts)

| Script | Purpose |
|--------|---------|
| `Tab Switch Handler` | Handles tab navigation, computes indexes |
| `Related List handler` | Builds related record tab structure |
| `setConfigurationSummary` | Builds config summary (method, endpoint, locations, assertions) |
| `setStackedLabelData` | Builds header labels (status, last run, enabled) |
| `setTimeWindow` | Maps dropdown selections to ISO durations |
| `Format result into summary` | Color-coded result summary |
| `Page load` | Redirects check table to single_api page |

### Notification Scripts (8 scripts)

Handle success/error toasts and banners via `NOW_UXF_PAGE#ADD_NOTIFICATIONS`.

### Property Binding Scripts (~65 scripts)

Declarative property transforms (`evaluateProperty`) for:
- **Visibility**: `isHidden` bindings (~15 scripts)
- **Disabled/Readonly**: Button and input state (~8 scripts)
- **Icons**: Chevron icons for collapsible sections (~10 scripts)
- **Tooltips**: Expand/Collapse tooltip text (~9 scripts)
- **Chart Configuration**: Availability/success rate metrics (~12 scripts)
- **Navigation**: Breadcrumb items, link hrefs (~5 scripts)
- **Dropdown Items**: Assertion criteria, operators, intervals (~5 scripts)

## Event Flow Map (23 Custom Events)

### Save Flow
```
User clicks Save
  -> ON_SAVE_CLICK
  -> onNewMonitorSave (handler)
     -> validate()
     -> [errors] ON_VALIDATION_ERRORS -> error banner
     -> [valid] POST API
        -> [success] ON_SUCCESSFUL_SAVE -> success toast -> navigate
        -> [error] ON_SAVE_ERROR -> error banner
```

### Delete Flow
```
User selects monitors -> DELETE_SYNTHETICS_CHECKS
  -> Delete monitor Start Notification (info toast)
  -> Data broker: delete_synthetics_checks
  -> Delete monitor Success Notification (success toast + list refresh)
```

### Assertions Flow
```
User modifies assertion
  -> select_1-items (available criteria)
  -> select_2-items (operators for criteria)
  -> Emit value changed -> VALUE_CHANGED -> parent updates
```

### Location Management Flow (ACE)
```
User fills location form
  -> handleEvents (save)
  -> aceUtils.refreshContentBlock("create_location")
  -> [duplicate] warning notification
  -> [success] success notification + reset
```

## Client-Side Validation

### Monitor Form Validation
1. **Name**: Required, non-empty
2. **Location**: Min 1 required; OAuth cannot use ACC
3. **HTTP Endpoint (cmdb_ci)**: Required
4. **Application Service**: Required when endpoint selected
5. **Support Group**: Required when endpoint selected
6. **Assertions**: Min 1 required; status code equals must be 100-599
7. **Interval**: Required, non-negative

### Error Display
- Per-field: `api.setState(field + 'Alerts', [{status: 'critical', content, icon}])`
- Page-level: `api.emit('NOW_UXF_PAGE#ADD_NOTIFICATIONS', {items})`

## State Management

All state via `api.setState(key, value)` scoped to macroponent level.

### Key State Domains

**Form State**: name, description, httpMethod, interval, body, queryString, configurationItemSysId, applicationServiceSysId, credentialSysId, locationSelected, shouldCreateAlert, alertSeverity, alertTags, assertions, saving

**Dropdown Items**: locationItems, credentialItems, httpEndpointCIItems, applicationServiceItems, supportGroupItems

**Validation Alerts**: nameAlerts, ciItemAlerts, httpCodeAlerts, intervalAlerts, locationAlerts, assertionsAlerts

**Feature Flags**: isOAuthSelected, isACCSelected, hideCreateEndpoint

### Data Resource Refresh Chaining
```
Process synthetics checks
  -> api.data.synthetic_locations.refresh()
  -> api.data.synthetic_locations_selected.refresh()
Process selected monitor locations
  -> api.data.credentials.refresh()
```

## Unit Tests (3 test files)

| Test File | Cases | Coverage |
|-----------|-------|----------|
| `onNewMonitorSave.test.cjs` | 10 | Form validation logic |
| `setConfigurationSummary.test.cjs` | 11 | Config summary generation |
| `assertionsComponent.test.cjs` | 1 | Initial assertion state |
