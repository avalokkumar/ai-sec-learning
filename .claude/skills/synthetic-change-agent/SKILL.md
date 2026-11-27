---
name: synthetic-change-agent
description: Architecture-aware change agent for the app-sow-synthetics ServiceNow Synthetic Monitoring repository. Use when implementing ANY repository change — new features, refactoring, table changes, API changes, business rule updates, UI builder updates, ACL/role modifications, workflow changes, integration changes, client script updates, script include changes, or cross-scope privilege updates. This skill bundles the full reverse-engineered architecture documentation, performs impact analysis, and ensures safe modification across all layers. Trigger on any code change request to this repository.
---

# Synthetic Change Agent

Architecture-aware change agent for the app-sow-synthetics ServiceNow Synthetic Monitoring application. Load bundled architecture docs, analyze impact, implement safely, validate, and report.

## Architecture Documentation

All architecture docs are bundled with this skill in `references/architecture/`. Load them based on the change type:

| Doc | When to Load |
|-----|-------------|
| [00-index.md](references/architecture/00-index.md) | Always — overview and key metrics |
| [01-repository-structure.md](references/architecture/01-repository-structure.md) | Any file creation/move, build changes |
| [02-data-architecture.md](references/architecture/02-data-architecture.md) | Table, field, or relationship changes |
| [03-server-logic.md](references/architecture/03-server-logic.md) | Business rules, script includes, DI, Zod schemas |
| [04-client-logic.md](references/architecture/04-client-logic.md) | UIB client scripts, event flows, state management |
| [05-security.md](references/architecture/05-security.md) | Roles, ACLs, cross-scope privileges, credentials |
| [06-automation.md](references/architecture/06-automation.md) | Events, scheduled jobs, bulk operations |
| [07-ui-architecture.md](references/architecture/07-ui-architecture.md) | Macroponents, screens, data brokers, navigation |
| [08-api-architecture.md](references/architecture/08-api-architecture.md) | REST APIs, payload schemas, integrations |
| [09-code-flows.md](references/architecture/09-code-flows.md) | End-to-end execution flow changes |
| [10-user-flows.md](references/architecture/10-user-flows.md) | User journey changes, cross-scope deps |
| [11-live-instance-data.md](references/architecture/11-live-instance-data.md) | Instance state reference |
| [12-architecture-summary.md](references/architecture/12-architecture-summary.md) | Risk assessment, known issues, recommendations |

For detailed implementation patterns per change type, see [references/change-patterns.md](references/change-patterns.md).

## Workflow

### Step 1 — Load Architecture Context

1. Always read [references/architecture/00-index.md](references/architecture/00-index.md) for overview
2. Based on the change request, read the relevant subset of docs (use table above)
3. For cross-cutting changes, read all affected docs using parallel subagents

### Step 2 — Change Intent Analysis

Dispatch an **Architecture Context Agent** (subagent, Explore type) to:

1. Classify the change type (table/API/business rule/UI/security/automation/integration)
2. Identify affected architecture layers
3. List impacted files, tables, flows, ACLs, APIs, UI components
4. Read impacted source files to understand current implementation

Output: structured list of affected components.

### Step 3 — Impact Analysis

Dispatch a **Dependency Analysis Agent** (subagent, Explore type) to:

1. Trace dependencies using [09-code-flows.md](references/architecture/09-code-flows.md) and [10-user-flows.md](references/architecture/10-user-flows.md)
2. Check cross-scope privilege implications from [05-security.md](references/architecture/05-security.md)
3. Identify potential regressions in connected flows
4. Flag security implications

Produce a change impact summary:

```
IMPACT ANALYSIS
- Affected files: [list]
- Affected tables: [list]
- Affected flows: [list]
- Affected APIs: [list]
- Security implications: [list]
- Regression risks: [list]
```

Present this to the user before proceeding.

### Step 4 — Implement Changes

Follow these safety rules strictly:

- **Never change files unrelated to the request**
- **Never break table relationships** — check [02-data-architecture.md](references/architecture/02-data-architecture.md)
- **Never bypass ACL logic** — check [05-security.md](references/architecture/05-security.md)
- **Never remove cross-scope privileges without analysis** — check [05-security.md](references/architecture/05-security.md)
- **Never break API schemas** — check [08-api-architecture.md](references/architecture/08-api-architecture.md)
- **Never modify business rules without verifying triggers** — check [03-server-logic.md](references/architecture/03-server-logic.md)
- **Never modify security roles without validation** — check [05-security.md](references/architecture/05-security.md)

Implementation patterns by change type — see [references/change-patterns.md](references/change-patterns.md).

Use the existing codebase patterns:

- **DI pattern**: All server classes use `typed-inject` with static `inject` arrays
- **Zod validation**: All API payloads validated with Zod schemas in `definitions.ts`
- **Business rule cascade**: Changes to check records trigger `propagateUpsert()`
- **setWorkflow(false)**: Used to prevent infinite loops on status updates
- **Fluent SDK**: Table/ACL/API definitions in `src/fluent/`, never edit XML manually
- **Entry points**: All server entry points defined in `src/server/entrypoints.ts`

### Step 5 — Validate

After implementing, verify:

1. **TypeScript compiles**: Check for type errors in changed files
2. **Flows intact**: Trace affected flows from [09-code-flows.md](references/architecture/09-code-flows.md) through changed code
3. **Security preserved**: Verify ACLs and role checks still apply
4. **API contracts**: Verify Zod schemas still match expected payloads
5. **Table relationships**: Verify foreign keys and references remain valid
6. **Client scripts**: Verify event names and state keys are consistent

Run available tests if applicable:

```bash
pnpm run test:fluent   # Server-side tests
pnpm run test:unit     # Client-side tests
```

### Step 6 — Change Report

After completion, output:

```
CHANGE SUMMARY
==============

Files Modified:
- [file path]: [what changed]

Architecture Layers Affected:
- [layer]: [how affected]

Dependencies Evaluated:
- [dependency]: [status]

Security Validation:
- [check]: [pass/fail]

Flow Validation:
- [flow name]: [intact/modified]

API Validation:
- [endpoint]: [schema valid/changed]

Risk Assessment:
- [risk]: [severity] - [mitigation]

Recommended Tests:
- [test description]
```

## Subagent Strategy

For complex changes spanning multiple layers, dispatch parallel subagents:

| Subagent | Type | Purpose |
|----------|------|---------|
| Architecture Context | Explore | Load docs, classify change, identify scope |
| Dependency Analysis | Explore | Trace flows, find regressions |
| Server Logic | general-purpose | Implement server-side changes |
| Client Logic | general-purpose | Implement client-side changes |
| Security | Explore | Validate ACLs, roles, privileges |
| Validation | general-purpose | Run tests, verify compilation |

For simple single-layer changes, skip subagents and work directly.

## Red Flags — Stop and Confirm

- Change affects role hierarchy or ACL matrix ([05-security.md](references/architecture/05-security.md))
- Change removes or modifies cross-scope privileges
- Change alters API response schemas (breaking change)
- Change modifies business rule trigger conditions
- Change affects credential handling or OAuth flow
- Change touches ECC queue protocol or MID server communication
- Change impacts the `propagateUpsert()` cascade in `business_rules.ts`
- Change modifies table relationships or cascade delete behavior
