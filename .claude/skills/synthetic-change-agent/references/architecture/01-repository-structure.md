# 01 - Repository Structure

## Folder Hierarchy

```
app-sow-synthetics/
├── src/
│   ├── fluent/                    # ServiceNow metadata (Fluent SDK - TypeScript)
│   │   ├── tables/                # 16 table definitions (*.now.ts)
│   │   ├── privileges/            # Cross-scope privileges (3 files)
│   │   ├── glide_scripts/         # Script actions & MID probe scripts
│   │   ├── sysevents/             # System event definitions
│   │   ├── migration/             # Version migration scripts
│   │   ├── generated/             # Auto-generated Fluent output
│   │   ├── apis.now.ts            # 7 REST API definitions
│   │   ├── roles.now.ts           # 5 role definitions
│   │   ├── menu.now.ts            # Navigation menu
│   │   ├── acc_plugin.now.ts      # ACC check type/def/asset
│   │   ├── db_view.now.ts         # Database view (check-to-service)
│   │   ├── em_alert_br.now.ts     # Alert business rule
│   │   ├── mid_check_runner.now.ts # MID probe + result BR
│   │   ├── hosted_location.now.ts # Hosted location seed data
│   │   ├── check_deletion_event.now.ts # Deletion events
│   │   └── synthetics_constants.now.ts # Script include constants
│   ├── server/                    # TypeScript business logic
│   │   ├── internal/              # 17 core implementation files
│   │   │   ├── api_handler.ts     # REST API handlers
│   │   │   ├── business_rules.ts  # Business rule cascade engine
│   │   │   ├── check_type_script.ts # Result processing
│   │   │   ├── instance_runner.ts # Hosted execution
│   │   │   ├── request_mid_run.ts # MID server enqueue
│   │   │   ├── mid_runner_result_processor.ts # MID/ACC result processing
│   │   │   ├── common.ts          # Shared CRUD operations
│   │   │   ├── definitions.ts     # Zod schemas
│   │   │   ├── constants.ts       # Table/column constants
│   │   │   ├── credential_helper.ts # Auth handling
│   │   │   ├── status_aggregator.ts # Multi-location status
│   │   │   ├── em_alert_business_rule.ts # Alert mapping
│   │   │   ├── bulk_creator.ts    # V2 recommendation bulk create
│   │   │   ├── bulk_updater.ts    # V1 bulk update
│   │   │   ├── async_bulk_api_handler.ts # V1 async bulk create
│   │   │   ├── bulk_job_validator.ts # Governance validation
│   │   │   ├── bulk_job_cleanup.ts # Stale job cleanup
│   │   │   ├── endpoint_discovery_handler.ts # Recommendation discovery
│   │   │   ├── glide_record_decorator.ts # GlideRecord null handling
│   │   │   └── platform_interfaces.ts # Platform type definitions
│   │   ├── entrypoints.ts         # All ServiceNow entry points
│   │   ├── dependency_graph.ts    # DI container (typed-inject)
│   │   └── migration/            # Version migration implementations
│   ├── client_script/             # Extracted UIB scripts (167 .cjs files)
│   └── go/                        # Build-time Go utilities
│       ├── attachment_gen/        # ACC binary -> XML converter
│       ├── create_signed_archives/ # Binary + signature bundler
│       └── fluent_enforcement/    # CI/CD quality gate
├── metadata/
│   ├── update/                    # ServiceNow XML metadata (~500+ files)
│   │   ├── sys_ux_*.xml           # UI Builder components
│   │   ├── sys_security_acl_*.xml # ACL definitions
│   │   ├── sys_scope_privilege_*.xml # Legacy cross-scope privileges
│   │   └── ...
│   ├── if/                        # Interface files for other scopes
│   │   ├── com.snc.itsm_ra/      # ITSM Recommended Actions
│   │   └── com.snc.uib.sow_incident/ # SOW Incident workspace
│   ├── plugin.xml                 # Plugin manifest
│   └── translations/              # i18n translations
├── dist/app/                      # Distribution build output
├── test/
│   ├── unit/                      # Unit tests (Jest + Mocha)
│   └── e2e/                       # E2E tests (Playwright)
├── dev/
│   ├── scripts/                   # Dev automation scripts
│   ├── docker-mysql/              # Local MySQL container
│   └── docker-mid-acc/            # MID+ACC test container
├── archive/                       # Signed ACC plugin binaries (6 platforms)
├── @types/servicenow/             # TypeScript type definitions
├── docs/                          # Documentation
├── pom.xml                        # Maven config (ACC plugin download)
├── package.json                   # Node.js config
└── pnpm-lock.yaml                 # pnpm lockfile
```

## Module Boundaries

| Module | Location | Purpose | Technology |
|--------|----------|---------|------------|
| Fluent Metadata | `src/fluent/` | Type-safe ServiceNow config declarations | TypeScript (Fluent SDK) |
| Server Logic | `src/server/` | Business logic, APIs, execution | TypeScript (compiled to JS) |
| Client Scripts | `src/client_script/` | UI event handlers (extracted for testing) | CommonJS |
| Build Tools | `src/go/` | ACC packaging, enforcement | Go 1.23 |
| XML Metadata | `metadata/update/` | UIB components, ACLs, legacy config | XML |
| ACC Binaries | `archive/` | Signed platform binaries | Go (compiled) |
| Tests | `test/` | Unit (Jest/Mocha) + E2E (Playwright) | TypeScript/JavaScript |

## Application Scope

- **Scope ID**: `sn_sow_synthetics`
- **Plugin ID**: `com.snc.uib.sow_synthetics`
- **App sys_id**: `16ade75aa323021035ce4514d31e61aa`

## Build Pipeline

```
pnpm run build-and-deploy
  1. TypeScript compilation (src/server/ -> JavaScript)
  2. Fluent SDK build (src/fluent/ -> metadata/update/ XML)
  3. Go utilities (fluent_enforcement, attachment_gen)
  4. Deploy to GLL instance

Maven (ACC plugin only):
  mvn generate-resources -> Downloads 6 platform binaries from Nexus
  pnpm run sign-plugin -> create_signed_archives (pairs binaries + signatures)
  pnpm run build-plugin -> attachment_gen (converts to XML attachments)
```

## Key Configuration Files

| File | Purpose |
|------|---------|
| `pom.xml` | Maven config for ACC plugin artifact download (v1.1.5) |
| `package.json` | Node.js dependencies, scripts, pnpm config |
| `tsconfig.json` | TypeScript compilation settings |
| `.husky/` | Git hooks (pre-commit, commit-msg) |
| `metadata/plugin.xml` | ServiceNow plugin manifest |
