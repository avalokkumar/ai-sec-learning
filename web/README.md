# AI-Native Security Platform Engineer — Learning Platform (web)

The frontend learning product built on the markdown content tree in `../learning/` (+ `../planning/`).
It is **not** a docs site — it is a milestone-driven learning application: dashboard, guided path,
domain library, and a rich lesson reader with mermaid diagrams, syntax-highlighted code, wiki-links,
scroll-spy TOC, and a fuzzy command palette.

> **Status: Phases P0–P2 (the spine).** Content pipeline + app shell + lesson reader + path/library
> navigation + search are complete and runnable. Projects, exercises, quizzes, assessments, progress
> tracking, and revision (P3–P6) are the next phases — their nav entries exist as "next phase" stubs.

## Run

```bash
npm install
npm run dev        # dev server → http://localhost:3000  (regenerates content index first)
npm run build      # static export → out/   (regenerates content index first)
npm run preview    # serve the exported out/ with `serve`
npm run content    # (re)build the content index only
npm run typecheck  # tsc --noEmit
```

The build emits a **fully static site** (`output: "export"` → `out/`), deployable to any static host.
No backend in v1; learner progress will persist in the browser (P5).

## How it works

```
../learning/*.md ─┐
../planning/*    ─┤ scripts/build-content-index.ts (tsx, build-time)
                  │   • parse blockquote frontmatter + `## N.` sections + [[wiki-links]]
                  │   • Shiki highlight code, protect ```mermaid``` for client render
                  │   • Zod-validate → fails the build on malformed content
                  ▼
       content-index/ (git-ignored)
         ├ index.json          nav/metadata (topics, domains, milestones, weeks, deps, sequence)
         ├ topics/<slug>.json  rendered HTML + TOC per topic
         └ search.json ─────→ copied to public/search-index.json (lazy-loaded by the palette)
                  ▼
       src/content/*  typed server-side loaders  →  App Router pages (SSG)
```

**Fidelity:** the pipeline renders content verbatim — it never rewrites `learning/` or `planning/`.
Content is the source of truth; if content and index disagree, the build fails.

## Structure

```
scripts/build-content-index.ts   content pipeline (single source of parsing)
src/types/content.ts             Zod schemas + TS types (shared by pipeline & app)
src/content/index.ts             typed content-access layer (server-only)
src/components/
  ui/          shadcn-style primitives (button, badge, card, sheet, command, dialog, tooltip, scroll-area)
  nav/         AppShell (sidebar/drawer + top bar + theme), theme-toggle, next-prev-nav
  content/     NoteContent (mermaid+copy), MermaidView, TableOfContents, focus-toggle, reader-shell
  search/      SearchPalette (Cmd/Ctrl-K), GlobalSearch mount
  path/ library/   feature sub-components
src/store/ui.ts                  Zustand UI state (sidebar, search, focus mode)
src/lib/                         utils (cn, tokens), mermaid loader, search (FlexSearch)
src/app/                         routes: / · /path · /library · /learn · /search · stubs
```

## Design system

Tailwind + CSS-variable design tokens (`src/app/globals.css`): semantic colors
(`bg/surface/fg/muted/accent/border/success/warn/danger`), light + dark themes via `next-themes`.
Mermaid and Shiki themes switch with the app theme. Mobile-first, WCAG 2.1 AA
(landmarks, keyboard, focus rings, `prefers-reduced-motion`). Heavy libs (mermaid) are
dynamically imported and kept out of the base bundle; the search index loads lazily on first palette open.

See `../planning/frontend/` for the full design specification this implements.
