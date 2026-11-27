import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import type { TopicMeta } from "@/types/content";
import { Badge } from "@/components/ui/badge";
import { cn, levelBadgeClass, DOMAIN_META } from "@/lib/utils";
import { normalizeLevel } from "./level";

/**
 * Ordered list of lesson links (suggested study order).
 * Each row deep-links into the lesson reader at /learn/[domain]/[slug].
 */
export function TopicList({ topics, ordered = true }: { topics: TopicMeta[]; ordered?: boolean }) {
  if (topics.length === 0) {
    return <p className="text-sm text-muted-foreground">No topics listed for this milestone yet.</p>;
  }
  return (
    <ol className="space-y-2">
      {topics.map((t, i) => {
        const level = normalizeLevel(t.level);
        const domainLabel = DOMAIN_META[t.domain]?.label ?? t.domain;
        return (
          <li key={t.slug}>
            <Link
              href={`/learn/${t.domain}/${t.slug}`}
              className="group flex items-center gap-3 rounded-lg border border-border bg-surface p-3 transition-colors hover:border-accent/40 hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              {ordered && (
                <span
                  className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-muted-foreground"
                  aria-hidden
                >
                  {i + 1}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-fg">{t.title}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>{domainLabel}</span>
                  <span aria-hidden>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3" aria-hidden />
                    {t.readMins} min read
                  </span>
                  <span aria-hidden>·</span>
                  <span>{t.sectionCount} sections</span>
                </span>
              </span>
              <Badge className={cn("shrink-0", levelBadgeClass(level))}>{level}</Badge>
              <ArrowRight
                className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-accent"
                aria-hidden
              />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
