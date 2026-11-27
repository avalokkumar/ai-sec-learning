# Topic Note Template

> Every topic note in `learning/` follows this structure. It is the teaching contract for the platform.
> Keep it developer-facing and terse. No filler, no AI slop. Leave a section short over padding it.
> Fidelity: teach **only** what the source specs (`planning/.../features/feature-0NN-*.md`, `docs/init.md`, `docs/learning_plan.md`) cover. No invented scope.

---

## Front matter (top of every note)

```
# <Topic Title>

> **Domain:** <foundations|apis|security|platform|siem|observability|data|mcp|agents|architecture>
> **Target level:** <Foundation|Basic|Intermediate|Advanced> (from source)
> **Source specs:** feature-0NN (Week N) — planning/.../features/feature-0NN-*.md
> **Prerequisites:** [[other-topic]], [[other-topic]]
> **Feeds into:** [[later-topic]]
```

## The 20 sections

1. **Introduction** — what it is, one paragraph.
2. **Learning objectives** — bulleted, measurable.
3. **Why this topic exists** — the problem it solves.
4. **Industry adoption** — who uses it, where (real vendors/tools).
5. **Architecture overview** — a **mermaid diagram** + prose.
6. **Core concepts** — the substance; sub-headed; tables where they help.
7. **Important terminologies** — glossary table.
8. **Dependencies** — what it builds on / what depends on it (+ mermaid dep graph where useful).
9. **Design principles** — the rules of thumb.
10. **Real-world examples** — concrete, named.
11. **Best practices** — do this.
12. **Security considerations** — threats + mitigations.
13. **Performance considerations** — cost/scale tradeoffs.
14. **Common mistakes** — the footguns.
15. **Practical implementations** — small, readable code (Java/Python/TS/YAML/JSON/shell as fits).
16. **Hands-on exercises** — link to `planning/.../exercises/` where they exist; add micro-drills.
17. **Revision notes** — condensed recall bullets.
18. **Interview questions** — 5–8, role-relevant.
19. **References** — official only (RFCs, specs, official docs). No blog tutorials when a spec exists.
20. **Completion criteria** — checklist to know you've mastered it at target level.

## Diagram rule

Every non-trivial topic MUST have ≥1 mermaid diagram (flow/sequence/architecture/dependency). Complex topics get several: architecture, workflow, and a sequence where interactions matter.

## Cross-linking rule

Use `[[topic-slug]]` wiki-links to related notes. Link liberally across domains (e.g. mcp → security, siem → data). A link to a not-yet-written note is fine — it marks intent.

## Naming

- Note files: `<topic-slug>.md` (kebab-case) inside the domain folder.
- Each domain folder has an `index.md` listing its notes + a mermaid map of intra-domain topic flow.
