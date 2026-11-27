# 07 — State & Data Model

> How the app holds state and persists learner progress without a backend in v1 — with every
> boundary designed so a sync service can slot in later.

## State categories

| Category | Lives in | Persistence |
| -------- | -------- | ----------- |
| **Content** (topics, milestones, projects, quizzes…) | Content index (build-time JSON) | Immutable per build; imported/statically served |
| **Learner progress** (topic completion, project tasks, quiz/assessment scores, revision dates) | Zustand store | localStorage (small) → IndexedDB (larger, e.g. attempts history) |
| **UI/session** (sidebar open, theme, reading width, last route/scroll) | Zustand + local prefs | localStorage |
| **Async** (search index load, future sync) | TanStack Query | in-memory cache |

## Progress data model (conceptual)

```text
Progress {
  version: number
  topics:      { [slug]: { status, completedAt, lastScrollPct } }   // status: todo|in_progress|done
  projects:    { [id]: { tasksDone: string[], status } }
  quizzes:     { [id]: { attempts: { score, at }[] } }
  assessments: { [module]: { bestScore, passed, at } }
  revisions:   { [id]: { lastReviewedAt } }
  streak:      { current, longest, lastActiveDate }
  updatedAt:   number
}
```

- **Keys align with content-index slugs** and the topics listed in `learning/progress-tracker.md` —
  the single naming authority. No divergent IDs.
- **Migration:** `version` field + a migration step guards against schema changes losing data.
- **Import/Export:** progress serializes to JSON (Settings) so a learner can back up or move devices
  without a backend.

## The `ProgressStore` interface (future-proofing)

All reads/writes go through a `ProgressStore` interface. v1 implementation is local
(localStorage/IndexedDB). A future `RemoteProgressStore` (auth + sync backend) can implement the same
interface with zero changes to feature code.

```mermaid
flowchart LR
    UI[Feature components] --> IFACE[ProgressStore interface]
    IFACE --> LOCAL[LocalProgressStore<br/>localStorage / IndexedDB]
    IFACE -.future.-> REMOTE[RemoteProgressStore<br/>auth + sync API]
```

> **ponytail:** ship local-only persistence. Ceiling: single-device, no cross-device sync, no multi-
> user. Upgrade path: add `RemoteProgressStore` behind the existing interface + an auth provider — no
> feature rewrites.

## Derived state (computed, not stored)

- Milestone completion %, "up next" topic, prereq readiness, "due for revision", and dashboard rings
  are **derived** from progress + content index at render. Nothing derived is persisted (single
  source of truth avoids drift).

## Data flow summary

```mermaid
flowchart TD
    BUILD[build pipeline] --> CI[(content-index.json + search index)]
    CI --> PAGES[static pages + nav]
    STORE[(ProgressStore)] --> DERIVE[selectors: %, up-next, due]
    CI --> DERIVE
    DERIVE --> DASH[Dashboard / Progress / Path views]
    PAGES --> READER[Lesson / Project views]
    READER -->|mark complete, task check, quiz score| STORE
```

## Validation & integrity

- Content index validated by **Zod** at build; malformed content fails the build.
- Progress writes validated before persist; corrupt/older payloads run through migration or a safe
  reset with export prompt (never silent data loss).
