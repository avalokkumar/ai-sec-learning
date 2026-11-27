"use client";

import { useMemo, useState } from "react";
import { BrainCircuit, RotateCcw } from "lucide-react";
import type { Question } from "@/types/content";
import { Button } from "@/components/ui/button";
import { QuestionCard } from "./question-card";
import { rng, seedOf, shuffleOptions } from "@/lib/quiz";

/** "Check yourself" — active recall right after a chunk. Answer, check, read the why. */
export function InlineCheck({ questions: authored }: { questions: Question[] }) {
  // authors tend to put the right answer first; shuffle per question, stable across renders
  const questions = useMemo(() => authored.map((q) => shuffleOptions(q, rng(seedOf(q.id)))), [authored]);
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  return (
    <section className="not-prose my-8 rounded-lg border border-accent/30 bg-accent/[0.04] p-5" aria-label="Check yourself">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-accent">
          <BrainCircuit className="size-4" aria-hidden /> Check yourself
        </h4>
        {Object.keys(revealed).length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setAnswers({});
              setRevealed({});
            }}
          >
            <RotateCcw /> Reset
          </Button>
        )}
      </div>
      <div className="space-y-6">
        {questions.map((q, i) => (
          <div key={q.id} className="space-y-3">
            <QuestionCard
              q={q}
              index={questions.length > 1 ? i : undefined}
              selected={answers[q.id] ?? []}
              onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
              revealed={!!revealed[q.id]}
            />
            {!revealed[q.id] && (
              <Button
                size="sm"
                disabled={!(answers[q.id]?.length)}
                onClick={() => setRevealed((r) => ({ ...r, [q.id]: true }))}
              >
                Check answer
              </Button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
