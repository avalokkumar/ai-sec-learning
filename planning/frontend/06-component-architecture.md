# 06 — Component Architecture, Design System, Diagram & Code Experience

> The reusable building blocks, the design language, and the two experiences that make or break this
> platform: diagrams and code.

## Design system

- **Tokens:** color (semantic: bg/surface/border/fg/accent/success/warn/danger), spacing scale,
  radii, shadows, typography scale — defined once in Tailwind config, consumed everywhere.
- **Typography:** a readable body face + a mono face for code. Long-form reading measure capped
  (~70ch) with adjustable width. Strong heading hierarchy for the 20-section structure.
- **Theming:** light/dark/system via CSS variables; respects `prefers-color-scheme`. Mermaid and
  Shiki themes switch in lockstep with app theme.
- **Motion:** subtle, purposeful (page/section transitions, progress fills); fully disabled under
  `prefers-reduced-motion`.
- **Density:** comfortable default; compact option for tables/matrix views.

## Component layers

```mermaid
flowchart TD
    PRIM[Primitives<br/>shadcn/ui + Radix: Button, Dialog, Tabs, Accordion, Tooltip, Command] --> COMP
    COMP[Composed components<br/>CodeBlock, Diagram, Callout, TopicLink, ProgressRing, TOC] --> FEAT
    FEAT[Feature blocks<br/>LessonReader, ProjectWorkspace, QuizRunner, ProgressMatrix] --> LAYOUT
    LAYOUT[Layouts<br/>AppShell, LessonLayout, PracticeLayout] --> PAGES[Routed pages]
```

### Primitives (from shadcn/ui)

Button, Input, Dialog/Sheet, Tabs, Accordion, Tooltip, Popover, Command (palette), Badge, Card,
Progress, Checkbox, Select, Toast. Accessible by default (Radix) — a hard requirement.

### Composed components (platform-specific)

| Component | Role |
| --------- | ---- |
| `AppShell` | Sidebar/drawer + top bar + content region; responsive. |
| `CodeBlock` | Shiki-highlighted, filename label, copy button, line highlighting, wrap toggle, language badge. |
| `Diagram` | Mermaid render with loading skeleton, zoom/pan, fullscreen, "copy source", error fallback showing raw fence. |
| `Callout` | note/tip/warn/danger variants; used for blockquotes. |
| `TopicLink` | Resolves `[[wiki-link]]`; resolved → link with hover preview; unresolved → "planned" chip. |
| `TableOfContents` | 20-section nav with scroll-spy. |
| `ProgressRing` / `ProgressBar` | Completion visuals (milestone, topic, overall). |
| `NextPrevNav` | Roadmap-ordered navigation with prereq hints. |
| `Breadcrumb` | Path/Library context-aware. |
| `FileTree` | Read-only project source/test browser. |
| `QuizRunner` | Question flow, answer capture, feedback, scoring. |
| `CompletionChecklist` | Interactive section-20 checklist bound to progress. |
| `EmptyState` / `Skeleton` | First-run and loading states everywhere. |

### Feature blocks & layouts

`LessonReader`, `ProjectWorkspace`, `MilestoneTimeline`, `DomainMap`, `ProgressMatrix`,
`RevisionScheduler`, `SearchPalette` — composed from the above and mounted in `LessonLayout` /
`PracticeLayout` / `AppShell`.

## Diagram experience (mermaid)

- **Rendering:** client-side (mermaid needs a DOM). Rendered on mount with a sized skeleton to avoid
  layout shift; result cached (keyed by fence hash) so re-visits and theme toggles are instant.
- **Interactivity:** zoom/pan for large architecture diagrams; fullscreen modal; "copy source" for
  learners who want the mermaid text.
- **Clickable nodes:** domain/milestone maps map node → topic route for navigation.
- **Theme-aware:** mermaid theme variables derive from design tokens; switches with light/dark.
- **Resilience:** a malformed diagram renders the raw code fence with an inline notice, never a blank
  or a crash.
- **Responsive:** diagrams scroll horizontally on small screens; pinch-zoom on touch.

## Code experience

- **Display (default):** Shiki highlighting at **build time** (accurate, zero client cost) for
  Java/Python/TS/YAML/JSON/shell — the languages used across notes and projects.
- **Affordances:** copy button, filename/label, language badge, optional line highlighting, wrap
  toggle, and soft line numbers for longer blocks.
- **Interactive (opt-in, project pages only):** Sandpack for editable/runnable web snippets, or
  Monaco for a richer read/edit view of project source. Deliberately **not** on every lesson — most
  code is illustrative, and always-on editors are heavy (YAGNI).
- **Project source/tests:** browsed via `FileTree` + `CodeBlock`; test files are visually flagged as
  the increment's runnable check.

## Reuse & consistency rules

- One `CodeBlock` and one `Diagram` component render **all** code/diagrams platform-wide — lessons,
  projects, revisions. No per-page variants (DRY).
- All interactive controls come from the shared primitives; no ad-hoc unstyled buttons/inputs.
- New content types render through the MDX component map (see `03-content-integration.md`), not new
  bespoke pages.
