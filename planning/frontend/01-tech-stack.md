# 01 — Technology Stack & Application Architecture

> Decisions and rationale for the stack. Grounded in the platform's needs: render 44 rich markdown
> lessons with mermaid + code, orchestrate projects/exercises/assessments, track progress, search,
> and stay responsive/accessible. No implementation here — choices + why.

## Stack summary

| Layer | Choice | Why (grounded in a requirement) |
| ----- | ------ | ------------------------------- |
| Framework | **Next.js (App Router, React, TypeScript)** | Static generation of lesson pages from markdown + islands of interactivity (quizzes, progress, search). File-based routing maps cleanly to the content tree. |
| Styling | **Tailwind CSS** | Utility-first, responsive-by-default, small footprint; consistent design tokens. |
| Component primitives | **shadcn/ui (Radix under the hood)** | Accessible, unstyled-by-default primitives (dialogs, tabs, accordions, tooltips, command palette) — a11y is required, not optional. Owned in-repo, no lock-in. |
| Icons | **Lucide** | Consistent, tree-shakeable icon set. |
| Content | **MDX + `next-mdx-remote` / build-time compile** | Lessons are markdown with the 20-section structure; MDX lets us map markdown nodes to rich React components (callouts, diagrams, code blocks, wiki-links). |
| Markdown processing | **remark / rehype** ecosystem | GFM tables, headings→anchors (TOC), custom `[[wiki-link]]` plugin, code fence handling. |
| Diagrams | **Mermaid** (client render + caching) | Every non-trivial topic has ≥1 mermaid diagram; template mandates it. |
| Code display | **Shiki** (build-time syntax highlight) | Accurate, theme-matched highlighting for Java/Python/TS/YAML/JSON/shell used in notes and projects. |
| Interactive code (opt-in) | **Sandpack** / **Monaco** (project pages only) | Only where hands-on editing adds value (project exercises); not on every lesson (YAGNI). |
| Data fetching / cache | **TanStack Query** | For any async (search index load, progress sync). Kept minimal. |
| Client state | **Zustand** | Small, local progress/UI state; no Redux ceremony. |
| Tables / large lists | **TanStack Table + Virtual** | Progress matrix, search results, exercise lists can be long — virtualize. |
| Forms / validation | **React Hook Form + Zod** | Assessment answer capture, settings; Zod also validates the content index schema. |
| Charts | **Recharts** | Progress dashboards (completion %, streaks, milestone burndown). |
| Search | **Client-side index (FlexSearch/Lunr) built at compile time** | Content is finite (~44 notes + projects); no server needed. Instant, offline-capable. |
| Testing | **Vitest + React Testing Library + Playwright** | Component + E2E verification (see `10-delivery-roadmap.md`). |

> **ponytail:** default to client-side search over a hosted search service. Ceiling: works because the
> corpus is small and mostly static. Upgrade path: swap the search provider behind a `SearchProvider`
> interface if content volume grows or full-text server search is needed.

## Rendering strategy

- **Lessons, domain/milestone pages, project docs → Static Generation (SSG).** Content is
  file-based and changes at build time. Pre-render for speed and SEO-like crawlability internally.
- **Interactive islands → client components.** Progress checkboxes, quizzes, search palette, diagram
  render, code sandboxes hydrate on the client only where needed.
- **No backend required for v1.** Progress persists in the browser (localStorage/IndexedDB). A sync
  backend is an explicit *future* option, isolated behind a `ProgressStore` interface (see
  `07-state-and-data.md`), so v1 ships without it.

## Application architecture (high level)

```mermaid
flowchart TD
    subgraph Build["Build time"]
        MD[markdown tree<br/>learning/ + planning/] --> IDX[content pipeline<br/>remark/rehype + frontmatter parse]
        IDX --> CI[(content index JSON<br/>topics, milestones, projects, deps)]
        IDX --> SI[(search index)]
        IDX --> HTML[pre-rendered pages + highlighted code]
    end
    subgraph Client["Runtime (browser)"]
        HTML --> APP[Next.js app shell]
        CI --> APP
        SI --> CMD[command palette / search]
        APP --> MERM[mermaid render + cache]
        APP --> STORE[progress store<br/>localStorage/IndexedDB]
        APP --> UI[shadcn/ui + Tailwind components]
    end
    STORE -.future.-> SYNC[optional sync backend]
```

## Why Next.js over alternatives

- **vs. a docs SSG (Docusaurus/Nextra):** those *are* the "markdown viewer / docs website" the
  requirements explicitly rule out. We need a learning product with app-like state (progress,
  assessments, gating), which a general React framework serves better.
- **vs. plain React SPA (Vite):** we'd lose free static pre-rendering of 44 content pages and clean
  file-routing. Next.js gives SSG + interactivity islands in one model.

## Non-goals for the stack

- No CMS, no database, no auth in v1 (single learner, local progress). All are isolated behind
  interfaces so they can be added later without rewrites.
- No server-side code execution for projects; interactive code runs in-browser (Sandpack) only where
  it adds learning value.
