import Link from "next/link";
import {
  ArrowRight,
  Route,
  Library,
  FolderGit2,
  Dumbbell,
  Sparkles,
  Clock,
  Layers,
} from "lucide-react";
import { listMilestones, getIndex, getTopicMeta } from "@/content";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn, DOMAIN_META, levelBadgeClass } from "@/lib/utils";

const QUICK = [
  { href: "/path", label: "Learning Path", desc: "26-week guided sequence", icon: Route },
  { href: "/library", label: "Library", desc: "10 domains · 45 topics", icon: Library },
  { href: "/projects", label: "Projects", desc: "6 milestone builds", icon: FolderGit2 },
  { href: "/practice", label: "Practice", desc: "Exercises · quizzes · assessments", icon: Dumbbell },
];

function canonicalLevel(level: string): string {
  for (const l of ["Advanced", "Intermediate", "Basic", "Foundation"]) if (level.includes(l)) return l;
  return level.split(/[\s(]/)[0] || level;
}

export default function DashboardHome() {
  const milestones = listMilestones();
  const index = getIndex();
  const upNextSlug = index.sequence[0];
  const upNext = upNextSlug ? getTopicMeta(upNextSlug) : undefined;
  const totalTopics = index.topics.length;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Hero */}
      <section className="animate-fade-in" aria-labelledby="hero-heading">
        <div className="flex items-center gap-2 text-sm font-medium text-accent">
          <Sparkles className="size-4" aria-hidden />
          AI-Native Security Platform Engineer
        </div>
        <h1 id="hero-heading" className="mt-3 max-w-3xl text-balance text-3xl font-bold tracking-tight sm:text-4xl">
          Become the engineer who designs SIEM, API standardization & MCP platforms.
        </h1>
        <p className="mt-4 max-w-2xl text-muted-foreground">
          A milestone-driven path across {milestones.length} milestones and {totalTopics} topics — depth over
          breadth. Learn to architect and reason about security data platforms, standardized APIs, MCP servers,
          observability, and agentic systems.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/learn/foundations/http-and-rest"
            className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            Start here — M1 · W1 · HTTP & REST
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link
            href="/path"
            className="inline-flex items-center gap-2 rounded-md border border-border bg-surface px-5 py-2.5 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            View the full path
          </Link>
        </div>
      </section>

      {/* Up next */}
      {upNext && (
        <section className="mt-10" aria-labelledby="upnext-heading">
          <h2 id="upnext-heading" className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Up next
          </h2>
          <Link href={`/learn/${upNext.domain}/${upNext.slug}`} className="group block">
            <Card className="transition-colors group-hover:border-ring/50">
              <CardContent className="flex flex-wrap items-center gap-4 p-5">
                <span
                  className="grid size-11 shrink-0 place-items-center rounded-lg"
                  style={{ backgroundColor: `hsl(${DOMAIN_META[upNext.domain]?.hue ?? "220"} 70% 55% / 0.14)` }}
                  aria-hidden
                >
                  <Layers className="size-5 text-accent" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{upNext.title}</span>
                    <Badge className={cn("border", levelBadgeClass(canonicalLevel(upNext.level)))}>
                      {canonicalLevel(upNext.level)}
                    </Badge>
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{DOMAIN_META[upNext.domain]?.label ?? upNext.domain}</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3" aria-hidden /> {upNext.readMins} min
                    </span>
                    <span>{upNext.sectionCount} sections</span>
                  </div>
                </div>
                <ArrowRight className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
              </CardContent>
            </Card>
          </Link>
        </section>
      )}

      {/* Milestones */}
      <section className="mt-10" aria-labelledby="ms-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="ms-heading" className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Milestones
          </h2>
          <Link href="/path" className="text-sm text-accent hover:underline">
            All milestones →
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {milestones.map((m) => (
            <Link key={m.id} href={`/path/${m.id.toLowerCase()}`} className="group block">
              <Card className="h-full transition-colors group-hover:border-ring/50">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge className="border-accent/30 bg-accent/10 text-accent">{m.id}</Badge>
                    <span className="text-xs text-muted-foreground">{m.weekRange}</span>
                  </div>
                  <CardTitle className="mt-2 text-base">{m.title}</CardTitle>
                  <CardDescription>{m.blurb}</CardDescription>
                </CardHeader>
                <CardContent>
                  <span className="text-xs text-muted-foreground">{m.topicSlugs.length} topics</span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Quick actions */}
      <section className="mt-10" aria-labelledby="qa-heading">
        <h2 id="qa-heading" className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Explore
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK.map(({ href, label, desc, icon: Icon }) => (
            <Link key={href} href={href} className="group block">
              <Card className="h-full transition-colors group-hover:border-ring/50">
                <CardContent className="flex flex-col gap-2 p-5">
                  <Icon className="size-5 text-accent" aria-hidden />
                  <span className="font-medium">{label}</span>
                  <span className="text-xs text-muted-foreground">{desc}</span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <p className="mt-10 text-xs text-muted-foreground">
        Progress tracking, streaks & resume land in the next phase — your place will be remembered locally then.
      </p>
    </div>
  );
}
