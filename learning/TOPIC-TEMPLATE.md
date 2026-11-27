# Topic Note Template

> Every topic note in `learning/` follows this structure. It is the teaching contract for the platform.
> The structure follows the 7-technique learning guide (`docs/learning-guide/`):
> **chunk** the topic → study each chunk with **SQ3R** → explain it with **Feynman** → test with **active recall** →
> **map** the connections → **flashcards** for hard facts → **spaced repetition** (Leitner queue on the Revision page).
> Keep it developer-facing. Clear over clever. Every concept from the original note stays; deepen it, don't drop it.
> Scope: the source specs (`planning/.../features/feature-0NN-*.md`) are the floor, not the ceiling. Fill gaps a
> practitioner needs in real work, but don't invent new topics.

---

## Front matter (top of every note, unchanged)

```
# <Topic Title>

> **Domain:** <foundations|apis|security|platform|siem|observability|data|mcp|agents|architecture>
> **Target level:** <Foundation|Basic|Intermediate|Advanced>
> **Source specs:** feature-0NN (Week N) — planning/.../features/feature-0NN-*.md
> **Prerequisites:** [[other-topic]], [[other-topic]]
> **Feeds into:** [[later-topic]]

---
```

## Section flow

| # | Section | Learning technique | Contents |
| - | ------- | ------------------ | -------- |
| 1 | **Survey** | SQ3R: Survey | `> **Survey:**` one-paragraph overview · why it exists · the big-picture diagram · learning objectives · "Questions this lesson answers" (the chunk headings as a list) |
| 2…k | **One section per chunk**, heading phrased as a **question** | SQ3R: Question → Read; Feynman; active recall | Explanation (sub-headed, tables, examples) · `> **Analogy:**` where it helps · diagram and/or ```animation for any flow · `> **Explain it simply:**` (Feynman: plain words, no jargon) · `> **Watch out:**` for the footgun · a ```quiz "Check yourself" (2–3 questions) |
| k+1 | **Connect** | Mind mapping | mermaid `mindmap` of the whole topic · terminology table · dependencies (builds on / depended on by) |
| k+2 | **Apply in real work** | Transfer | Real-world scenarios · design principles · best practices · security · performance · common mistakes · practical implementation (code) · hands-on exercises |
| k+3 | **Recall** | SQ3R: Recite/Review; Leitner | Revision notes (condensed bullets) · ```flashcards (8–15 cards) · Interview Q&A as `<details>` with model answers |
| k+4 | **Final quiz** | Active recall, timed | ```quiz final (the hard-leaning pool) |
| k+5 | **References** | | Official sources only (RFCs, specs, vendor docs) |
| k+6 | **Completion criteria** | | Checklist of what you can now do |

Chunk count: 4–8. Each chunk should be readable in 5–10 minutes.

## Question bank rules

- Each note's pool (inline checks + final) has **at least 24 questions**: roughly 8 easy, 8 medium, 8 hard.
  The final quiz draws 10/15/20 questions for Easy/Medium/Hard and fills from neighbouring difficulties if short.
- Inline checks default to `easy`; `quiz final` questions default to `medium`. Set `difficulty:` to override.
- **easy** = recall a fact or definition · **medium** = apply/compare · **hard** = scenario, diagnose, trade-off.
- Use all four types across the pool: `single`, `multi`, `truefalse`, `scenario`.
- Every question has an `explain` that teaches *why*, including why the tempting wrong option is wrong.
- Distractors must be plausible mistakes a practitioner actually makes, never joke options.

## Authoring syntax

### Callouts (blockquote whose first word is a bold label)

```
> **Survey:** …          overview box
> **Analogy:** …         everyday comparison
> **Explain it simply:** Feynman box: the concept in plain words, as you'd tell a new teammate
> **Watch out:** …       common mistake / footgun
> **In practice:** …     how it shows up at work
```

### Inline check / final quiz (YAML list)

````
```quiz
- q: Which phase of RAG runs once per document, not per query?
  options: [Ingest, Retrieval, Grounding, Re-ranking]
  answer: 0                      # 0-based index
  explain: Ingest (chunk → embed → store) is offline and amortized; the rest run per query.
- q: Chunks and queries may use different embedding models.
  answer: false                  # boolean → true/false question
  explain: Vectors from different models live in different spaces; similarity becomes meaningless.
- q: Which are valid levers for irrelevant retrieval?
  options: [Better chunking, Re-ranking, Raise temperature, Hybrid search]
  answer: [0, 1, 3]              # list → multi-select
  difficulty: medium
  explain: Temperature affects generation randomness, not what gets retrieved.
- type: scenario
  difficulty: hard
  scenario: An agent summarising a phishing ticket suddenly emails the CFO's inbox contents to an external address.
  q: What is the most likely root cause?
  options: [Indirect prompt injection via retrieved content, Embedding drift, Top-k too small, ANN recall loss]
  answer: 0
  explain: Retrieved text was treated as instructions. Treat retrieved content as data and gate tool calls.
```

```quiz final
- …same format; this is the final-quiz-only pool…
```
````

### Flashcards

````
```flashcards
- front: The two phases of RAG?
  back: Offline **ingest** (chunk → embed → store) and online **query** (embed → retrieve → ground).
```
````

### Step animation (for any flow: handshakes, pipelines, request paths)

````
```animation
title: RAG query path
nodes:                     # x, y in 0..100 (y is laid out top→bottom)
  - { id: user, label: Analyst, x: 8, y: 50 }
  - { id: emb, label: Embedder, x: 36, y: 15 }
  - { id: vs, label: Vector store, x: 64, y: 15 }
  - { id: llm, label: LLM, x: 64, y: 85 }
steps:
  - { from: user, to: emb, label: "1 Embed query", narration: "The question is turned into a vector with the same model used at ingest." }
  - { from: emb, to: vs, label: "2 Top-k search", narration: "…" }
```
````

### Interview Q&A

```
<details>
<summary>Why must chunks and queries share an embedding model?</summary>

Model answer in markdown (blank lines around it are required).

</details>
```

## Diagram rule

Every topic has the Survey diagram plus at least one diagram or animation per chunk that describes a structure
or flow, and the Connect mind map. Prefer an ```animation when order and direction matter (protocols,
pipelines, request lifecycles); a mermaid diagram when structure matters.

## Cross-linking rule

Use `[[topic-slug]]` wiki-links to related notes. Link liberally across domains. A link to a not-yet-written
note is fine; it marks intent.

## Naming

- Note files: `<topic-slug>.md` (kebab-case) inside the domain folder.
- Each domain folder has an `index.md` listing its notes + a mermaid map of intra-domain topic flow.
