# 07 - UI Architecture

## Macroponent Inventory (18)

### Page-Level Macroponents

| Name | sys_id | Purpose |
|------|--------|---------|
| SOW Synthetics Home | e9366d71... | Home page shell |
| Synthetics Management - Default | 5ddf6b52... | Main monitor list with tabs and bulk delete |
| New Synthetic Monitor | 20ac16d5... | Monitor creation wizard (v1) |
| Synthetics Monitor Form - Default | 1d05bba6... | Primary monitor create/edit form (v2) |
| Synthetics Monitor Form - Multi Edit | bf4a438a... | Bulk editing form |
| Assertions Component | 5e2ea529... | Test condition builder (status, latency, body) |
| Assign roles default | 45c8ce99... | Role assignment for admins/editors/viewers |
| Manage locations default | 68171a1d... | Location management page |
| Synthetic Record (SRP Record Copy) | 08fcc03d... | Record detail page |
| Synthetics Alerts | 1ff8f19a... | Alert list and filtering |
| Synthetic Monitoring - How to Proceed (v1) | 11346542... | Guidance experience |
| Synthetic Monitoring - How to Proceed (v2) | c5572f3d... | Recommendation workflow |
| logs connector | 0d4e2df2... | Log viewer with event handling |

### Component-Level Macroponents

| Name | sys_id | Purpose |
|------|--------|---------|
| Create new location | ef21927c... | Modal form for new ACC locations |
| Locations landing | bd9586b8... | Location list with CRUD actions |
| default (overview) | 0f2d16b6... | Dashboard overview |
| Synthetics Configuration Item | 604ecf35... | CI-specific monitor view |
| default (filter) | 70af7184... | List filter with predicate builder |

## Screen Types (9 Custom)

| Screen Type | Purpose |
|-------------|---------|
| Synthetics Management | Main list/management view |
| Overview | Dashboard overview |
| Synthetics New Monitor | Monitor creation (v1) |
| Synthetics New Monitor V2 | Monitor creation/edit (v2) |
| Configuration Item | CI-specific view |
| Manage locations | Location management |
| Assign roles | Role assignment |
| Alerts | Alert management |

## Screens (15)

| Screen | Screen Type | Macroponent |
|--------|-------------|-------------|
| SOW Synthetics Home | Home (platform) | SOW Synthetics Home |
| Synthetics Overview | Overview | default |
| Synthetics Management - Default | Synthetics Management | Synthetics Management - Default |
| New Synthetic Monitor | Synthetics New Monitor | New Synthetic Monitor |
| Synthetics Monitor Form - Default | Synthetics New Monitor V2 | Monitor Form - Default |
| Synthetics Monitor Form - Multi Edit | Synthetics New Monitor V2 | Monitor Form - Multi Edit |
| Synthetic Record | Record (platform) | Synthetic Record (SRP Record Copy) |
| Synthetics Alerts | Alerts | Synthetics Alerts |
| Manage locations default | Manage locations | Manage locations default |
| Locations landing | Manage locations | Locations landing |
| Create new location | Manage locations | Create new location |
| Assign roles default | Assign roles | Assign roles default |
| Synthetics Configuration Item | Configuration Item | Synthetics Configuration Item |
| How to Proceed (guidance) | Base Guidance Experience | How to Proceed (v1) |
| How to Proceed (recommendation) | Recommendation card base | How to Proceed (v2) |

## Navigation Architecture

### Application Menu: "Synthetic Monitoring"

| Module | Target | Role |
|--------|--------|------|
| Single API | check_single_api list | Viewer |
| Single API Results | result list | Viewer |
| Logs | syslog_app_scope (filtered) | Admin |
| Synthetic Locations | location list | Admin |
| Execution Locations | execution_location list | Admin |
| Mid Locations | mid_location list | Admin |

### App Routes (8)

Overview, Synthetics Management, Synthetics New Monitor, Monitor Form, Configuration Item, Manage locations, Assign roles, Alerts

### Admin Center (ACE) Pages (2)

| Page | Path | App |
|------|------|-----|
| Manage locations | manage-synthetics-locations | SOW Admin Center |
| Assign roles | assign-synthetics-roles | SOW Admin Center |

## Data Brokers (6)

### REST Data Brokers (2)

| Name | API | Purpose |
|------|-----|---------|
| Get Synthetics Discovery Endpoints | POST `/v2/synthetics_bulk_endpoints` | Discover HTTP endpoints for recommendation |
| Create Bulk Monitors | POST `/v2/synthetics_bulk_create` | Bulk create monitors from recommendations |

### Transform Data Brokers (4)

| Name | Purpose |
|------|---------|
| Delete Synthetics Checks | Bulk delete monitors (fires BULK_CLEANUP event) |
| Check Synthetic Installation | Checks if app is installed (queries sys_store_app) |
| Check Synthetic Location | Checks if MID locations exist |
| Show recommendation tile for Incident | Determines if recommendation card should appear |

## Component Hierarchy

```
SOW Synthetics Home
  ├── Overview -> dashboard (availability, success rate charts)
  ├── Synthetics Management -> monitor list + bulk actions
  ├── Monitor Form (v2)
  │     ├── Monitor Form - Default (create/edit with validation)
  │     │     └── Assertions Component (embedded)
  │     └── Monitor Form - Multi Edit (bulk edit)
  ├── Manage Locations
  │     ├── Manage locations default
  │     │     ├── Locations landing (list + CRUD)
  │     │     └── Create new location (modal)
  ├── Assign Roles -> user/group role management
  ├── Alerts -> filtered alert list
  ├── Configuration Item -> CI-specific monitor view
  └── Synthetic Record -> record detail + tabs + results
```

## Workspace Integration

- **SOW Admin Center**: 2 ACE pages (locations, roles) with 80+ content blocks
- **Service Operations Workspace**: Record page extends platform Record screen type
- **Next Best Action**: Recommendation card in incident forms with full guided workflow
- **Event Management**: Alert screen provides filtered em_alert views

## Client Script Library

**SyntheticMonitoringUtil** (`9fe67ecb...`) - Shared utility library available to all client scripts.
