# AGENTS.md

## Layout

- `learning/<domain>/<topic>.md` — lesson notes (source of truth). Structure: `learning/TOPIC-TEMPLATE.md`.
- `web/` — Next.js 14 static site that renders the notes. Content is compiled by `web/scripts/build-content-index.ts`.

## Commands (run in `web/`)

```sh
pnpm content        # compile notes -> content-index/ + public/learn-*.json; fails on malformed quiz/flashcards/animation blocks
pnpm check:quiz     # self-check for quiz draw/scoring + Leitner scheduling
pnpm typecheck
pnpm lint
pnpm dev -p 3200    # local dev (port 3200)
pnpm build          # static export to out/
```

## Authoring gotchas

- Learning blocks are fenced YAML: ```quiz, ```quiz final, ```flashcards, ```animation (see the template).
- `q`, `explain`, `scenario`, `front`, `back` are auto-quoted by the build, so `: ` and quotes in them are fine.
- `options: [a, b]` is a YAML flow list: an option containing a comma must use a block list with quoted items.
- Mermaid: `;` inside a `Note` or label ends the statement. Use `-` or `,` instead.
- Mermaid isn't validated at build time; render failures show as "Diagram failed to render" on the page.
- `NoteContent` must keep `dangerouslySetInnerHTML` memoized: the app-router React compares it by reference
  and an inline object resets the note HTML on every re-render (wipes diagrams and mounted quizzes).
