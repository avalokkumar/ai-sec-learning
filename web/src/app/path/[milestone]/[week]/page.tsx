import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Target } from "lucide-react";
import { listWeeks, getWeek, getMilestone, weeksForMilestone, getTopicMeta } from "@/content";
import type { TopicMeta } from "@/types/content";
import { Breadcrumbs } from "@/components/path/breadcrumbs";
import { TopicList } from "@/components/path/topic-list";
import { Badge } from "@/components/ui/badge";
import { cn, levelBadgeClass, DOMAIN_META } from "@/lib/utils";
import { normalizeLevel } from "@/components/path/level";

type Params = { milestone: string; week: string };

export function generateStaticParams(): Params[] {
  return listWeeks().map((w) => ({
    milestone: w.milestoneId.toLowerCase(),
    week: w.id.toLowerCase(),
  }));
}

export function generateMetadata({ params }: { params: Params }): Metadata {
  const w = getWeek(params.week);
  if (!w) return { title: "Week not found" };
  return {
    title: `${w.id}: ${w.topic} — Learning Path`,
    description: `Week ${w.n} of the learning path: ${w.topic}. Target level ${normalizeLevel(w.level)}.`,
  };
}

export default function WeekPage({ params }: { params: Params }) {
  const week = getWeek(params.week);
  // Guard against mismatched milestone/week combinations.
  if (!week || week.milestoneId.toLowerCase() !== params.milestone.toLowerCase()) notFound();

  const milestone = getMilestone(week.milestoneId);
  const mid = week.milestoneId.toLowerCase();
  const level = normalizeLevel(week.level);
  const domainLabel = DOMAIN_META[week.domain]?.label ?? week.domain;

  const topics = week.topicSlugs
    .map((slug) => getTopicMeta(slug))
    .filter((t): t is TopicMeta => Boolean(t));

  // Prev/next week within the same milestone.
  const siblings = weeksForMilestone(week.milestoneId).sort((a, b) => a.n - b.n);
  const idx = siblings.findIndex((w) => w.id === week.id);
  const prev = idx > 0 ? siblings[idx - 1] : null;
  const next = idx < siblings.length - 1 ? siblings[idx + 1] : null;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs
        items={[
          { label: "Path", href: "/path" },
          { label: week.milestoneId, href: `/path/${mid}` },
          { label: week.id },
        ]}
      />

      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="border-accent/30 bg-accent/10 text-accent">Week {week.n}</Badge>
          <Badge className="border-border bg-muted text-muted-foreground">{domainLabel}</Badge>
          {milestone && (
            <Badge className="border-border bg-muted text-muted-foreground">
              M{milestone.n}: {milestone.title}
            </Badge>
          )}
        </div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-balance sm:text-3xl">{week.topic}</h1>

        <div className="mt-3 inline-flex items-center gap-2 text-sm text-muted-foreground">
          <Target className="size-4 shrink-0 text-accent" aria-hidden />
          <span>Target level</span>
          <Badge className={cn(levelBadgeClass(level))}>{level}</Badge>
        </div>
      </header>

      {/* Topics into the lesson reader */}
      <section aria-labelledby="week-topics-heading" className="mb-10">
        <div className="mb-3">
          <h2 id="week-topics-heading" className="text-lg font-semibold tracking-tight">
            This week&apos;s topics
          </h2>
          <p className="text-sm text-muted-foreground">Work through these lessons in order.</p>
        </div>
        <TopicList topics={topics} ordered />
      </section>

      {/* Prev / next week */}
      <nav
        aria-label="Week navigation"
        className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:justify-between"
      >
        {prev ? (
          <Link
            href={`/path/${mid}/${prev.id.toLowerCase()}`}
            className="group inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm transition-colors hover:border-accent/40 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-accent" aria-hidden />
            <span className="text-left">
              <span className="block text-xs text-muted-foreground">Previous week</span>
              <span className="font-medium">{prev.id}: {prev.topic}</span>
            </span>
          </Link>
        ) : (
          <Link
            href={`/path/${mid}`}
            className="group inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm transition-colors hover:border-accent/40 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-accent" aria-hidden />
            <span className="text-left">
              <span className="block text-xs text-muted-foreground">Back to</span>
              <span className="font-medium">{week.milestoneId} overview</span>
            </span>
          </Link>
        )}
        {next ? (
          <Link
            href={`/path/${mid}/${next.id.toLowerCase()}`}
            className="group inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm transition-colors hover:border-accent/40 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-right"
          >
            <span className="sm:text-right">
              <span className="block text-xs text-muted-foreground">Next week</span>
              <span className="font-medium">{next.id}: {next.topic}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-accent" aria-hidden />
          </Link>
        ) : (
          <Link
            href={`/path/${mid}`}
            className="group inline-flex items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm transition-colors hover:border-accent/40 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-right"
          >
            <span className="sm:text-right">
              <span className="block text-xs text-muted-foreground">Milestone complete</span>
              <span className="font-medium">Back to {week.milestoneId}</span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-accent" aria-hidden />
          </Link>
        )}
      </nav>
    </div>
  );
}
