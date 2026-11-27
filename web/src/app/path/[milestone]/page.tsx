import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Info } from "lucide-react";
import {
  listMilestones,
  getMilestone,
  weeksForMilestone,
  getTopicMeta,
} from "@/content";
import type { TopicMeta } from "@/types/content";
import { Breadcrumbs } from "@/components/path/breadcrumbs";
import { WeekList } from "@/components/path/week-list";
import { TopicList } from "@/components/path/topic-list";
import { MilestoneNextSteps } from "@/components/path/next-steps";
import { Badge } from "@/components/ui/badge";

type Params = { milestone: string };

export function generateStaticParams(): Params[] {
  return listMilestones().map((m) => ({ milestone: m.id.toLowerCase() }));
}

export function generateMetadata({ params }: { params: Params }): Metadata {
  const m = getMilestone(params.milestone);
  if (!m) return { title: "Milestone not found" };
  return {
    title: `M${m.n}: ${m.title} — Learning Path`,
    description: m.blurb,
  };
}

export default function MilestonePage({ params }: { params: Params }) {
  const milestone = getMilestone(params.milestone);
  if (!milestone) notFound();

  const weeks = weeksForMilestone(milestone.id);
  const topics = milestone.topicSlugs
    .map((slug) => getTopicMeta(slug))
    .filter((t): t is TopicMeta => Boolean(t));

  // Prev/next milestone navigation.
  const all = listMilestones();
  const idx = all.findIndex((m) => m.id === milestone.id);
  const prev = idx > 0 ? all[idx - 1] : null;
  const next = idx < all.length - 1 ? all[idx + 1] : null;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs
        items={[
          { label: "Path", href: "/path" },
          { label: milestone.id },
        ]}
      />

      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="border-accent/30 bg-accent/10 text-accent">Milestone {milestone.n}</Badge>
          <Badge className="border-border bg-muted text-muted-foreground">{milestone.weekRange}</Badge>
          <Badge className="border-border bg-muted text-muted-foreground">{topics.length} topics</Badge>
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-balance sm:text-3xl">{milestone.title}</h1>
        <p className="mt-2 max-w-prose text-muted-foreground">{milestone.blurb}</p>
      </header>

      {/* Advisory gating note */}
      <div className="mb-8 flex gap-3 rounded-lg border border-border bg-muted/40 p-4">
        <Info className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden />
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-fg">Gating is advisory.</span> The suggested order below builds
          concepts progressively, but nothing is locked — study weeks and topics in whatever sequence works for you.
        </p>
      </div>

      {/* Weeks */}
      <section aria-labelledby="weeks-heading" className="mb-10">
        <h2 id="weeks-heading" className="mb-3 text-lg font-semibold tracking-tight">
          Weeks
        </h2>
        <WeekList milestoneId={milestone.id} weeks={weeks} />
      </section>

      {/* Topics (suggested order) */}
      <section aria-labelledby="topics-heading" className="mb-10">
        <div className="mb-3">
          <h2 id="topics-heading" className="text-lg font-semibold tracking-tight">
            Topics
          </h2>
          <p className="text-sm text-muted-foreground">Suggested study order for this milestone.</p>
        </div>
        <TopicList topics={topics} ordered />
      </section>

      {/* Project / exercises / assessment / revision */}
      <section aria-labelledby="apply-heading" className="mb-10">
        <div className="mb-3">
          <h2 id="apply-heading" className="text-lg font-semibold tracking-tight">
            Apply &amp; assess
          </h2>
          <p className="text-sm text-muted-foreground">
            Project, exercises, assessment and revision for this milestone.
          </p>
        </div>
        <MilestoneNextSteps />
      </section>

      {/* Prev / next milestone */}
      <nav aria-label="Milestone navigation" className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:justify-between">
        {prev ? (
          <Link
            href={`/path/${prev.id.toLowerCase()}`}
            className="group inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm transition-colors hover:border-accent/40 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-accent" aria-hidden />
            <span className="text-left">
              <span className="block text-xs text-muted-foreground">Previous</span>
              <span className="font-medium">M{prev.n}: {prev.title}</span>
            </span>
          </Link>
        ) : (
          <span aria-hidden />
        )}
        {next ? (
          <Link
            href={`/path/${next.id.toLowerCase()}`}
            className="group inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm transition-colors hover:border-accent/40 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-right"
          >
            <span className="sm:text-right">
              <span className="block text-xs text-muted-foreground">Next</span>
              <span className="font-medium">M{next.n}: {next.title}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-accent" aria-hidden />
          </Link>
        ) : (
          <Link
            href="/path"
            className="group inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm transition-colors hover:border-accent/40 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="text-right">
              <span className="block text-xs text-muted-foreground">Done</span>
              <span className="font-medium">Back to all milestones</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-accent" aria-hidden />
          </Link>
        )}
      </nav>
    </div>
  );
}
