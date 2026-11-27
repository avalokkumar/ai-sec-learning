import type { Metadata } from "next";
import Link from "next/link";
import { Award } from "lucide-react";
import { domainPool, listDomains, listTopicsByDomain } from "@/content";
import { DOMAIN_META } from "@/lib/utils";
import { PASS_PCT } from "@/lib/quiz";

export const metadata: Metadata = { title: "Exams — AI-Native Security" };

export default function ExamsPage() {
  const domains = listDomains().map((d) => ({
    ...d,
    topics: listTopicsByDomain(d.slug).length,
    questions: domainPool(d.slug).length,
  }));
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-8 max-w-reading">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">Exams</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Domain exams</h1>
        <p className="mt-3 text-muted-foreground">
          One timed exam per domain, drawn from every topic in it. Pick Easy, Medium or Hard, enter your name, and
          score {PASS_PCT}% or more to earn a certificate. Retake as often as you like.
        </p>
      </header>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {domains.map((d) => (
          <li key={d.slug}>
            <Link
              href={`/exam/${d.slug}`}
              className="flex h-full flex-col gap-2 rounded-lg border border-border bg-surface p-5 transition-colors hover:border-ring/50 hover:bg-muted"
            >
              <span className="flex items-center gap-2 font-semibold">
                <span
                  aria-hidden
                  className="size-2 rounded-full"
                  style={{ backgroundColor: `hsl(${DOMAIN_META[d.slug]?.hue ?? "220"} 65% 50%)` }}
                />
                {DOMAIN_META[d.slug]?.label ?? d.title}
              </span>
              <span className="text-sm text-muted-foreground">
                {d.topics} topics · {d.questions} questions
              </span>
              <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-medium text-accent">
                <Award className="size-4" /> Take exam
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
