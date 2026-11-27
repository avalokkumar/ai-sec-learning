# Frontend Design Plan — AI-Native Security Platform Engineer Learning Platform

> A design plan (not an implementation) for a world-class, production-ready, responsive EdTech
> platform that turns the generated learning ecosystem into an interactive, milestone-driven
> learning experience.
>
> **Scope guardrail:** This directory contains *frontend design only*. It plans how to *present and
> orchestrate* content that already exists — it does **not** author learning content, quizzes,
> projects, or assessments (those live in `learning/` and
> `planning/ai-native-security-platform-engineer/`). No implementation code is written here.

---

## What this platform is (and is not)

**Is:** a full-featured learning application — dashboard, milestone/module navigation, lesson reader
with diagrams and code, hands-on projects, exercises, assessments, search, progress tracking, and a
revision system. Modern, interactive, responsive, accessible.

**Is not:** a docs website, a markdown viewer, a wiki, or a static site generator dressed up. The
markdown tree is the *content source*; the platform is a *learning product* built on top of it.

## Source of truth (what the frontend renders)

| Source | Location | What the UI surfaces |
| ------ | -------- | -------------------- |
| Topic notes (44, 20-section) | `learning/<domain>/*.md` | Lesson reader pages |
| Domain indexes (10) | `learning/<domain>/index.md` | Domain landing + intra-domain maps |
| Roadmap (26 weeks / 6 milestones) | `learning/roadmap.md` | Milestone timeline + week map |
| Dependencies graph | `learning/dependencies.md` | Prereq gating + "learn this next" |
| Progress tracker | `learning/progress-tracker.md` | Per-topic completion model |
| Projects (6 milestone builds) | `planning/.../projects/m*/` | Project workspace pages |
| Exercises (6 modules) | `planning/.../exercises/m*.md` | Exercise drills per module |
| Assessments (6 modules) | `planning/.../assessments/m*.md` | Module assessments |
| Quizzes (12) | `planning/.../quizzes/*.md` | Topic/module quizzes |
| Revisions (6 module + 3 monthly) | `planning/.../revisions/*.md` | Spaced-revision system |

## Design principles

- **Content-driven, not hardcoded.** The UI is generated from the markdown tree + a build-time
  content index. Adding a note or project should surface in the UI with no bespoke page code.
- **Progressive & milestone-gated.** Six milestones (M1–M6) → weeks → topics → projects. Prereqs
  from `dependencies.md` inform (not lock) sequencing.
- **Learning-first UX.** Every screen answers "what do I do next?" Reading, doing (projects/
  exercises), and proving (assessments) are first-class, not afterthoughts.
- **Incremental & modular.** Delivered in phases (see `08-delivery-roadmap.md`); each feature is a
  self-contained module with clear data contracts.
- **Responsive, accessible, fast.** Mobile-first layouts, WCAG 2.1 AA, keyboard-navigable, fast
  first paint. No layout that only works on a desktop.
- **KISS / DRY / YAGNI.** Reuse a small component library and one content pipeline. No feature that
  isn't grounded in a requirement below.

## Plan documents

| # | Document | Covers |
| - | -------- | ------ |
| 01 | [`01-tech-stack.md`](01-tech-stack.md) | Technology stack, rendering strategy, app architecture |
| 02 | [`02-information-architecture.md`](02-information-architecture.md) | Sitemap, routes, content model, navigation |
| 03 | [`03-content-integration.md`](03-content-integration.md) | How markdown → content index → UI; MDX, wiki-links, diagrams |
| 04 | [`04-learning-experience.md`](04-learning-experience.md) | Core learner UX flows and journeys |
| 05 | [`05-features.md`](05-features.md) | Dashboard, modules, lessons, projects, exercises, assessments, search, progress, revision |
| 06 | [`06-component-architecture.md`](06-component-architecture.md) | Component library, code + diagram experience, design system |
| 07 | [`07-state-and-data.md`](07-state-and-data.md) | Client state, progress persistence, data contracts |
| 08 | [`08-responsive-accessibility.md`](08-responsive-accessibility.md) | Responsive breakpoints, a11y, performance budgets |
| 09 | [`09-directory-structure.md`](09-directory-structure.md) | Proposed app directory layout |
| 10 | [`10-delivery-roadmap.md`](10-delivery-roadmap.md) | Incremental, phased build plan |

## Reading order

Read 01 → 02 → 03 first (the foundation: stack, IA, content pipeline). Then 04 → 05 → 06 (the
experience and features). Then 07 → 08 (cross-cutting concerns). Finish with 09 → 10 (structure and
sequencing).
