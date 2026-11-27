import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, BookOpen, BrainCircuit, CalendarDays, Clock, Layers, LayoutList } from "lucide-react";
import {
  allTopicParams,
  getDomain,
  getNeighbors,
  getTopic,
  getTopicContext,
  getTopicMeta,
  listTopicsByDomain,
} from "@/content";
import type { WikiLink } from "@/types/content";
import { cn, DOMAIN_META, LEVEL_ORDER, levelBadgeClass } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarkComplete } from "@/components/learn/mark-complete";
import { NoteContent } from "@/components/content/note-content";
import { ReaderShell } from "@/components/content/reader-shell";
import { FocusToggle } from "@/components/content/focus-toggle";
import { FontSwitcher } from "@/components/content/font-switcher";
import { NextPrevNav } from "@/components/nav/next-prev-nav";

interface Params {
  params: { domain: string; topic: string };
}

export function generateStaticParams() {
  return allTopicParams();
}

export function generateMetadata({ params }: Params): Metadata {
  const topic = getTopicMeta(params.topic);
  if (!topic) return { title: "Topic not found" };
  return {
    title: `${topic.title} — AI-Native Security`,
    description: topic.sourceSpecs
      ? `${topic.title} · ${DOMAIN_META[topic.domain]?.label ?? topic.domain}`
      : topic.title,
  };
}

