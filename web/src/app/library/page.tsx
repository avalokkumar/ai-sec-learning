import type { Metadata } from "next";
import { listDomains, listTopicMetas, crossDomainMermaid } from "@/content";
import { MermaidView } from "@/components/content/mermaid-view";
import { DomainCard } from "@/components/library/domain-card";

export const metadata: Metadata = {
  title: "Library — The Reference Lens",
  description:
    "Browse every domain and note as a reference: 10 domains, 45 topics, and the map of how they connect.",
};

export default function LibraryPage() {
  const domains = listDomains();
  const topicCount = listTopicMetas().length;
  const map = crossDomainMermaid();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-10">
      <header className="mb-8 max-w-reading">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">Library</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          The reference lens
        </h1>
        <p className="mt-3 text-muted-foreground">
          The learning path walks you through the material week by week. The library is the other
          way in — {domains.length} domains and {topicCount} topics you can browse, cross-reference
          and revisit in any order.
        </p>
      </header>

      <section aria-labelledby="domains-heading">
        <h2 id="domains-heading" className="sr-only">
          Domains
        </h2>
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {domains.map((d) => (
            <li key={d.slug}>
              <DomainCard domain={d} />
            </li>
          ))}
        </ul>
      </section>

      {map && (
        <section aria-labelledby="map-heading" className="mt-14">
          <div className="mb-4 max-w-reading">
            <h2 id="map-heading" className="text-2xl font-semibold tracking-tight">
              How the domains connect
            </h2>
            <p className="mt-2 text-muted-foreground">
              Foundations feed APIs and platform work; those in turn feed SIEM, observability, MCP
              and agents. This map traces the dependencies across all {domains.length} domains.
            </p>
          </div>
          <MermaidView source={map} />
        </section>
      )}
    </div>
  );
}
