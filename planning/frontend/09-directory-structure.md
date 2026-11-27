# 09 — Proposed Application Directory Structure

> A planned layout for the frontend app (Next.js App Router). Design intent only — no code here. The
> app would live in a new top-level folder (e.g. `app/` or `web/`) separate from `learning/` and
> `planning/`, consuming the markdown tree as content.

## Top-level

```text
web/                              # the frontend application (separate from content)
├── content-index/                # generated at build (git-ignored); typed content + search index
├── public/                       # static assets (favicons, og images, fonts)
├── scripts/
│   └── build-content-index.*     # pipeline: markdown → content-index.json + search index (see 03)
├── src/
│   ├── app/                      # routes (App Router)
│   ├── components/               # design system + composed components (see 06)
│   ├── features/                 # feature blocks (see 05)
│   ├── content/                  # content access layer (typed reads over content-index)
│   ├── lib/                      # utilities: mdx map, mermaid, shiki, search, wiki-links
│   ├── store/                    # Zustand stores + ProgressStore interface (see 07)
│   ├── styles/                   # Tailwind config, tokens, globals
│   └── types/                    # shared TS types + Zod schemas
├── tests/                        # unit/component (Vitest) + e2e (Playwright)
└── config files                  # next, tailwind, tsconfig, eslint, etc.
```

## Routes (`src/app/`)

```text
app/
├── layout.tsx                    # AppShell: sidebar/drawer, top bar, theme provider
├── page.tsx                      # F1 Dashboard
├── path/
│   ├── page.tsx                  # F2 milestone timeline
│   └── [milestone]/
│       ├── page.tsx              # milestone detail
│       └── [week]/page.tsx       # week detail
├── library/
│   ├── page.tsx                  # F3 domain grid + cross-domain map
│   └── [domain]/page.tsx         # domain landing
├── learn/
│   └── [domain]/[topic]/page.tsx # F4 lesson reader
├── projects/
│   ├── page.tsx                  # F5 projects overview
│   └── [id]/page.tsx             # project workspace
├── practice/
│   ├── page.tsx                  # practice hub
│   ├── exercises/[module]/page.tsx
│   ├── quizzes/[id]/page.tsx
│   └── assessments/[module]/page.tsx
├── revision/
│   ├── page.tsx                  # F9 hub + schedule
│   └── [id]/page.tsx
├── progress/page.tsx             # F10 progress matrix
├── search/page.tsx               # F11 results (palette is global)
└── settings/page.tsx             # F12
```

## Components (`src/components/`)

```text
components/
├── ui/                           # shadcn/ui primitives (button, dialog, tabs, command, …)
├── content/                      # CodeBlock, Diagram, Callout, TopicLink, TableOfContents, mdx-components
├── nav/                          # AppShell, Sidebar, TopBar, Breadcrumb, NextPrevNav, SearchPalette
├── progress/                     # ProgressRing, ProgressBar, CompletionChecklist, StreakBadge
└── common/                       # EmptyState, Skeleton, FileTree, Card variants
```

## Features (`src/features/`)

```text
features/
├── dashboard/
├── learning-path/
├── library/
├── lesson-reader/
├── projects/
├── practice/          # exercises, quizzes (QuizRunner), assessments
├── revision/
├── progress/
└── search/
```

## Content access layer (`src/content/`)

```text
content/
├── index.ts           # typed loaders over content-index.json
├── topics.ts          # getTopic, listByDomain, prereqs, feedsInto
├── path.ts            # milestones, weeks, sequence, prev/next
├── projects.ts        # project files, tasks, tests
├── practice.ts        # exercises, quizzes, assessments
├── revision.ts        # revision sheets + schedule
└── schema.ts          # Zod schemas (validated at build)
```

## Principles baked into the layout

- **Content lives outside the app.** `learning/` and `planning/` stay the source of truth; the app
  reads them at build via `scripts/build-content-index.*`. Content authors never touch app code.
- **Feature-first organization.** Each feature block is self-contained; shared UI lives in
  `components/`. Matches the feature specs in `05-features.md` one-to-one.
- **One content pipeline, one schema.** All parsing/validation centralized in `scripts/` + `types/`
  — no per-page markdown handling (DRY).
- **Interfaces at the seams.** `store/ProgressStore` and a `SearchProvider` isolate the two most
  likely future swaps (sync backend, hosted search).
