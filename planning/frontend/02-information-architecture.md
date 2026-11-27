# 02 — Information Architecture

> The sitemap, route structure, content taxonomy, and navigation model. Maps the existing content
> hierarchy (milestones → weeks → domains → topics; projects; exercises; assessments; revisions)
> onto a navigable app.

## Content taxonomy (the mental model)

```mermaid
flowchart TD
    ROOT[Platform] --> DASH[Dashboard]
    ROOT --> PATH[Learning Path<br/>6 milestones · 26 weeks]
    ROOT --> LIB[Library<br/>10 domains · 44 topics]
    ROOT --> PROJ[Projects<br/>6 milestone builds]
    ROOT --> PRAC[Practice<br/>exercises · quizzes · assessments]
    ROOT --> REV[Revision<br/>module + monthly]
    ROOT --> SEARCH[Search]

    PATH --> MS[Milestone Mn]
    MS --> WK[Week Wn]
    WK --> TOP[Topic note]
    LIB --> DOM[Domain]
    DOM --> TOP
    PROJ --> PP[Project workspace]
    PRAC --> EX[Exercise set] & QZ[Quiz] & AS[Assessment]
    REV --> RV[Revision sheet]
```

Two lenses over the **same** 44 topics: **Learning Path** (the roadmap sequence, milestone→week) and
**Library** (the domain reference). `roadmap.md` supplies the sequence; domain `index.md` files
supply the reference structure.

## Route map

| Route | Page | Source |
| ----- | ---- | ------ |
| `/` | Dashboard (progress, resume, up-next, streaks) | progress store + content index |
| `/path` | Learning path overview — 6 milestone timeline | `roadmap.md` |
| `/path/[milestone]` | Milestone page — weeks, topics, project, assessment | roadmap + features |
| `/path/[milestone]/[week]` | Week page — topic list + goals | roadmap week map |
| `/library` | Domain grid + cross-domain map | `learning/index.md` |
| `/library/[domain]` | Domain landing — notes table + intra-domain mermaid map | `learning/<domain>/index.md` |
| `/learn/[domain]/[topic]` | **Lesson reader** (20-section note) | `learning/<domain>/<topic>.md` |
| `/projects` | Projects overview (6 milestone builds) | `projects/` |
| `/projects/[id]` | Project workspace (README, architecture, requirements, tasks, exercises, tests) | `projects/m*/` |
| `/practice` | Practice hub (exercises · quizzes · assessments by module) | exercises/quizzes/assessments |
| `/practice/exercises/[module]` | Exercise drills | `exercises/m*.md` |
| `/practice/quizzes/[id]` | Interactive quiz | `quizzes/*.md` |
| `/practice/assessments/[module]` | Module assessment | `assessments/m*.md` |
| `/revision` | Revision hub + schedule (W8/W16/W25–26) | `revisions/*.md` |
| `/revision/[id]` | Revision sheet | `revisions/*.md` |
| `/progress` | Full progress matrix (per-topic, per-milestone) | progress store |
| `/search` | Search results (also a global command palette) | search index |

> Route params (`[milestone]`, `[domain]`, `[topic]`, `[id]`) are derived from file paths/slugs at
> build time. No hand-maintained route list.

## Global navigation

- **Primary sidebar (desktop) / drawer (mobile):** Dashboard · Learning Path · Library · Projects ·
  Practice · Revision · Progress. Collapsible; remembers state.
- **Contextual left panel on lesson pages:** the current domain's note list + a "path context" strip
  (which milestone/week this topic belongs to) so the two lenses stay connected.
- **Right panel on lesson pages:** in-page table of contents (the 20 sections), auto-highlighting on
  scroll.
- **Top bar:** breadcrumb, global search (`Cmd/Ctrl-K` command palette), progress ring, theme
  toggle.
- **Prev/Next footer:** follows the roadmap sequence (from `roadmap.md`) with prereq hints from
  `dependencies.md`.

## Navigation principles

- **Never a dead end.** Every page has an obvious next action (next topic, start project, take
  assessment, revise).
- **Two paths, one truth.** Path and Library both link to the same lesson routes; breadcrumbs adapt
  to entry context.
- **Depth is reachable in ≤2 clicks** from the dashboard to any topic, project, or assessment.
- **Deep-linkable.** Every section, diagram, and code block has a stable anchor for sharing/return.

## Cross-linking

- `[[wiki-link]]` tokens in notes resolve to `/learn/[domain]/[topic]` via the content index (see
  `03-content-integration.md`). Broken/intent links render as a distinct "planned" style, not a 404.
- Domain and milestone mermaid maps are clickable — nodes deep-link to topics.
