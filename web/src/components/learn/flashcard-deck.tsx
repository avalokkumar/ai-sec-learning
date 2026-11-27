"use client";

import { useState } from "react";
import { Layers, RotateCcw } from "lucide-react";
import type { Flashcard } from "@/types/content";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useProgress } from "@/store/progress";
import { RichText } from "./question-card";

export type DeckCard = Flashcard & { topicTitle?: string };

/**
 * Leitner flashcards: think of the answer, flip, then grade yourself honestly.
 * "Got it" moves the card forward a box, "Again" sends it back to Box 1.
 */
export function FlashcardDeck({ cards, title = "Flashcards" }: { cards: DeckCard[]; title?: string }) {
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [tally, setTally] = useState({ got: 0, again: 0 });
  const leitner = useProgress((s) => s.leitner);
  const reviewCard = useProgress((s) => s.reviewCard);

  if (cards.length === 0) return null;
  const done = idx >= cards.length;
  const card = cards[Math.min(idx, cards.length - 1)];
  const box = leitner[card.id]?.box ?? 1;

  const grade = (correct: boolean) => {
    reviewCard(card.id, correct);
    setTally((t) => (correct ? { ...t, got: t.got + 1 } : { ...t, again: t.again + 1 }));
    setFlipped(false);
    setIdx((i) => i + 1);
  };

  return (
    <section className="not-prose my-8 rounded-lg border border-border bg-surface p-5" aria-label={title}>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          <Layers className="size-4" aria-hidden /> {title}
        </h4>
        <span className="font-mono text-xs text-muted-foreground">
          {Math.min(idx + 1, cards.length)}/{cards.length}
        </span>
      </div>

      {done ? (
        <div className="space-y-3 text-center">
          <p className="text-sm">
            Round done: <strong className="text-success">{tally.got} got it</strong> ·{" "}
            <strong className="text-danger">{tally.again} again</strong>. Cards you missed come back tomorrow on the
            Revision page.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setIdx(0);
              setTally({ got: 0, again: 0 });
            }}
          >
            <RotateCcw /> Go again
          </Button>
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            aria-label={flipped ? "Show question" : "Reveal answer"}
            className="group block w-full [perspective:1200px] focus-visible:outline-none"
          >
            <div
              className={cn(
                "grid min-h-40 w-full transition-transform duration-500 [transform-style:preserve-3d]",
                flipped && "[transform:rotateY(180deg)]"
              )}
            >
              <div className="flex flex-col [grid-area:1/1] items-center justify-center gap-2 rounded-lg border border-border bg-muted/40 p-6 text-center [backface-visibility:hidden] group-focus-visible:ring-2 group-focus-visible:ring-ring">
                {card.topicTitle && (
                  <span className="text-[0.7rem] uppercase tracking-wide text-muted-foreground">{card.topicTitle}</span>
                )}
                <span className="text-base font-medium">
                  <RichText text={card.front} />
                </span>
                <span className="text-xs text-muted-foreground">Recall the answer, then tap to flip</span>
              </div>
              <div className="flex items-center [grid-area:1/1] justify-center rounded-lg border border-accent/40 bg-accent/[0.06] p-6 text-center text-sm leading-relaxed [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <span>
                  <RichText text={card.back} />
                </span>
              </div>
            </div>
          </button>
          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">Box {box}</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={!flipped} onClick={() => grade(false)}>
                Again
              </Button>
              <Button size="sm" disabled={!flipped} onClick={() => grade(true)}>
                Got it
              </Button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
