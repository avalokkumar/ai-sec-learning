import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn, DOMAIN_META } from "@/lib/utils";
import type { TopicMeta } from "@/types/content";

function domainLabel(domain: string) {
  return DOMAIN_META[domain]?.label ?? domain;
}

/** Prev/next topic navigation. Plain links — safe in server components. */
export function NextPrevNav({
  prev,
  next,
}: {
  prev: TopicMeta | null;
  next: TopicMeta | null;
}) {
  return (
    <nav
      aria-label="Previous and next topic"
      className="mt-12 grid gap-3 border-t border-border pt-6 sm:grid-cols-2"
    >
      {prev ? (
        <Link
          href={`/learn/${prev.domain}/${prev.slug}`}
          className={cn(
            "group flex flex-col gap-1 rounded-lg border border-border bg-surface p-4 transition-colors hover:border-ring/50 hover:bg-muted",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          )}
        >
          <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <ArrowLeft className="size-3.5" /> Previous · {domainLabel(prev.domain)}
          </span>
          <span className="font-medium text-fg group-hover:text-accent">{prev.title}</span>
        </Link>
      ) : (
        <span aria-hidden className="hidden sm:block" />
      )}

      {next ? (
        <Link
          href={`/learn/${next.domain}/${next.slug}`}
          className={cn(
            "group flex flex-col gap-1 rounded-lg border border-border bg-surface p-4 text-right transition-colors hover:border-ring/50 hover:bg-muted",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          )}
        >
          <span className="flex items-center justify-end gap-1 text-xs font-medium text-muted-foreground">
            Next · {domainLabel(next.domain)} <ArrowRight className="size-3.5" />
          </span>
          <span className="font-medium text-fg group-hover:text-accent">{next.title}</span>
        </Link>
      ) : (
        <span aria-hidden className="hidden sm:block" />
      )}
    </nav>
  );
}
