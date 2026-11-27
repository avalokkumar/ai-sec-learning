# Synthetic Monitoring Application - Architecture Report

> **Application**: Synthetic Monitoring (`sn_sow_synthetics`)
> **Version**: 1.5.1
> **Platform**: ServiceNow (Store Application)
> **Generated**: 2026-03-06

## Table of Contents

| # | Document | Description |
|---|----------|-------------|
| 01 | [Repository Structure](01-repository-structure.md) | Folder hierarchy, module boundaries, build system |
| 02 | [Data Architecture](02-data-architecture.md) | 16 tables, fields, relationships, CMDB integration |
| 03 | [Server-Side Logic](03-server-logic.md) | Business rules, script includes, DI, Zod schemas |
| 04 | [Client-Side Logic](04-client-logic.md) | 159 UIB client scripts, event flows, state management |
| 05 | [Security Architecture](05-security.md) | Roles, ACLs, cross-scope privileges, credential security |
| 06 | [Automation Architecture](06-automation.md) | Events, scheduled jobs, async processing, bulk operations |
| 07 | [UI Architecture](07-ui-architecture.md) | 18 macroponents, 15 screens, navigation, data brokers |
| 08 | [API Architecture](08-api-architecture.md) | 7 REST APIs, 9 endpoints, payload schemas, integrations |
| 09 | [Code Flows](09-code-flows.md) | 9 end-to-end execution flows with step-by-step traces |
| 10 | [User Flows](10-user-flows.md) | User journey maps, cross-scope dependencies |
| 11 | [Live Instance Data](11-live-instance-data.md) | Snapshot from local GLL instance |
| 12 | [Architecture Summary](12-architecture-summary.md) | High-level summary, strengths, risks, recommendations |

## Application Overview

**app-sow-synthetics** is a production-grade ServiceNow scoped application providing synthetic HTTP monitoring capabilities. It monitors API endpoints proactively through scheduled checks from multiple locations (hosted instance, MID servers, ACC clusters), with automated alerting via Event Management integration.

### Key Numbers

| Metric | Count |
|--------|-------|
| Custom Tables | 16 |
| REST API Endpoints | 9 |
| Business Rules | 15 |
| System Events | 6 |
| Script Actions | 6 |
| Custom Roles | 5 |
| Cross-Scope Privileges | 123 |
| UI Macroponents | 18 |
| UI Screens | 15 |
| Client Scripts | 159+ |
| Data Brokers | 6 |
| Script Includes | 5 |
| Server TypeScript Classes | 17 |
| Go Build Utilities | 3 |

### Tech Stack

- **Server**: TypeScript with Fluent SDK, Zod validation, typed-inject DI
- **Client**: UI Builder (UIB) with CJS client scripts
- **Build**: Go (3 utilities), Maven (ACC plugin), pnpm
- **Execution**: Hosted (RESTMessageV2), MID Server (ECC queue), ACC (Go binary)
- **Alerting**: Event Management (em_event -> em_alert)
