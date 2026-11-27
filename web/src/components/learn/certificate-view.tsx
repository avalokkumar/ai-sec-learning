"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Printer, RotateCcw, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProgress } from "@/store/progress";
import { DIFFICULTY_LABEL, formatClock } from "@/lib/quiz";

/**
 * Certificate for a passed domain exam. Reads the attempt from local progress (no backend),
 * so it can only be shown on the browser that took the exam. Save as PDF via the print dialog.
 */
export function CertificateView() {
  const id = useSearchParams().get("id");
  const attempt = useProgress((s) => s.attempts.find((a) => a.id === id));
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  if (!attempt?.certId) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Certificate not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Certificates are stored in this browser only. Pass a domain exam with 80% or more to earn one.
        </p>
        <Button asChild className="mt-6">
          <Link href="/exam">Go to exams</Link>
        </Button>
      </div>
    );
  }

  const date = new Date(attempt.at).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 print:p-0">
      <div className="mb-6 flex flex-wrap justify-end gap-2 print:hidden">
        <Button variant="outline" asChild>
          <Link href={`/exam/${attempt.target}`}>
            <RotateCcw /> Retake exam
          </Link>
        </Button>
        <Button onClick={() => window.print()}>
          <Printer /> Print / Save as PDF
        </Button>
      </div>

      <article
        className="relative aspect-[1.414/1] w-full overflow-hidden rounded-lg border-[10px] border-double border-accent/60 bg-white p-[6%] text-center text-slate-900 shadow-lg print:rounded-none print:shadow-none"
        aria-label="Certificate of completion"
      >
        <div className="flex h-full flex-col items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.3em] text-slate-500">
            <Shield className="size-5 text-[hsl(221_83%_53%)]" aria-hidden /> AI-Native Security Platform Engineer
          </div>

          <div className="space-y-3">
            <p className="font-serif text-4xl font-bold tracking-tight sm:text-5xl">Certificate of Achievement</p>
            <p className="text-base text-slate-500">This certifies that</p>
            <p className="font-serif text-3xl font-semibold italic text-[hsl(221_83%_45%)] sm:text-4xl">
              {attempt.name || "Learner"}
            </p>
            <p className="mx-auto max-w-xl text-base leading-relaxed text-slate-600">
              passed the <strong className="text-slate-900">{attempt.title}</strong> domain exam at{" "}
              <strong className="text-slate-900">{DIFFICULTY_LABEL[attempt.difficulty]}</strong> difficulty with a score of
            </p>
            <p className="text-5xl font-bold tabular-nums text-[hsl(152_60%_32%)]">{attempt.pct}%</p>
            <p className="text-sm text-slate-500">
              {attempt.correct} of {attempt.total} correct · completed in {formatClock(attempt.durationSec)}
            </p>
          </div>

          <div className="grid w-full grid-cols-2 gap-6 text-sm text-slate-500">
            <div className="border-t border-slate-300 pt-2 text-left">
              <p className="font-medium text-slate-900">{date}</p>
              <p>Date issued</p>
            </div>
            <div className="border-t border-slate-300 pt-2 text-right">
              <p className="font-mono font-medium text-slate-900">{attempt.certId}</p>
              <p>Certificate ID</p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
