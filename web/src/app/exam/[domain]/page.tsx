import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { domainPool, getDomain, listDomains, listTopicsByDomain } from "@/content";
import { DOMAIN_META } from "@/lib/utils";
import { QuizRunner } from "@/components/learn/quiz-runner";
import { ExamReadiness } from "@/components/learn/exam-readiness";

interface Params {
  params: { domain: string };
}

export function generateStaticParams() {
  return listDomains().map((d) => ({ domain: d.slug }));
}

export function generateMetadata({ params }: Params): Metadata {
  return { title: `${DOMAIN_META[params.domain]?.label ?? params.domain} exam — AI-Native Security` };
}

export default function DomainExamPage({ params }: Params) {
  const domain = getDomain(params.domain);
  if (!domain) notFound();
  const label = DOMAIN_META[domain.slug]?.label ?? domain.title;
  const topics = listTopicsByDomain(domain.slug);
  const pool = domainPool(domain.slug);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Link href="/exam" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-accent">
        <ChevronLeft className="size-4" /> All exams
      </Link>
      <header className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">Domain exam</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{label}</h1>
        <p className="mt-2 text-muted-foreground">{domain.blurb}</p>
      </header>

      <ExamReadiness topics={topics.map((t) => ({ slug: t.slug, title: t.title, domain: t.domain }))} />

      {pool.length === 0 ? (
        <p className="mt-8 rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">
          No questions authored for this domain yet.
        </p>
      ) : (
        <QuizRunner kind="domain" target={domain.slug} title={label} pool={pool} />
      )}
    </div>
  );
}
