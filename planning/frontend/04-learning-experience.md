# 04 — Learning Experience & UX Flows

> The learner journeys the platform must make effortless. Grounded in the pedagogy of the content:
> progressive milestone→week→topic sequencing, depth-over-breadth, "learn → do → prove → revise",
> and spaced revision at W8/W16/W25–26.

## The core loop

```mermaid
flowchart LR
    RESUME[Resume / Up next] --> LEARN[Learn<br/>read topic note]
    LEARN --> DO[Do<br/>exercises + project increment]
    DO --> PROVE[Prove<br/>quiz + module assessment]
    PROVE --> REVISE[Revise<br/>module + monthly]
    REVISE --> NEXT[Advance milestone/week]
    NEXT --> RESUME
```

Every session should start with "here's exactly where you left off and what's next" and end with a
recorded outcome (topic marked done, exercise attempted, quiz scored).

## Journey 1 — First-time onboarding

1. Landing → concise "what this path makes you" (from `learning/index.md` philosophy) + the 26-week
   milestone timeline.
2. Optional self-placement: mark known topics (they pre-fill progress). No forced account.
3. CTA → **Start M1 · W1 · `http-and-rest`**. Learner lands in the lesson reader.

## Journey 2 — Daily study session

1. Dashboard shows **Resume** card (last topic + scroll position) and **Up Next** (next roadmap
   topic, with prereq status from `dependencies.md`).
2. Learner opens topic → reads through the 20 sections with TOC tracking, diagrams, code.
3. Section 16 links to that module's exercises; section 20 is an interactive completion checklist.
4. On finishing: "Mark complete" → progress updates → prev/next advances along the roadmap.

## Journey 3 — Milestone project

1. From a milestone page, the project workspace opens (e.g. `m1-unified-api-client`).
2. Learner works the `TODO.md` checklist increment by increment; each increment references the
   topics it applies and the test that verifies it.
3. Read-only source/test tree with highlighting lets them study the reference build alongside their
   own work. Progress on project tasks feeds the milestone completion.

## Journey 4 — Assessment & gating

1. After a milestone's topics + project, the learner takes the **module assessment**.
2. Interactive questions with immediate feedback + explanations; a score and a rubric checklist.
3. Result recorded; milestone shows a completion badge. Gating is **advisory** — the next milestone
   is reachable, but the UI flags unmet prereqs/assessments rather than hard-locking.

## Journey 5 — Spaced revision

1. Revision hub surfaces the schedule: module revisions after each M, monthly at W8/W16, final at
   W25–26.
2. Revision sheets present condensed recall bullets (note section 17 + `revisions/*.md`).
3. "Due for revision" nudges appear on the dashboard based on the schedule and completion dates.

## Journey 6 — Reference / non-linear use

1. Library lens: jump straight to any domain or topic without following the sequence.
2. Command palette (`Cmd/Ctrl-K`): fuzzy search across topics, sections, projects, terms; jump
   anywhere in ≤2 keystrokes.
3. Wiki-links let the learner follow concept threads across domains (e.g. `mcp → security`).

## UX qualities the experience must hit

- **Orientation always visible:** breadcrumb + "you are in Mn · Wn" context on every lesson.
- **Momentum:** progress ring, streaks, and "X of Y topics in this milestone" keep the goal in view.
- **Low friction:** no logins/paywalls in v1; progress just works and persists locally.
- **Focus mode:** a distraction-free reading view (hide sidebars) for long notes.
- **Resumability:** remember scroll position + last route; "continue where you left off" is one tap.
- **Feedback on every action:** completing, scoring, and revising all produce visible state changes.
- **Trust the content:** never paraphrase or hide source material; the UI frames and organizes it.

## Emotional/quality bar

Should feel like a premium, modern learning product (think a polished self-paced course), **not** a
documentation site. Calm, confident visual design; purposeful motion; fast and responsive on phone
and desktop alike.
