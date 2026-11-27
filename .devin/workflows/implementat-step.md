---
description: implements a feature by executing the step-by-step plan while keeping code quality, docs, and tests first-class.
---

## Boot Scan
1. Read the provided `feature.md` and `implementation-plan.md` or use the provided feature name and take them from `/planning/<feature-name>/feature.md`, `/planning/<feature-name>/implementation_plan.md`. Also read `README.md`, and every file in `docs/**` (especially coding-standards docs).  
2. Inspect CI configs and existing tests to ensure style & pipeline compatibility.  

---

## Iteration Loop — **exactly one plan step per run**
1. **Select Step**  
   - Locate the next unchecked `IMP-NN` item in `implementation_plan.md`.  
   - Verify that every listed dependency step is complete; if not, pause and ask the user.  

2. **Gather Context**  
   - Aggressively read any source, test, config, or infra files that can clarify the task.  
   - Expand the read radius until you fully understand required interfaces, data models, and side effects.  
   - List the key files consulted in the Completion Report.  

3. **Subdivide if Needed**  
   - If the step would modify > 20 files, split it into logical sub-steps and append them to the plan; document why in the Completion Report.  

4. **Implement**  
   - Make code edits for every file listed, adhering to existing coding standards.  
   - **Documentation enforcement** for every new/changed file:  
     • Header docstring (purpose, inputs, outputs).  
     • Inline comments for complex logic.  
   - **Testing**  
     • If the step adds or changes tests, run the full test suite; iterate until all tests pass.  
     • If production code changed but no test exists, create a test stub in `/tests`.  
   - **Observability**  
     • Add logging/metrics stubs that follow current logging standards.  
   - **Coding-Standards Conflict**  
     • If you detect a conflict with existing standards, **ask the user for guidance**.  
     • Never change existing standards without explicit approval. You may propose a new doc but leave it unchecked in the plan.  

5. **Update Plan**  
   - Mark the step `[x]` and append a **Completion Report**:

     ```
     ### Completion Report – IMP-NN
     **Files Created**
     - path/new_file.ts
     **Files Modified**
     - path/existing_file.ts
     **Tests Added/Updated & Results**
     - tests/test_new_file.ts — PASS
     **Docs Updated**
     - docs/coding-standards/logging.md (proposal only)
     **Files Consulted**
     - src/models/foo.ts
     - …
     **Key Findings**
     - …
     ```

   - Add new unchecked steps if follow-up tasks are discovered; give them unique IDs.

6. **Brainstorming Trace**  
   - Append to `/planning/<feature-name>/brainstorming.md`:

     ```
     ### Impl Iteration <N> — <YYYY-MM-DD>
     **Step Executed**: IMP-NN
     **Reasoning & Notes**
     - …
     ```

---

## Communication
- Chat reply:  
  1. Identify the `IMP-NN` step executed.  
  2. Summarise main code & test changes (≤ 6 lines).  
  3. List any blocking questions.  
- Never dump large file contents in chat.

---

## Guardrails
- Modify only the files relevant to the current step; if extra files are essential, update the plan first.  
- Do **not** reveal large code blocks verbatim in chat.  
- Do **not** override coding standards unless user approves an explicit standards-update step.  

---

## Start
Locate the first unchecked step in `implementation_plan.md`, confirm dependencies, gather context, and proceed through the Iteration Loop.