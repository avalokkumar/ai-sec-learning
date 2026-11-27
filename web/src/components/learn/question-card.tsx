"use client";

import { Check, X } from "lucide-react";
import type { Question } from "@/types/content";
import { cn } from "@/lib/utils";
import { isCorrect } from "@/lib/quiz";

/** Inline text with `code` and **bold** — enough for question/option/explanation text. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("`") && p.endsWith("`") ? (
          <code key={i} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">
            {p.slice(1, -1)}
          </code>
        ) : p.startsWith("**") && p.endsWith("**") ? (
          <strong key={i}>{p.slice(2, -2)}</strong>
        ) : (
          <span key={i}>{p}</span>
        )
      )}
    </>
  );
}

const TYPE_HINT: Record<Question["type"], string> = {
  single: "Choose one",
  multi: "Select all that apply",
  truefalse: "True or false",
  scenario: "Scenario · choose one",
};

export function QuestionCard({
  q,
  index,
  selected,
  onChange,
  revealed,
}: {
  q: Question;
  index?: number;
  selected: number[];
  onChange: (next: number[]) => void;
  revealed: boolean;
}) {
  const multi = q.type === "multi" || q.answer.length > 1;
  const right = revealed && isCorrect(q, selected);
  const toggle = (i: number) => {
    if (revealed) return;
    if (multi) onChange(selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i]);
    else onChange([i]);
  };

  return (
    <fieldset className="space-y-3">
      <legend className="w-full space-y-2">
        <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {index != null && <span>Q{index + 1}</span>}
          <span>{q.type === "scenario" && multi ? "Scenario · select all that apply" : TYPE_HINT[q.type]}</span>
          <span
            className={cn(
              "rounded-full border px-2 py-px text-[0.65rem]",
              q.difficulty === "hard"
                ? "border-danger/30 text-danger"
                : q.difficulty === "medium"
                  ? "border-warn/30 text-warn"
                  : "border-success/30 text-success"
            )}
          >
            {q.difficulty}
          </span>
        </span>
        {q.scenario && (
          <p className="rounded-md border-l-4 border-accent/50 bg-muted/60 px-3 py-2 text-sm leading-relaxed">
            <RichText text={q.scenario} />
          </p>
        )}
        <p className="text-base font-medium leading-snug">
          <RichText text={q.q} />
        </p>
      </legend>

      <div role={multi ? "group" : "radiogroup"} className="grid gap-2">
        {q.options.map((opt, i) => {
          const isSel = selected.includes(i);
          const isAns = q.answer.includes(i);
          return (
            <label
              key={i}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors",
                !revealed && (isSel ? "border-accent bg-accent/10" : "border-border hover:bg-muted"),
                revealed && isAns && "border-success/50 bg-success/10",
                revealed && isSel && !isAns && "border-danger/50 bg-danger/10",
                revealed && !isSel && !isAns && "border-border opacity-70",
                revealed && "cursor-default"
              )}
            >
              <input
                type={multi ? "checkbox" : "radio"}
                name={q.id}
                className="mt-0.5 accent-[hsl(var(--accent))]"
                checked={isSel}
                disabled={revealed}
                onChange={() => toggle(i)}
              />
              <span className="flex-1">
                <RichText text={opt} />
              </span>
              {revealed && isAns && <Check className="size-4 shrink-0 text-success" aria-label="Correct answer" />}
              {revealed && isSel && !isAns && <X className="size-4 shrink-0 text-danger" aria-label="Your answer" />}
            </label>
          );
        })}
      </div>

      {revealed && (
        <div
          role="status"
          className={cn(
            "rounded-md border px-3 py-2 text-sm leading-relaxed",
            right ? "border-success/40 bg-success/5" : "border-danger/40 bg-danger/5"
          )}
        >
          <p className={cn("mb-1 font-semibold", right ? "text-success" : "text-danger")}>
            {right ? "Correct" : selected.length ? "Not quite" : "Not answered"}
          </p>
          <RichText text={q.explain} />
        </div>
      )}
    </fieldset>
  );
}
