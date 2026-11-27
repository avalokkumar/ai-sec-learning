# 10 — Incremental Delivery Roadmap

> How to build the platform in phases, each shippable and reviewable. Ordered so the content pipeline
> and core reading loop land first (highest value, unblocks everything), then doing/proving, then
> polish. Each phase has an explicit definition of done + a runnable check.

## Sequencing principle

Build the **spine before the limbs**: content pipeline → app shell → lesson reader → path/library
navigation → practice/projects → progress/revision → polish. Every phase ends with the app usable at
that level and a review gate.

```mermaid
flowchart LR
    P0[P0 Foundation] --> P1[P1 Read]
    P1 --> P2[P2 Navigate]
    P2 --> P3[P3 Do]
    P3 --> P4[P4 Prove]
    P4 --> P5[P5 Track & Revise]
    P5 --> P6[P6 Polish & Harden]
```

## Phase 0 — Foundation (pipeline + shell)

- **Scope:** project scaffold (Next.js + Tailwind + shadcn/ui + TS); the content pipeline
  (`scripts/build-content-index`) parsing frontmatter, sections, code fences, mermaid, wiki-links;
  Zod schema + build-time validation; `AppShell` (sidebar/drawer, top bar, theme).
- **Done when:** `content-index.json` builds and validates from the real `learning/` + `planning/`
  trees; app shell renders with theme toggle.
- **Check:** schema validation test over the actual content tree passes (fails build on malformed
  note).

## Phase 1 — Read (lesson reader)

- **Scope:** F4 Lesson Reader — MDX rendering, `CodeBlock` (Shiki), `Diagram` (mermaid), `Callout`,
  `TopicLink`, TOC + scroll-spy, prev/next, focus mode.
- **Done when:** all 44 notes render correctly with working diagrams, code, and wiki-links; readable
  on mobile.
- **Check:** E2E renders a representative note per domain (10) with no console errors; a11y (axe)
  passes on the reader.

## Phase 2 — Navigate (path + library + search)

- **Scope:** F2 Learning Path (timeline, milestone, week), F3 Library (domain grid + maps), F11
  Search/command palette, breadcrumbs.
- **Done when:** any topic reachable in ≤2 clicks from dashboard; palette jumps to any topic/section;
  clickable diagram nodes navigate.
- **Check:** E2E navigation paths (dashboard→topic via path and via library) + palette search.

## Phase 3 — Do (projects + exercises)

- **Scope:** F5 Projects (workspace tabs, `FileTree`, interactive `TODO.md`, optional Sandpack), F6
  Exercises.
- **Done when:** all 6 projects browsable with source/tests highlighted; task checklists persist.
- **Check:** E2E opens each project, toggles a task, verifies persistence.

## Phase 4 — Prove (quizzes + assessments)

- **Scope:** F7 QuizRunner, F8 Assessments — answer capture (RHF + Zod), feedback/explanations,
  scoring, advisory milestone gating + badges.
- **Done when:** all 12 quizzes + 6 assessments run; scores recorded; milestone readiness reflected.
- **Check:** E2E completes a quiz and an assessment; verifies score + gating state.

## Phase 5 — Track & Revise (progress + revision + dashboard)

- **Scope:** F1 Dashboard (resume, up-next, rings, streaks, due), F10 Progress matrix, F9 Revision
  hub + schedule; derived-state selectors; import/export.
- **Done when:** dashboard personalizes to progress; matrix mirrors `progress-tracker.md` slugs;
  revision nudges appear on schedule.
- **Check:** E2E marks topics complete → dashboard/up-next/rings/streak update; export/import round-
  trips progress.

## Phase 6 — Polish & Harden

- **Scope:** responsive audit across breakpoints, full a11y pass (keyboard + screen reader),
  performance budgets (code-split heavy libs, lazy search index, diagram cache), empty/error/loading
  states, F12 Settings, motion preferences.
- **Done when:** Lighthouse budgets met; WCAG 2.1 AA on the core loop; no layout breaks phone→wide.
- **Check:** Playwright across mobile+desktop viewports; axe on core routes; Lighthouse in CI.

## Cross-phase quality gates

- Content pipeline validation runs on every build (content and UI never drift).
- Component tests (Vitest + RTL) accompany each feature block; E2E (Playwright) covers each phase's
  core journey.
- Each phase is independently reviewable and leaves the app in a working, deployable state
  (incremental delivery).

## Explicitly out of scope for v1 (future)

- Auth, multi-user, cross-device sync (isolated behind `ProgressStore`).
- Server-side code execution / graded auto-run of project tests.
- Hosted full-text search (isolated behind `SearchProvider`).
- Authoring UI for content (content stays file-based in `learning/` + `planning/`).
