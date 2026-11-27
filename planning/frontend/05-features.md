# 05 — Feature Specifications

> Per-feature specs for every surface. Each entry: purpose, key elements, data source, and behavior.
> These are design specs, not implementations.

## Feature map

```mermaid
flowchart TD
    D[Dashboard] --> P[Learning Path]
    D --> L[Lesson Reader]
    P --> L
    LIB[Library] --> L
    L --> PR[Projects]
    L --> EX[Exercises]
    P --> AS[Assessments]
    EX --> QZ[Quizzes]
    AS --> RV[Revision]
    D --> PROG[Progress]
    ALL[Search / Command Palette] -.spans.-> D & L & PR & EX & AS & RV
```

---

## F1 — Dashboard (`/`)

**Purpose:** the learner's home; answer "where am I, what's next, how am I doing" instantly.

**Elements:**

- **Resume card** — last topic + scroll position, one-tap continue.
- **Up Next** — next roadmap topic/week, with prereq readiness from `dependencies.md`.
- **Milestone progress** — 6 milestone rings/bars (topics done / total, project status, assessment
  status).
- **Streak & activity** — study streak, recent activity, Recharts weekly activity mini-chart.
- **Due for revision** — items surfaced by the revision schedule.
- **Quick actions** — jump to Path, Library, Projects, Practice, Search.

**Data:** progress store + content index. **Behavior:** fully personalized to local progress;
graceful empty state for first-time users.

---

## F2 — Learning Path (`/path`, `/path/[milestone]`, `/path/[milestone]/[week]`)

**Purpose:** the guided 26-week sequence across 6 milestones.

**Elements:**

- **Milestone timeline** — M1–M6 with weeks, levels, and completion state (from `roadmap.md`).
- **Milestone page** — its weeks, topic list, the milestone project, exercise set, assessment, and
  revision, with per-item status and a suggested order.
- **Week page** — topic(s), target level, goals, and links into lessons.

**Data:** `roadmap.md` (sequence + week→topic map), features metadata, progress store.
**Behavior:** advisory gating (flags unmet prereqs, never hard-locks); clear "start here" CTA.

---

## F3 — Library (`/library`, `/library/[domain]`)

**Purpose:** the reference lens over the same content — 10 domains, 44 topics.

**Elements:**

- **Domain grid** — 10 domains with blurb, topic count, level, and the cross-domain mermaid map from
  `learning/index.md` (clickable nodes).
- **Domain page** — notes table (topic, covers, level, source), the intra-domain mermaid flow, and
  the recommended reading order.

**Data:** `learning/index.md` + domain `index.md` files. **Behavior:** non-linear; every entry deep-
links to the lesson reader.

---

## F4 — Lesson Reader (`/learn/[domain]/[topic]`)

**Purpose:** the heart of the platform — render a 20-section topic note beautifully and
interactively.

**Elements:**

- **Header** — title, domain badge, target level, source specs (feature/week), estimated read time,
  completion toggle.
- **Path context strip** — which milestone/week this belongs to + prev/next along the roadmap.
- **Left panel** — current domain's note list (reference nav).
- **Right panel** — sticky TOC of the 20 sections, scroll-spy highlighting.
- **Body** — MDX-rendered: callouts, responsive tables, `<CodeBlock>` (Shiki, copy, filename),
  `<Diagram>` (mermaid, zoom/copy source), resolved `<TopicLink>` wiki-links.
- **Prerequisites / Feeds-into** — chips linking related topics (frontmatter).
- **Section 16 hook** — links to the matching module exercise set.
- **Section 20** — interactive completion checklist bound to the progress store.
- **Footer** — prev/next (roadmap order) + "related" (wiki-links).

**Data:** the topic note + content index. **Behavior:** focus mode, deep-linkable anchors, remembers
scroll position.

---

## F5 — Projects (`/projects`, `/projects/[id]`)

**Purpose:** hands-on milestone builds (6): the "do" pillar.

**Elements:**

- **Overview** — 6 milestone projects with objective, milestone tie-in, and completion state.
- **Workspace tabs** — README, Architecture (mermaid), Requirements, Tasks (`TODO.md` → interactive
  checklist), Exercises, Notes.
- **Code view** — read-only `src/`/`tests/` file tree with Shiki highlighting; test files flagged as
  the "runnable check" per increment.
- **Optional live sandbox** — Sandpack for editable snippets where the project supports it.

**Data:** `projects/m*/` files. **Behavior:** task checkboxes persist and feed milestone progress;
architecture diagrams render inline.

---

## F6 — Exercises (`/practice/exercises/[module]`)

**Purpose:** targeted drills per module (6 sets).

**Elements:** drill list with prompt, difficulty, and the topic it reinforces; attempt/complete
toggles; links back to the source topic and forward to the relevant quiz.

**Data:** `exercises/m*.md`. **Behavior:** self-marked completion; feeds practice progress.

---

## F7 — Quizzes (`/practice/quizzes/[id]`)

**Purpose:** quick knowledge checks (12 quizzes) with immediate feedback.

**Elements:** one-question-at-a-time or scrollable set; answer capture (React Hook Form + Zod);
immediate correctness + explanation reveal; score summary; retake.

**Data:** `quizzes/*.md` parsed to question structures. **Behavior:** scores recorded per attempt;
no penalty for retakes (mastery-oriented).

---

## F8 — Assessments (`/practice/assessments/[module]`)

**Purpose:** milestone-gating module assessments (6).

**Elements:** question set + rubric/criteria checklist; immediate feedback + explanations; score and
a "milestone readiness" summary.

**Data:** `assessments/m*.md`. **Behavior:** result recorded; advisory milestone gate; badge on
pass.

---

## F9 — Revision (`/revision`, `/revision/[id]`)

**Purpose:** spaced reinforcement — module revisions + monthly (W8/W16) + final (W25–26).

**Elements:** revision schedule/calendar; condensed recall sheets (note section 17 + `revisions/*`);
"due" nudges; quick jump back to full topics.

**Data:** `revisions/*.md` + completion dates from progress store. **Behavior:** schedule-driven
reminders on the dashboard.

---

## F10 — Progress (`/progress`)

**Purpose:** the full picture of mastery.

**Elements:** per-milestone matrix (topics, project, exercises, assessment, revision) using TanStack
Table + Virtual; completion %, Recharts breakdowns; export/reset controls.

**Data:** progress store keyed by content-index slugs. **Behavior:** the source of the dashboard
rings; mirrors `progress-tracker.md` slugs.

---

## F11 — Search & Command Palette (`Cmd/Ctrl-K`, `/search`)

**Purpose:** instant navigation and lookup across all content.

**Elements:** fuzzy search over topics, sections, projects, exercises, glossary terms; grouped
results; recent/quick actions; keyboard-first.

**Data:** build-time client search index. **Behavior:** offline-capable, instant; deep-links to
anchors.

---

## F12 — Settings & Theme

**Purpose:** learner preferences. **Elements:** light/dark/system theme, font size/reading width,
reduced motion, progress export/import (JSON), reset. **Data:** local prefs store. **Behavior:**
respects `prefers-color-scheme` and `prefers-reduced-motion`.
