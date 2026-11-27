import Link from "next/link";
import { Clock, Workflow } from "lucide-react";
import type { TopicMeta } from "@/types/content";
import { Badge } from "@/components/ui/badge";
import { cn, levelBadgeClass } from "@/lib/utils";
import { canonicalLevel } from "@/components/library/level";

/**
 * Semantic notes table for a domain. Wrapped in an overflow-x-auto region so it
 * scrolls horizontally on narrow viewports without pushing the page wider.
 * Each row's title cell is a row header (<th scope="row">) linking to the note.
 */
export function NotesTable({ topics, domainSlug }: { topics: TopicMeta[]; domainSlug: string }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border" role="region" aria-label="Notes" tabIndex={0}>
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">Notes in this domain, with target level, week, read time and diagram availability</caption>
        <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Topic</th>
            <th scope="col" className="px-4 py-3 font-semibold">Target level</th>
            <th scope="col" className="px-4 py-3 font-semibold">Week</th>
            <th scope="col" className="px-4 py-3 font-semibold">Read</th>
            <th scope="col" className="px-4 py-3 font-semibold">Diagram</th>
          </tr>
        </thead>
        <tbody>
          {topics.map((t) => {
            const level = canonicalLevel(t.level);
            return (
              <tr key={t.slug} className="border-t border-border transition-colors hover:bg-muted/40">
                <th scope="row" className="px-4 py-3 font-normal">
                  <Link
                    href={`/learn/${domainSlug}/${t.slug}`}
                    className="font-medium text-fg underline-offset-2 hover:text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg rounded-sm"
                  >
                    {t.title}
                  </Link>
                </th>
                <td className="px-4 py-3">
                  <Badge className={cn(levelBadgeClass(level))}>{level}</Badge>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                  {t.week != null ? `W${t.week}` : "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" aria-hidden />
                    {t.readMins} min
                  </span>
                </td>
                <td className="px-4 py-3">
                  {t.hasDiagram ? (
                    <span className="inline-flex items-center gap-1 text-success">
                      <Workflow className="size-3.5" aria-hidden />
                      <span className="sr-only">Includes a diagram</span>
                      <span aria-hidden>Yes</span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      <span className="sr-only">No diagram</span>
                      <span aria-hidden>—</span>
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
