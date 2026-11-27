import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Week } from "@/types/content";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, levelBadgeClass, DOMAIN_META } from "@/lib/utils";
import { normalizeLevel } from "./level";

/** Grid of week cards within a milestone; each links to the week detail page. */
export function WeekList({ milestoneId, weeks }: { milestoneId: string; weeks: Week[] }) {
  const mid = milestoneId.toLowerCase();
  if (weeks.length === 0) {
    return <p className="text-sm text-muted-foreground">No weeks defined for this milestone yet.</p>;
  }
  return (
    <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {weeks.map((w) => {
        const level = normalizeLevel(w.level);
        const domainLabel = DOMAIN_META[w.domain]?.label ?? w.domain;
        return (
          <li key={w.id}>
            <Link
              href={`/path/${mid}/${w.id.toLowerCase()}`}
              className="group block h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              <Card className="h-full transition-colors group-hover:border-accent/40">
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge className="border-accent/30 bg-accent/10 text-accent">Week {w.n}</Badge>
                    <Badge className={cn(levelBadgeClass(level))}>{level}</Badge>
                  </div>
                  <p className="mt-3 font-medium leading-snug text-fg">{w.topic}</p>
                  <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      {domainLabel} · {w.topicSlugs.length} {w.topicSlugs.length === 1 ? "topic" : "topics"}
                    </span>
                    <ArrowRight
                      className="size-4 shrink-0 transition-colors group-hover:text-accent"
                      aria-hidden
                    />
                  </div>
                </div>
              </Card>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
