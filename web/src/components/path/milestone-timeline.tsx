import Link from "next/link";
import { ArrowRight, BookOpen, CalendarRange } from "lucide-react";
import type { Milestone } from "@/types/content";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

/**
 * Vertical, connected M1 → M6 progression.
 * Each node links to its milestone detail page; week chips deep-link into week detail.
 */
export function MilestoneTimeline({ milestones }: { milestones: Milestone[] }) {
  return (
    <ol className="relative">
      {milestones.map((m, i) => {
        const last = i === milestones.length - 1;
        const mid = m.id.toLowerCase();
        return (
          <li key={m.id} className="flex gap-4 sm:gap-5">
            {/* Timeline rail: numbered node + connector */}
            <div className="flex flex-col items-center" aria-hidden>
              <span className="grid size-11 shrink-0 place-items-center rounded-full border border-accent/30 bg-accent/10 text-sm font-semibold text-accent">
                M{m.n}
              </span>
              {!last && <span className="w-px flex-1 bg-border" />}
            </div>

            <div className={last ? "min-w-0 flex-1" : "min-w-0 flex-1 pb-6"}>
              <Card className="group transition-colors hover:border-accent/40">
                <div className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="border-border bg-muted text-muted-foreground">{m.weekRange}</Badge>
                    <Badge className="border-border bg-muted text-muted-foreground">
                      <BookOpen className="size-3" aria-hidden />
                      {m.topicSlugs.length} topics
                    </Badge>
                  </div>

                  <h2 className="mt-3 text-lg font-semibold tracking-tight">
                    <Link
                      href={`/path/${mid}`}
                      className="rounded transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="text-muted-foreground">Milestone {m.n}:</span> {m.title}
                    </Link>
                  </h2>

                  <p className="mt-1.5 text-sm text-muted-foreground">{m.blurb}</p>

                  {m.weeks.length > 0 && (
                    <div className="mt-4">
                      <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <CalendarRange className="size-3.5" aria-hidden />
                        Weeks
                      </div>
                      <ul className="flex flex-wrap gap-1.5">
                        {m.weeks.map((w) => (
                          <li key={w}>
                            <Link
                              href={`/path/${mid}/${w.toLowerCase()}`}
                              className="inline-flex items-center rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-medium text-fg transition-colors hover:border-accent/50 hover:bg-accent/10 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              {w}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="mt-4">
                    <Link
                      href={`/path/${mid}`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-accent transition-colors hover:gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                    >
                      Explore milestone
                      <ArrowRight className="size-4" aria-hidden />
                    </Link>
                  </div>
                </div>
              </Card>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