/** Collapse the (sometimes verbose) level string to a single canonical level. */
function shortLevel(level: string): string {
  return LEVEL_ORDER.find((l) => level.startsWith(l)) ?? level.split(/[\s(]/)[0];
}

function humanize(slug: string): string {
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function domainHue(domain: string): string {
  return DOMAIN_META[domain]?.hue ?? "220";
}

function WikiChips({ links, label }: { links: WikiLink[]; label: string }) {
  if (links.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      <ul className="flex flex-wrap gap-2">
        {links.map((w) => {
          const meta = getTopicMeta(w.slug);
          const text = meta?.title ?? humanize(w.slug);
          const key = `${label}-${w.slug}`;
          if (w.exists && meta) {
            return (
              <li key={key}>
                <Link
                  href={`/learn/${meta.domain}/${w.slug}`}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-fg transition-colors hover:border-ring/50 hover:bg-muted",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                  )}
                >
                  <span
                    aria-hidden
                    className="size-1.5 rounded-full"
                    style={{ backgroundColor: `hsl(${domainHue(meta.domain)} 65% 50%)` }}
                  />
                  {text}
                </Link>
              </li>
            );
          }
          return (
            <li key={key}>
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-border px-3 py-1 text-xs font-medium text-muted-foreground"
                title="Planned — not yet published"
              >
                {text}
                <span className="text-[0.65rem] uppercase tracking-wide opacity-70">planned</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default function TopicPage({ params }: Params) {
  const topic = getTopic(params.topic);
  if (!topic) notFound();

  const meta = DOMAIN_META[topic.domain];
  const domain = getDomain(topic.domain);
  const level = shortLevel(topic.level);
  const { milestone, week } = getTopicContext(topic.slug);
  const { prev, next } = getNeighbors(topic.slug);
  const domainTopics = listTopicsByDomain(topic.domain);

  const sideNav = (
    <nav aria-label={`${domain?.title ?? meta?.label ?? "Domain"} notes`} className="text-sm">
      <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        <span
          aria-hidden
          className="size-2 rounded-full"
          style={{ backgroundColor: `hsl(${domainHue(topic.domain)} 65% 50%)` }}
        />
        {domain?.title ?? meta?.label ?? topic.domain}
      </p>
      <ul className="space-y-0.5">
        {domainTopics.map((t) => {
          const active = t.slug === topic.slug;
          return (
            <li key={t.slug}>
              <Link
                href={`/learn/${t.domain}/${t.slug}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "block rounded-md px-3 py-1.5 leading-snug transition-colors",
                  active
                    ? "bg-accent/10 font-medium text-accent"
                    : "text-muted-foreground hover:bg-muted hover:text-fg"
                )}
              >
                {t.title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    <ReaderShell sideNav={sideNav} sections={topic.sections}>
      <article className="min-w-0">
        {/* Path-context strip */}
        {(milestone || week) && (
          <div className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {milestone && (
              <Link
                href={`/path/${milestone.id.toLowerCase()}`}
                className="rounded font-medium text-muted-foreground underline-offset-2 hover:text-accent hover:underline"
              >
                {milestone.id}
              </Link>
            )}
            {milestone && week && <span aria-hidden>·</span>}
            {week && milestone && (
              <Link
                href={`/path/${milestone.id.toLowerCase()}/${week.id.toLowerCase()}`}
                className="rounded font-medium text-muted-foreground underline-offset-2 hover:text-accent hover:underline"
              >
                {week.id}
              </Link>
            )}
          </div>
        )}

        {/* Header */}
        <header className="mb-8 border-b border-border pb-6">
          <div className="mb-3 flex items-start justify-between gap-4">
            <h1 className="text-balance text-3xl font-bold tracking-tight sm:text-4xl">{topic.title}</h1>
            <div className="flex shrink-0 items-center gap-2">
              <MarkComplete slug={topic.slug} />
              <FontSwitcher />
              <FocusToggle />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge
              className="border-border bg-surface text-fg"
              style={{
                backgroundColor: `hsl(${domainHue(topic.domain)} 60% 50% / 0.1)`,
                borderColor: `hsl(${domainHue(topic.domain)} 55% 50% / 0.3)`,
              }}
            >
              <span
                aria-hidden
                className="size-1.5 rounded-full"
                style={{ backgroundColor: `hsl(${domainHue(topic.domain)} 65% 50%)` }}
              />
              {meta?.label ?? topic.domain}
            </Badge>
            <Badge className={levelBadgeClass(level)}>{level}</Badge>
          </div>

          <dl className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Clock className="size-4" aria-hidden />
              <dt className="sr-only">Estimated reading time</dt>
              <dd>{topic.readMins} min read</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <LayoutList className="size-4" aria-hidden />
              <dt className="sr-only">Sections</dt>
              <dd>
                {topic.sectionCount} {topic.sectionCount === 1 ? "section" : "sections"}
              </dd>
            </div>
            {topic.week != null && (
              <div className="flex items-center gap-1.5">
                <CalendarDays className="size-4" aria-hidden />
                <dt className="sr-only">Week</dt>
                <dd>Week {topic.week}</dd>
              </div>
            )}
            {topic.questionCount > 0 && (
              <div className="flex items-center gap-1.5">
                <BrainCircuit className="size-4" aria-hidden />
                <dt className="sr-only">Questions</dt>
                <dd>{topic.questionCount} questions</dd>
              </div>
            )}
            {topic.flashcardCount > 0 && (
              <div className="flex items-center gap-1.5">
                <Layers className="size-4" aria-hidden />
                <dt className="sr-only">Flashcards</dt>
                <dd>{topic.flashcardCount} flashcards</dd>
              </div>
            )}
            {topic.sourceSpecs && (
              <div className="flex min-w-0 items-center gap-1.5">
                <BookOpen className="size-4 shrink-0" aria-hidden />
                <dt className="sr-only">Source specs</dt>
                <dd className="truncate">{topic.sourceSpecs}</dd>
              </div>
            )}
          </dl>
        </header>

        {/* Body */}
        <NoteContent
          html={topic.html}
          blocks={{
            slug: topic.slug,
            title: topic.title,
            checks: topic.checks,
            pool: topic.pool,
            flashcards: topic.flashcards,
            animations: topic.animations,
          }}
        />

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 p-4">
          <p className="text-sm">
            Finished every topic in <strong>{meta?.label ?? topic.domain}</strong>? Prove it in the domain exam and earn a
            certificate.
          </p>
          <Button asChild size="sm">
            <Link href={`/exam/${topic.domain}`}>
              <Award /> {meta?.label ?? topic.domain} exam
            </Link>
          </Button>
        </div>

        {/* Prerequisites + Feeds into */}
        {(topic.prerequisites.length > 0 || topic.feedsInto.length > 0) && (
          <div className="mt-10 grid gap-6 border-t border-border pt-6 sm:grid-cols-2">
            <WikiChips links={topic.prerequisites} label="Prerequisites" />
            <WikiChips links={topic.feedsInto} label="Feeds into" />
          </div>
        )}

        {/* Prev / next */}
        <NextPrevNav prev={prev} next={next} />
      </article>
    </ReaderShell>
  );
}
