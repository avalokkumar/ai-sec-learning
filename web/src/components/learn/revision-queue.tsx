"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProgress } from "@/store/progress";
import { useAllFlashcards } from "@/lib/learn-data";
import { BOX_INTERVAL_DAYS, isDue, type Box } from "@/lib/leitner";
import { DOMAIN_META, cn } from "@/lib/utils";
import { FlashcardDeck } from "./flashcard-deck";

const SESSION = 20;

/**
 * Leitner review queue. A card enters the queue once its topic is marked complete
 * or it has been reviewed in a lesson; then it comes back on its box's schedule.
 */
export function RevisionQueue() {
  const cards = useAllFlashcards();
  const leitner = useProgress((s) => s.leitner);
  const completed = useProgress((s) => s.completed);
  const [domain, setDomain] = useState("all");
  const [session, setSession] = useState<NonNullable<typeof cards> | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => setNow(Date.now()), [session]);

  const tracked = useMemo(
    () => (cards ?? []).filter((c) => completed[c.topicSlug] || leitner[c.id]),
    [cards, completed, leitner]
  );
  const scoped = tracked.filter((c) => domain === "all" || c.domain === domain);
  const due = scoped.filter((c) => isDue(leitner[c.id], now));
  const boxes = ([1, 2, 3] as Box[]).map((b) => scoped.filter((c) => (leitner[c.id]?.box ?? 1) === b).length);
  const domains = Array.from(new Set(tracked.map((c) => c.domain)));

  if (!cards || !now) return <p className="text-sm text-muted-foreground">Loading cards…</p>;

  if (session) {
    return (
      <div>
        <Button variant="ghost" size="sm" onClick={() => setSession(null)}>
          ← Back to queue
        </Button>
        <FlashcardDeck cards={session} title={`Review session · ${session.length} cards`} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-accent/40 bg-accent/5 p-4">
          <p className="text-3xl font-bold tabular-nums text-accent">{due.length}</p>
          <p className="text-sm text-muted-foreground">due now</p>
        </div>
        {boxes.map((n, i) => (
          <div key={i} className="rounded-lg border border-border bg-surface p-4">
            <p className="text-3xl font-bold tabular-nums">{n}</p>
            <p className="text-sm text-muted-foreground">
              Box {i + 1} · every {BOX_INTERVAL_DAYS[(i + 1) as Box]} day{i ? "s" : ""}
            </p>
          </div>
        ))}
      </div>

      {domains.length > 1 && (
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Filter by domain">
          {["all", ...domains].map((d) => (
            <button
              key={d}
              role="radio"
              aria-checked={domain === d}
              onClick={() => setDomain(d)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium",
                domain === d ? "border-accent bg-accent/10 text-accent" : "border-border text-muted-foreground hover:bg-muted"
              )}
            >
              {d === "all" ? "All domains" : DOMAIN_META[d]?.label ?? d}
            </button>
          ))}
        </div>
      )}

      {tracked.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">
          Your queue is empty. Mark a topic complete or review its flashcards in the lesson, and its cards start coming
          back here on the Leitner schedule. <Link href="/path" className="text-accent underline">Start learning</Link>
        </div>
      ) : due.length === 0 ? (
        <p className="rounded-lg border border-border p-6 text-sm text-muted-foreground">
          Nothing due. Come back tomorrow; missed cards return daily, known ones less often.
        </p>
      ) : (
        <Button size="lg" onClick={() => setSession(due.slice(0, SESSION))}>
          <Play /> Review {Math.min(SESSION, due.length)} due card{due.length === 1 ? "" : "s"}
        </Button>
      )}
    </div>
  );
}
