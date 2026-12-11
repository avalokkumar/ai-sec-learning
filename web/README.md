# AI-Native Security Platform Engineer Learning Platform

This directory contains the Next.js web application for the AI-Native Security Platform Engineer learning platform. The app turns the Markdown lessons in [`learning/`](../learning/) into a searchable, milestone-driven learning experience.

The platform covers 10 domains, 45 topics, and a 26-week guided path split across 6 milestones. It is a static, browser-based application: there is no application backend or account system, and learner progress is saved in browser local storage.

## Table of contents

- [What you can learn](#what-you-can-learn)
- [Features](#features)
- [Navigate the app](#navigate-the-app)
- [Run locally](#run-locally)
- [Available commands](#available-commands)
- [Static build and deployment](#static-build-and-deployment)
- [How the app uses content](#how-the-app-uses-content)
- [Authoring and updating lessons](#authoring-and-updating-lessons)
- [Project structure](#project-structure)
- [Progress and browser storage](#progress-and-browser-storage)
- [Troubleshooting](#troubleshooting)

## What you can learn

The curriculum is organized around an AI-native security platform engineering role:

- Engineering foundations: HTTP, networking, distributed systems, Linux, JSON, YAML, and REST
- API engineering: OpenAPI, contracts, gRPC, GraphQL, standardization, and versioning
- Security: OAuth 2.0, OIDC, JWT, mTLS, RBAC, ABAC, zero trust, and threat modeling
- Platform engineering: Kubernetes, gateways, service mesh, platform design, and reliability
- SIEM: incident lifecycle, log analytics, detection, correlation, and integrations
- Observability: telemetry signals and OpenTelemetry
- Data: pipelines, Kafka, streaming, and normalization
- MCP: fundamentals, primitives, transports, implementations, and security
- AI agents: agent behavior, RAG, and agentic systems
- Architecture: system design, documentation, patterns, and scalability

## Features

### Implemented features

| Feature | Route | What it provides |
| --- | --- | --- |
| Dashboard | `/` | Start-here lesson, next topic, milestone overview, and quick links |
| Learning Path | `/path` | 6-milestone, 26-week guided curriculum |
| Milestone view | `/path/[milestone]` | Milestone details, weeks, and topics |
| Week view | `/path/[milestone]/[week]` | Weekly topic and target-level information |
| Library | `/library` | Domain cards and a cross-domain Mermaid dependency map |
| Domain library | `/library/[domain]` | Domain notes table and domain relationship map |
| Lesson Reader | `/learn/[domain]/[topic]` | Rendered lessons, sticky table of contents, wiki-links, diagrams, code, quizzes, and flashcards |
| Practice | `/practice` | 10-question untimed sets filtered by domain, topic, and difficulty |
| Revision | `/revision` | Leitner-style flashcard queue based on due cards and topic completion |
| Domain exams | `/exam` | Timed Easy, Medium, and Hard exams drawn from domain question banks |
| Certificates | `/certificate?id=[certificate-id]` | Printable certificates for passing domain exams |
| Progress | `/progress` | Topic completion, quiz history, certificates, and progress by domain |
| Search page | `/search` | Search topics, sections, domains, and milestones |
| Command palette | `Ctrl+K` or `Cmd+K` | Fast navigation and fuzzy content search |
| Lesson tools | Lesson page | Topic completion, reading font choice, focus mode, previous/next navigation |
| Theme | Top-right theme control | Light, dark, and system themes |

### Planned or placeholder surfaces

- `/projects` — project workspace is not yet implemented
- `/settings` — settings and progress import/export/reset controls are not yet implemented
- The app may include additional placeholder navigation surfaces while the remaining roadmap phases are completed

## Navigate the app

### 1. Open the dashboard

Go to `http://localhost:3000/`.

Use the dashboard to:

1. Start from **HTTP & REST** with the main start-here button.
2. Open **Up next** to continue with the first topic in the content sequence.
3. Review the 6 milestones.
4. Jump directly to Learning Path, Library, Projects, or Practice.

### 2. Follow the Learning Path

Open **Learning Path** in the left sidebar.

1. Choose a milestone from M1 through M6.
2. Open a week inside the milestone.
3. Select the listed topic to open the lesson reader.
4. Use **Previous** and **Next** at the bottom of a lesson to move through the roadmap sequence.

Milestone and week pages also provide links back to the matching curriculum details.

### 3. Browse the Library

Open **Library** in the left sidebar.

1. Choose one of the 10 domain cards.
2. Review the topic table and cross-links for that domain.
3. Open an individual topic.
4. Use **How the domains connect** on the main Library page to view the cross-domain Mermaid map.

The Learning Path and Library are two entry points to the same lesson content. Use the Path for sequence and the Library for reference browsing.

### 4. Read a lesson

Open a lesson from the dashboard, path, library, search, or a wiki-link.

Available lesson controls include:

- A sticky on-page table of contents on desktop
- A collapsible **On this page** list on smaller screens
- A domain-note sidebar on desktop
- Scroll-spy highlighting in the table of contents
- Prerequisite and follow-on topic chips
- A reading-font selector
- Focus mode, which hides surrounding navigation for distraction-free reading
- Mermaid diagrams and animated step sequences
- Syntax-highlighted code blocks with copy controls
- Inline quiz blocks and flashcard decks
- A **Mark complete** toggle
- Previous/next roadmap navigation

Wiki-links use `[[topic-slug]]` syntax. Links to published topics open the lesson; links to unwritten topics are marked as **planned**.

### 5. Practice

Open **Practice**.

1. Choose a domain or leave it as **All domains**.
2. Choose a topic or leave it as **All topics**.
3. Choose Easy, Medium, Hard, or Any difficulty.
4. Answer the 10-question set.
5. Read the explanation after each answer.
6. Select **New set** to generate another shuffled set.

Practice sets are untimed and use questions collected from the lesson content.

### 6. Review flashcards

Open **Revision**.

1. Complete a topic or review cards inside a lesson to add cards to the tracked queue.
2. Review due cards.
3. Select whether each card was recalled correctly.
4. Cards answered correctly move forward through the Leitner boxes.
5. Missed cards return to Box 1 and become due again on the daily schedule.

The queue can be filtered by domain when cards from more than one domain are tracked.

### 7. Take a domain exam

Open **Exams**.

1. Choose a domain.
2. Review the topics covered and the domain readiness checklist.
3. Enter the name that should appear on the certificate.
4. Choose Easy, Medium, or Hard.
5. Start the timed exam.
6. Navigate between questions, submit, or allow the timer to submit the exam automatically.

The pass threshold is 80%. Passing an exam creates a certificate entry linked from the Progress page.

### 8. Check progress

Open **Progress**.

The page shows:

- Completed topic count
- Quiz attempt count
- Earned certificates
- Leitner box card counts
- Completion totals for each domain
- Quiz and exam history
- Links back to the relevant topic or certificate

Progress is stored only in the current browser.

### 9. Search

Press `Ctrl+K` on Windows/Linux or `Cmd+K` on macOS to open the command palette.

Search results are grouped into topics, sections, domains, and milestones. The palette also offers quick links to Dashboard, Learning Path, Library, and the first lesson.

You can also open `/search` for a full-width search page.

### 10. Use on mobile

On narrow screens:

1. Open the menu from the top-left button.
2. Navigate through the primary sections.
3. Use the **On this page** disclosure in lessons.
4. Use the search field in the top bar.

The mobile menu closes after a navigation selection.

## Run locally

### Prerequisites

- Node.js 20 or newer
- pnpm 9.15.0
- Corepack is recommended for selecting the pinned pnpm version

Check the installed tools:

```powershell
node --version
corepack --version
```

### Install and start

From the repository root:

```powershell
corepack pnpm install
corepack pnpm dev
```

From the `web/` directory:

```powershell
cd web
corepack pnpm install
corepack pnpm dev
```

Open `http://localhost:3000/`.

The development and build scripts compile the Markdown content before starting Next.js. There are no environment variables or external services required.

## Available commands

Run repository-level commands from the repository root:

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Compile content and start the Next.js development server |
| `pnpm build` | Compile content and create the static export in `web/out/` |
| `pnpm content` | Rebuild only the content index |
| `pnpm typecheck` | Run TypeScript checking |
| `pnpm lint` | Run the Next.js/ESLint checks |

Run package-specific commands from `web/`:

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm content` | Build content JSON from `learning/` |
| `pnpm check:content` | Compile content in check mode |
| `pnpm check:quiz` | Check quiz drawing and Leitner scheduling behavior |
| `pnpm typecheck` | Run `tsc --noEmit` |
| `pnpm lint` | Run Next.js lint |
| `pnpm build` | Create the production static export |
| `pnpm preview` | Serve the generated `out/` directory |
| `pnpm start` | Serve the generated `out/` directory |

## Static build and deployment

The application uses Next.js static export in production:

```powershell
pnpm build
```

The generated site is written to `web/out/`. Deploy that directory to any static host.

Set Vercel's **Root Directory** to `web`. The [`vercel.json`](../vercel.json) commands run from that directory:

- Install: `corepack pnpm install --frozen-lockfile`
- Build: `corepack pnpm build`
- Output: `out`

The build script reads lesson content from the repository's sibling `learning/` and `planning/` directories. No environment variables are required.

## How the app uses content

The build pipeline reads:

- [`learning/`](../learning/) — topic notes, domain indexes, roadmap, dependencies, and progress metadata
- [`planning/`](../planning/) — curriculum specifications and supporting planning content

The pipeline in [`scripts/build-content-index.ts`](scripts/build-content-index.ts):

1. Reads Markdown notes.
2. Parses blockquote front matter.
3. Extracts section headings and wiki-links.
4. Parses quizzes, flashcards, and animations.
5. Renders Markdown and syntax-highlighted code.
6. Validates metadata and learning blocks with Zod.
7. Writes `content-index/` JSON.
8. Builds the lazy-loaded search index used by search and the command palette.

`learning/` is the source of truth. The pipeline renders content but does not rewrite lesson files. Malformed front matter or learning blocks should fail content compilation.

Generated `content-index/` and `public/` search assets are build artifacts rather than lesson source files.

## Authoring and updating lessons

Create or update topic notes in `learning/<domain>/<topic>.md`. Add a domain folder entry to the matching `learning/<domain>/index.md` when needed.

Every topic should include:

- A level-1 title
- Blockquote front matter for domain, target level, source specs, prerequisites, and follow-on topics
- A horizontal-rule separator after front matter
- Numbered `## N. Section` headings
- Wiki-links using `[[topic-slug]]`
- Optional callouts, quizzes, flashcards, Mermaid diagrams, and step animations

Use [`learning/TOPIC-TEMPLATE.md`](../learning/TOPIC-TEMPLATE.md) as the lesson authoring contract.

Learning blocks use fenced YAML:

````markdown
```quiz
- q: What does RAG retrieve before generation?
  options: [Relevant context, User credentials, Deployment secrets, Source code credentials]
  answer: 0
  difficulty: easy
  explain: RAG retrieves relevant context to ground the model response.
```

```flashcards
- front: What are the two main RAG phases?
  back: Offline ingest and online query.
```

```animation
title: Request lifecycle
nodes:
  - { id: client, label: Client, x: 10, y: 50 }
  - { id: server, label: Server, x: 70, y: 50 }
steps:
  - { from: client, to: server, label: "1 Send request", narration: "The client sends the request." }
```
````

After editing content, run:

```powershell
pnpm content
pnpm check:quiz
pnpm typecheck
pnpm lint
```

## Project structure

```text
web/
├── README.md                 # This guide
├── next.config.mjs           # Next.js static-export configuration
├── package.json              # Web app scripts and dependencies
├── scripts/
│   └── build-content-index.ts
├── src/
│   ├── app/                  # App Router pages and routes
│   ├── components/
│   │   ├── content/          # Lesson reader, TOC, Mermaid, focus, and fonts
│   │   ├── learn/            # Quizzes, flashcards, progress, and exams
│   │   ├── library/          # Domain and topic browsing
│   │   ├── nav/              # Sidebar, shell, and previous/next navigation
│   │   ├── path/             # Milestone and week views
│   │   ├── search/           # Command palette and search UI
│   │   └── ui/               # Reusable UI primitives
│   ├── content/              # Typed server-side content loaders
│   ├── lib/                  # Search, quiz, Leitner, and rendering helpers
│   ├── store/                # Zustand progress and UI state
│   └── types/                # Zod schemas and shared content types
├── content-index/            # Generated content JSON
└── public/                   # Static assets and generated search index
```

The most important application source areas are:

- [`src/app/`](src/app/) for routes
- [`src/components/learn/`](src/components/learn/) for learning interactions
- [`src/content/index.ts`](src/content/index.ts) for content access
- [`src/store/progress.ts`](src/store/progress.ts) for browser progress
- [`src/store/prefs.ts`](src/store/prefs.ts) for reading preferences
- [`scripts/build-content-index.ts`](scripts/build-content-index.ts) for the Markdown pipeline

## Progress and browser storage

The app uses Zustand with local-storage persistence.

| Storage key | Data |
| --- | --- |
| `learn-progress` | Completed topics, quiz attempts, certificates, and Leitner card state |
| `learn-prefs` | Reading font preference |

Progress is not synchronized across browsers or devices. Clearing site data removes progress and preferences. The app has no authentication or server-side user profile.

The UI state, including the sidebar and search dialog, is handled separately and may also use browser storage.

## Troubleshooting

### Content changes do not appear

Run `pnpm content`, then restart or refresh the development server.

### A topic or domain returns 404

Confirm that:

- The file is in `learning/<domain>/<topic>.md`
- The filename and wiki-link use the same kebab-case slug
- The domain is included in the content pipeline
- The content index was rebuilt

### A quiz or flashcard block fails to build

Run `pnpm content` and read the first validation error. Common issues include malformed YAML, options containing unquoted commas, missing explanations, or a quiz shape that does not match the authoring template.

### Mermaid does not render

Check the diagram source for Mermaid syntax errors. The build validates Markdown learning blocks but does not validate Mermaid syntax at build time.

Avoid unescaped semicolons in Mermaid `Note` labels or labels that end with statement separators.

### Search has no results

Search index loading is lazy. Open the palette once or visit `/search`, wait for the index to load, and verify that `pnpm content` completed successfully.

### The static export does not work on a dev server

Use `pnpm dev` for development. Use `pnpm build` and serve `web/out/` for static-export validation.
