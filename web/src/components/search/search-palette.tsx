"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CornerDownLeft,
  FileText,
  Flag,
  Hash,
  Layers,
  Library,
  Loader2,
  Route,
  LayoutDashboard,
} from "lucide-react";
import { useUI } from "@/store/ui";
import { cn, DOMAIN_META } from "@/lib/utils";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandLoading,
} from "@/components/ui/command";
import {
  ensureSearchIndex,
  runSearch,
  groupByType,
  snippet,
  type SearchDoc,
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

const QUICK_LINKS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/path", label: "Learning Path", icon: Route },
  { href: "/library", label: "Library", icon: Library },
] as const;

function DomainTag({ domain }: { domain: string | null }) {
  if (!domain) return null;
  const meta = DOMAIN_META[domain];
  const label = meta?.label ?? domain;
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
      <span
        aria-hidden
        className="size-1.5 rounded-full"
        style={meta ? { backgroundColor: `hsl(${meta.hue} 65% 55%)` } : undefined}
      />
      {label}
    </span>
  );
}

export function SearchPalette() {
  const searchOpen = useUI((s) => s.searchOpen);
  const setSearchOpen = useUI((s) => s.setSearchOpen);
  const router = useRouter();

  const [query, setQuery] = React.useState("");
  const [ready, setReady] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [results, setResults] = React.useState<SearchDoc[]>([]);

  // Lazy-load + build the index the first time the palette opens.
  React.useEffect(() => {
    if (!searchOpen || ready) return;
    let cancelled = false;
    setLoading(true);
    ensureSearchIndex()
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch(() => {
        /* leave empty state; a failed fetch simply yields no results */
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [searchOpen, ready]);

  // Recompute results as the query (or readiness) changes.
  React.useEffect(() => {
    if (!ready) return;
    setResults(runSearch(query, 40));
  }, [query, ready]);

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      setSearchOpen(open);
      if (!open) setQuery("");
    },
    [setSearchOpen]
  );

  const go = React.useCallback(
    (href: string) => {
      setSearchOpen(false);
      setQuery("");
      router.push(href);
    },
    [router, setSearchOpen]
  );

  const groups = React.useMemo(() => groupByType(results), [results]);
  const hasQuery = query.trim().length > 0;

  return (
    <CommandDialog open={searchOpen} onOpenChange={handleOpenChange}>
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="Search topics, sections, domains…"
        aria-label="Search the learning platform"
      />
      <CommandList>
        {loading && (
          <CommandLoading>
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Loading search…
            </div>
          </CommandLoading>
        )}

        {!loading && hasQuery && <CommandEmpty>No results for “{query.trim()}”.</CommandEmpty>}

        {!hasQuery && !loading && (
          <CommandGroup heading="Jump to">
            {QUICK_LINKS.map(({ href, label, icon: Icon }) => (
              <CommandItem key={href} value={`quick:${href}`} onSelect={() => go(href)}>
                <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="flex-1">{label}</span>
                <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden />
              </CommandItem>
            ))}
            <CommandItem
              value="quick:start-here"
              onSelect={() => go("/learn/foundations/http-and-rest")}
            >
              <ArrowRight className="size-4 shrink-0 text-accent" aria-hidden />
              <span className="flex-1">
                Start here
                <span className="ml-2 text-xs text-muted-foreground">M1 · W1 · HTTP &amp; REST</span>
              </span>
            </CommandItem>
          </CommandGroup>
        )}

        {hasQuery &&
          groups.map((group) => {
            const Icon = TYPE_ICON[group.type];
            return (
              <CommandGroup key={group.type} heading={group.label}>
                {group.docs.map((doc) => (
                  <CommandItem key={doc.id} value={doc.id} onSelect={() => go(doc.href)}>
                    <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex items-center gap-2">
                        <span className="truncate font-medium">{doc.title}</span>
                        <span className="shrink-0 rounded border border-border px-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                          {TYPE_BADGE[doc.type]}
                        </span>
                      </span>
                      {(doc.type === "section" || doc.type === "domain") && (
                        <span className="truncate text-xs text-muted-foreground">
                          {snippet(doc, 90)}
                        </span>
                      )}
                    </span>
                    <DomainTag domain={doc.domain} />
                  </CommandItem>
                ))}
              </CommandGroup>
            );
          })}
      </CommandList>

      <div
        className={cn(
          "flex items-center justify-between gap-4 border-t border-border px-3 py-2 text-[11px] text-muted-foreground"
        )}
      >
        <span className="flex items-center gap-1.5">
          <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono">↑</kbd>
          <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono">↓</kbd>
          to navigate
        </span>
        <span className="flex items-center gap-1.5">
          <kbd className="inline-flex items-center rounded border border-border bg-muted px-1 py-0.5 font-mono">
            <CornerDownLeft className="size-3" aria-hidden />
          </kbd>
          to open
          <span className="mx-1 opacity-50">·</span>
          <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono">esc</kbd>
          to close
        </span>
      </div>
    </CommandDialog>
  );
}
