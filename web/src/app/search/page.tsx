"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, FileText, Hash, Layers, Flag, Loader2, ArrowRight } from "lucide-react";
import { DOMAIN_META } from "@/lib/utils";
import {
  ensureSearchIndex,
  runSearch,
  groupByType,
  snippet,
  type SearchType,
} from "@/lib/search";

const TYPE_ICON: Record<SearchType, React.ComponentType<{ className?: string }>> = {
  topic: FileText,
  section: Hash,
  domain: Layers,
  milestone: Flag,
};

const TYPE_BADGE: Record<SearchType, string> = {
  topic: "Topic",
  section: "Section",
  domain: "Domain",
  milestone: "Milestone",
};

function DomainTag({ domain }: { domain: string | null }) {
  if (!domain) return null;
  const meta = DOMAIN_META[domain];
  return (
    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <span
        aria-hidden
        className="size-2 rounded-full"
        style={meta ? { backgroundColor: `hsl(${meta.hue} 65% 55%)` } : undefined}
      />
      {meta?.label ?? domain}
    </span>
  );
}

function SearchResults() {
  const params = useSearchParams();
  const initial = params.get("q") ?? "";

  const [query, setQuery] = React.useState(initial);
  const [ready, setReady] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    let cancelled = false;
    ensureSearchIndex()
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const trimmed = query.trim();
  const results = React.useMemo(
    () => (ready && trimmed ? runSearch(trimmed, 100) : []),
    [ready, trimmed]
  );
  const groups = React.useMemo(() => groupByType(results), [results]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Search</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Search across topics, sections, domains and milestones.
        </p>
      </header>

      <div className="sticky top-16 z-10 mb-6">
        <div className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 shadow-sm focus-within:border-ring/60 focus-within:ring-2 focus-within:ring-ring/30">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="search"
            placeholder="Search topics, sections, domains…"
            aria-label="Search the learning platform"
            className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>
      </div>

      {!ready && (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading search index…
        </div>
      )}

      {ready && !trimmed && (
        <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          Start typing to search the library.
        </div>
      )}

      {ready && trimmed && results.length === 0 && (
        <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          No results for <span className="font-medium text-fg">“{trimmed}”</span>.
        </div>
      )}

      {ready && results.length > 0 && (
        <div className="space-y-8">
          <p className="text-xs text-muted-foreground" role="status" aria-live="polite">
            {results.length} result{results.length === 1 ? "" : "s"}
          </p>
          {groups.map((group) => {
            const Icon = TYPE_ICON[group.type];
            return (
              <section key={group.type} aria-label={group.label}>
                <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {group.label}
                </h2>
                <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
                  {group.docs.map((doc) => (
                    <li key={doc.id}>
                      <Link
                        href={doc.href}
                        className="group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                      >
                        <Icon
                          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                          aria-hidden
                        />
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{doc.title}</span>
                            <span className="rounded border border-border px-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                              {TYPE_BADGE[doc.type]}
                            </span>
                            <DomainTag domain={doc.domain} />
                          </span>
                          {(doc.type === "topic" || doc.type === "section" || doc.type === "domain") && (
                            <span className="line-clamp-2 text-sm text-muted-foreground">
                              {snippet(doc, 180)}
                            </span>
                          )}
                        </span>
                        <ArrowRight
                          className="mt-1 size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
                          aria-hidden
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading…
        </div>
      }
    >
      <SearchResults />
    </React.Suspense>
  );
}
