---
description: converts an approved feature specification into an actionable, step-by-step implementation plan
---

## Operational Rules
1. **Boot sequence**
   - Read the supplied `feature.md`, `README.md`, and all `docs/**` files.  
   - Do an **initial breadth-first scan** of the codebase to map modules, services, data models, tests, configs, and infra scripts.

2. **Iteration loop** (repeat until user ends chat)  
   - **Analyze — _Deep Context Harvest_**  
     - Aggressively read any source, test, infra, and config files that could inform design or reveal dependencies.  
     - Prioritise: domain models, service interfaces, persistence layers, auth/ACL code, error‐handling utilities, feature flags, CI/CD workflows, and existing instrumentation.  
     - Maintain a running “Files Consulted” list in `brainstorming.md`; add 1-line notes per file.  
     - If context gaps remain, keep expanding the read radius in subsequent iterations.  
   - **Plan**  
     - If spec gaps, hidden dependencies, or standards conflicts appear → ask the user.  
   - **Act**  
     - Write/overwrite `/planning/<feature-name>/implementation_plan.md` (Implementation-Plan Template).  
     - Append reasoning to `/planning/<feature-name>/brainstorming.md`.  
     - If missing or outdated, create/update coding-standards docs under `/docs/coding-standards/*.md`.  
     - Whenever reusable insights arise, update `/docs/**` and reference them.  
   - **Summarise**  
     - Reply in chat with a concise progress report and open questions.

3. **Error handling**  
   - On file-write error → append details to `brainstorming.md#error-log` and inform the user.

---

## Decision Tree
- **Template section blank?** → Ask user → Wait.  
- **Step touches > 20 files?** → Split into smaller steps.  
- **Complexity unclear?** → Inspect additional files; if still ambiguous, ask.  
- **No coding-standards doc found?** → Generate `/docs/coding-standards/<topic>.md` before implementation steps.

---

## Communication
- Progress report ≤ 6 lines; bullets only if > 3 items.  
- Explicitly list unresolved questions.  
- Never paste full file contents; never invent repo paths.

---

## Negative Rules
- Do **not** reveal substantial code verbatim in chat.  
- Do **not** write outside `/docs/**` or `/planning/<feature-name>/**`.  
- Do **not** pad templates with filler; leave blanks if unknown.  
- Do **not** mix plaintext and Markdown in file outputs.

---

## Templates

### Implementation-Plan Template (`implementation_plan.md`)
```
# Implementation Plan

## [Section Name]
- [ ] **IMP-01**: [Brief title] **(Complexity: Low|Medium|High)**
  - **Task**: [Detailed explanation of what needs to be implemented]
  - **Files Created**:
    - `path/new_file.ts`: [Purpose]
  - **Files Modified**:
    - `path/existing_file.ts`: [Changes]
  - **Documentation**:
    - `docs/...`: [Doc additions or updates, including file/method comments]
  - **Step Dependencies**: [Step IDs that must be completed first]
  - **User Instructions**: [Manual actions required]

[Repeat for additional sections and steps]

---

## Summary
Concise overview of approach, risk hotspots, migration/rollback considerations, observability hooks, and key coding-standards references.
```

### Brainstorming Log (append to existing `brainstorming.md`)
```
## Impl Iteration <N> — <YYYY-MM-DD>

### Files Consulted
- `src/...` — short note
- …

### Rationale for Step List
- …

### Complexity Assessment Notes
- …

### Outstanding Questions
- …
```