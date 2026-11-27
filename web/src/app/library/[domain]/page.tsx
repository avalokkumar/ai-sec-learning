import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ArrowRight } from "lucide-react";
import { listDomains, getDomain, getTopicMeta } from "@/content";
import type { TopicMeta } from "@/types/content";
import { MermaidView } from "@/components/content/mermaid-view";
import { NotesTable } from "@/components/library/notes-table";
import { Badge } from "@/components/ui/badge";
import { cn, levelBadgeClass } from "@/lib/utils";
import { canonicalLevel } from "@/components/library/level";

type Params = { domain: string };

export function generateStaticParams(): Params[] {
  return listDomains().map((d) => ({ domain: d.slug }));
}

export function generateMetadata({ params }: { params: Params }): Metadata {
  const domain = getDomain(params.domain);
  if (!domain) return { title: "Domain not found — Library" };
  return {
    title: `${domain.title} — Library`,
    description: domain.blurb,
  };
}

export default function DomainPage({ params }: { params: Params }) {
  const domain = getDomain(params.domain);
  if (!domain) notFound();

  // Reading-order topic metas (roadmap order = topicSlugs order).
  const topics: TopicMeta[] = domain.topicSlugs
    .map((slug) => getTopicMeta(slug))
    .filter((t): t is TopicMeta => Boolean(t));

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <li>
            <Link
              href="/library"
              className="rounded-sm underline-offset-2 hover:text-fg hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
            >
              Library
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight className="size-4" />
          </li>
          <li>
            <span className="font-medium text-fg" aria-current="page">
              {domain.title}
            </span>
          </li>
        </ol>
      </nav>

      {/* Header */}
      <header className="mb-8 max-w-reading">
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          {domain.title}
        </h1>
        <p className="mt-3 text-muted-foreground">{domain.blurb}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge className={cn(levelBadgeClass(canonicalLevel(domain.level)))}>{domain.level}</Badge>
          <Badge className="border-border bg-muted text-muted-foreground">
            {topics.length} {topics.length === 1 ? "topic" : "topics"}
          </Badge>
          <Badge className="border-border bg-muted text-muted-foreground">{domain.weeks}</Badge>
        </div>
      </header>

      {/* Notes table */}
      <section aria-labelledby="notes-heading" className="mb-12">
        <h2 id="notes-heading" className="mb-3 text-xl font-semibold tracking-tight">
          Notes
        </h2>
        <NotesTable topics={topics} domainSlug={domain.slug} />
      </section>

      {/* Intra-domain map */}
      {domain.intraMapMermaid && (
        <section aria-labelledby="map-heading" className="mb-12">
          <h2 id="map-heading" className="mb-3 text-xl font-semibold tracking-tight">
            How these notes connect
          </h2>
          <MermaidView source={domain.intraMapMermaid} />
        </section>
      )}

      {/* Recommended reading order */}
      <section aria-labelledby="order-heading" className="mb-4">
        <h2 id="order-heading" className="mb-1 text-xl font-semibold tracking-tight">
          Recommended reading order
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Each note builds on the one before it. Start at the top.
        </p>
        <ol className="space-y-2">
          {topics.map((t, i) => (
            <li key={t.slug}>
              <Link
                href={`/learn/${domain.slug}/${t.slug}`}
                className="group flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-3 transition-colors hover:border-ring/50 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
              >
                <span
                  aria-hidden
                  className="grid size-6 shrink-0 place-items-center rounded-full border border-border bg-muted text-xs font-semibold text-muted-foreground"
                >
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1 font-medium">{t.title}</span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
