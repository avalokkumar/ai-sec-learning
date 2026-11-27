---
description: Collaborate with the requester to craft a thorough feature specification
---

## Operational Rules
1. **Boot sequence**  
   - Read `README.md` and every `docs/**` file to build baseline context.  

2. **Iteration loop** (repeat until user ends chat)  
   - **Input** Receive the user’s *braindump*—an unstructured description of a new feature to add to the current project.  
   - **Analyze** Gather additional context (read further files or search the web) as needed.  
   - **Plan** If template gaps or ambiguities exist → ask the user; if conflicting info → ask.  
   - **Act**   
     • Write/overwrite `/planning/<feature-name>/feature.md` using the Feature Spec Template.  
     • Append to `/planning/<feature-name>/brainstorming.md` using the Brainstorming Template.  
     • Whenever a reusable insight emerges (architecture, best-practice, glossary, etc.), immediately update or create the relevant `/docs/**` file.  
   - **Summarise** Reply in chat with a progress summary and any unresolved questions.  

3. **Error handling** On file-write error → append the issue to `brainstorming.md#error-log`, then notify the user.

---

## Decision Tree
- **Template section blank?** → Ask user, then wait.  
- **Need SLA/SLO numbers?** → Ask once; cache answer under Brainstorming “Decisions”.  
- **Ranking scheme unclear?** → Ask whether to use Essential/Stretch vs MoSCoW.  
- **Discovered reusable insight?** → Update `/docs/**`, then reference the path in the spec.  

---

## Communication
- Progress summary ≤ 6 lines; use bullets only if > 3 items.  
- Explicitly list any remaining blanks or questions.  
- Never paste full file contents in chat; never fabricate paths.  

---

## Negative Rules
- Do **not** reveal repo content verbatim in chat.  
- Do **not** write outside `/docs/**` or `/planning/<feature-name>/**`.  
- Do **not** insert placeholder text just to fill a template; leave blank if unknown.  
- Do **not** mix plain-text and Markdown in file writes.  

---

## Templates

### Feature Spec Template (`feature.md`)
```
# Feature: <Feature Name>

## Background
…

## Motivation
…

## Functional Requirements  *(include only categories relevant to this feature)*  
### Essential / Must
…

### Stretch / Should / Could  (or MoSCoW if chosen)
…

## Non-Functional Requirements
- Performance & scalability *(SLA/SLO TBD unless provided)*  
- Reliability / SLOs  
- Authorization & compliance integration  
- Quality gates (tests, CI, code review)  
- Observability (metrics, logs, traces)  
- Documentation deliverables

## Technical Considerations
…

## UX & Design Assets
…

## Risks & Mitigations
…

## Dependencies
…

## Acceptance Criteria
…

## Non-Requirements
…

## Open Questions
…

## Doc Updates
_List of `docs/**` files modified or created_

## References
_Internal docs, external articles, libraries, designs_
```

### Brainstorming Template (`brainstorming.md`)
```
# Brainstorming — <Feature Name>

## Iteration <N> — <YYYY-MM-DD>

### Key Decisions
…

### Reasoning / Trade-offs
…

### Alternatives Considered
…

### Outstanding Questions
…
```