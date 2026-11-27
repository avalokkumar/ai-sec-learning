# 08 — Responsive Design, Accessibility & Performance

> Cross-cutting quality requirements. These are non-negotiable: the platform must be genuinely usable
> on a phone, by keyboard, by screen reader, and must be fast.

## Responsive strategy

**Mobile-first.** Layouts are designed for the smallest screen, then progressively enhanced.

| Breakpoint | Layout behavior |
| ---------- | --------------- |
| `< 640px` (phone) | Single column. Sidebar → drawer. TOC → collapsible top accordion. Tables scroll horizontally. Diagrams pinch-zoom. Bottom-reachable primary actions. |
| `640–1024px` (tablet) | Two-column where useful (content + one panel). Collapsible sidebar. |
| `≥ 1024px` (desktop) | Full three-region lesson view: left nav · content · right TOC. |
| `≥ 1440px` (wide) | Capped reading measure; extra space becomes margins, not longer lines. |

**Rules:**

- No horizontal page scroll at any width (except intentionally scrollable tables/diagrams/code).
- Touch targets ≥ 44px; hover-only affordances have tap/focus equivalents.
- Lesson reading width capped (~70ch) regardless of viewport for legibility.
- Diagrams and wide code degrade gracefully (scroll/zoom), never overflow the layout.

## Accessibility (WCAG 2.1 AA target)

- **Semantics:** landmark regions (`nav`, `main`, `aside`), correct heading order (the 20 sections
  map to a clean `h1→h2→h3` outline), lists and tables marked up properly.
- **Keyboard:** every interactive element reachable and operable by keyboard; visible focus rings;
  logical tab order; `Cmd/Ctrl-K` palette; skip-to-content link.
- **Screen readers:** Radix primitives provide ARIA out of the box; diagrams get accessible
  descriptions/alt text; code blocks announce language; icon-only buttons have labels.
- **Color & contrast:** AA contrast in both themes; never color-only signaling (status uses
  icon+text+color). Verified in light and dark.
- **Motion:** honor `prefers-reduced-motion`; no essential info conveyed only through animation.
- **Forms (quizzes/assessments):** labeled inputs, error messaging tied to fields, feedback
  announced to assistive tech.
- **Zoom/reflow:** usable at 200% zoom and 320px reflow width without loss of content or function.

## Performance budgets

- **Static-first:** lessons/projects pre-rendered (SSG); code highlighted at build (no client
  highlighter shipped).
- **Code-split:** heavy, opt-in libs (Mermaid, Monaco/Sandpack, Recharts) load only on routes that
  use them — never in the base bundle.
- **Search index:** loaded lazily on first palette open, then cached.
- **Diagram caching:** rendered mermaid cached by fence hash to avoid re-render cost.
- **Targets:** fast first contentful paint on a lesson page; interactive quickly; smooth scroll with
  scroll-spy; minimal layout shift (sized skeletons for diagrams/images).
- **Images/assets:** optimized, lazy-loaded below the fold.

## Verification (design intent)

- Automated a11y checks (axe) in component tests; Playwright E2E across mobile + desktop viewports;
  Lighthouse budgets tracked in CI (see `10-delivery-roadmap.md`).
- Manual keyboard-only and screen-reader passes on the core loop (dashboard → lesson → quiz →
  progress) before each phase is called done.
