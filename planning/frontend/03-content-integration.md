# 03 — Content Integration Model

> How the existing markdown ecosystem becomes the platform's data. This is the backbone: get the
> content pipeline right and every feature downstream is "just" a view over structured data.

## Principle: content is data, not pages

The frontend does **not** hand-write a page per topic. A build-time pipeline reads the markdown tree,
parses frontmatter and structure, and emits a **content index** (typed JSON) + pre-rendered content.
The app renders from that index. Add a `.md` note → it appears in nav, search, progress, and lesson
routes automatically.

```mermaid
flowchart LR
    subgraph Sources
        L[learning/*.md<br/>44 notes + 10 indexes]
        R[roadmap.md · dependencies.md · progress-tracker.md]
        P[projects/m*/**]
        E[exercises/*.md]
        Q[quizzes/*.md]
        A[assessments/*.md]
        V[revisions/*.md]
    end
    Sources --> PARSE[parse: gray-matter frontmatter<br/>+ remark AST]
    PARSE --> NORM[normalize: slugs, wiki-links,<br/>headings→TOC, code fences, mermaid blocks]
    NORM --> VALID[validate: Zod schema<br/>fail build on malformed content]
    VALID --> INDEX[(content-index.json)]
    VALID --> SEARCH[(search-index)]
    NORM --> SHIKI[Shiki highlight code at build]
    INDEX --> APP[app views]
```

## What gets extracted per content type

### Topic notes (`learning/<domain>/<topic>.md`)

Frontmatter block (present in every note) yields structured metadata:

- `domain`, `targetLevel`, `sourceSpecs` (feature-0NN / week), `prerequisites` (`[[links]]`),
  `feedsInto` (`[[links]]`).
- Parsed body → the **20 sections** (H2 headings) → an ordered TOC + per-section anchors.
- Code fences → language-tagged blocks (Shiki-highlighted at build).
- Mermaid fences → flagged for client render.
- `[[wiki-link]]` tokens → resolved `{slug, domain, exists}` link records.

### Roadmap & dependencies

- `roadmap.md` → milestones (M1–M6), weeks (W1–W26), week→topic mapping, levels, time budget →
  drives the Learning Path routes and prev/next sequencing.
- `dependencies.md` → topic prereq graph → drives gating hints and "learn this next".
- `progress-tracker.md` → the canonical *list* of trackable topics + build status (content vs learner
  progress). Learner state itself lives in the progress store, keyed by these slugs.

### Projects (`projects/m*/`)

Each milestone build is a mini-repo. The workspace page surfaces its files as tabs:

- `README.md` (overview), `architecture.md` (with mermaid), `requirements.md`, `TODO.md` (task
  checklist → interactive), `exercises.md`, `notes.md`.
- `src/`, `tests/` → shown as a read-only file tree with syntax highlighting; test files flagged so
  learners see the "runnable check" for each increment.

### Exercises / quizzes / assessments / revisions

- `exercises/m*.md` → drill lists per module.
- `quizzes/*.md` → parsed into question/answer/explanation structures for interactive quiz UI.
- `assessments/m*.md` → module assessment structures (questions + rubric/criteria).
- `revisions/*.md` (6 module + `w8-monthly`, `w16-monthly`) → condensed recall sheets + schedule.

## The content index schema (conceptual)

```text
ContentIndex {
  topics:      Topic[]        // slug, title, domain, level, sourceSpecs, prereqs[], feedsInto[], sections[], hasDiagram, wordCount, readMins
  domains:     Domain[]       // slug, title, blurb, topicSlugs[], intraMapMermaid
  milestones:  Milestone[]    // id (M1..M6), title, weeks[], topicSlugs[], projectId, exerciseModule, assessmentModule, revisionId
  weeks:       Week[]         // id (W1..W26), milestoneId, topic(s), level, goals
  projects:    Project[]      // id, milestoneId, title, files[], tasks[], hasTests
  exercises:   ExerciseSet[]  // module, items[]
  quizzes:     Quiz[]         // id, topic/module, questions[]
  assessments: Assessment[]   // module, questions[], criteria
  revisions:   Revision[]     // id, scope, sheet, scheduledWeek
  links:       WikiLink[]     // from, to, resolved
}
```

Validated with **Zod** at build time. A malformed note (missing frontmatter, dangling required
field) **fails the build** — content and UI stay in sync, no silent 404s.

## Rendering markdown → rich UI (MDX mapping)

Markdown nodes map to design-system components (details in `06-component-architecture.md`):

| Markdown | Rendered as |
| -------- | ----------- |
| `# / ## headings` | Anchored headings feeding the right-panel TOC |
| ```` ```mermaid ```` | `<Diagram>` (client render, zoom/pan, copy source) |
| ```` ```lang ```` | `<CodeBlock>` (Shiki, copy button, filename, line highlight) |
| GFM tables | Responsive `<Table>` (horizontal scroll on mobile) |
| `[[wiki-link]]` | `<TopicLink>` (resolved → link; unresolved → "planned" chip) |
| blockquote `>` | `<Callout>` (note/warn/tip variants inferred from lead word) |
| Section 16 (exercises) | Auto-linked to matching `/practice` exercise set |
| Section 20 (completion) | Rendered as an interactive checklist bound to progress store |

## Fidelity guardrails

- The pipeline **renders** content; it never rewrites or invents it. Section 15 code, section 5
  diagrams, and section 19 references display verbatim.
- If content and index disagree, the build fails — content is the source of truth.
- Wiki-links to not-yet-written notes are valid intent markers, shown distinctly, never errors.
