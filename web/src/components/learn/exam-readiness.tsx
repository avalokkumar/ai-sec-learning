"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Circle } from "lucide-react";
import { useProgress } from "@/store/progress";
import { PASS_PCT } from "@/lib/quiz";

/** Which topics in the domain are complete / passed their final, so the learner knows if they're ready. */
export function ExamReadiness({ topics }: { topics: { slug: string; title: string; domain: string }[] }) {
  const completed = useProgress((s) => s.completed);
  const attempts = useProgress((s) => s.attempts);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const best = (slug: string) =>
    Math.max(-1, ...attempts.filter((a) => a.kind === "topic" && a.target === slug).map((a) => a.pct));

  return (
    <section aria-label="Readiness" className="rounded-lg border border-border bg-surface p-4">
      <p className="mb-3 text-sm font-medium">Topics covered by this exam</p>
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {topics.map((t) => {
          const done = mounted && !!completed[t.slug];
          const b = mounted ? best(t.slug) : -1;
          return (
            <li key={t.slug} className="flex items-center gap-2 text-sm">
              {done ? (
                <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="Completed" />
              ) : (
                <Circle className="size-4 shrink-0 text-muted-foreground" aria-label="Not completed" />
              )}
              <Link href={`/learn/${t.domain}/${t.slug}`} className="truncate hover:text-accent">
                {t.title}
              </Link>
              {b >= 0 && (
                <span className={`ml-auto shrink-0 text-xs ${b >= PASS_PCT ? "text-success" : "text-warn"}`}>
                  final {b}%
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
