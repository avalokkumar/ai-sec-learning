"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Award, ChevronLeft, ChevronRight, Clock, Flag, RotateCcw, Timer, Trophy } from "lucide-react";
import type { Difficulty, Question } from "@/types/content";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DIFFICULTIES,
  DIFFICULTY_LABEL,
  PASS_PCT,
  QUIZ_CONFIG,
  drawQuiz,
  formatClock,
  makeCertId,
  scoreQuiz,
} from "@/lib/quiz";
import { useProgress, type Attempt } from "@/store/progress";
import { QuestionCard } from "./question-card";

type Phase = "setup" | "running" | "results";

export function QuizRunner({
  kind,
  target,
  title,
  pool,
}: {
  kind: "topic" | "domain";
  target: string;
  title: string;
  pool: Question[];
}) {
  const cfg = QUIZ_CONFIG[kind];
  const certifies = kind === "domain";
  const attempts = useProgress((s) => s.attempts);
  const addAttempt = useProgress((s) => s.addAttempt);
  const mine = useMemo(() => attempts.filter((a) => a.kind === kind && a.target === target), [attempts, kind, target]);

  const [phase, setPhase] = useState<Phase>("setup");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [name, setName] = useState("");
  const [qs, setQs] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const [cur, setCur] = useState(0);
  const [deadline, setDeadline] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<Attempt | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const last = attempts.find((a) => a.name);
    if (last?.name && !name) setName(last.name);
    // only prefill once, from persisted history
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempts.length]);

  const start = () => {
    const seed = Date.now();
    setQs(drawQuiz(pool, difficulty, cfg[difficulty].count, seed));
    setAnswers({});
    setCur(0);
    setStartedAt(seed);
    setNow(seed);
    setDeadline(seed + cfg[difficulty].minutes * 60_000);
    setResult(null);
    setPhase("running");
    topRef.current?.scrollIntoView({ block: "start" });
  };

  const submit = useCallback(() => {
    const end = Date.now();
    const { correct, total, pct } = scoreQuiz(qs, answers);
    const at = new Date(end);
    const passed = pct >= PASS_PCT;
    const attempt: Attempt = {
      id: `${kind}-${target}-${end}`,
      kind,
      target,
      title,
      difficulty,
      correct,
      total,
      pct,
      durationSec: Math.round((Math.min(end, deadline) - startedAt) / 1000),
      at: at.toISOString(),
      name: certifies ? name.trim() : undefined,
      certId: certifies && passed ? makeCertId(target, difficulty, at, end) : undefined,
    };
    addAttempt(attempt);
    setResult(attempt);
    setPhase("results");
    topRef.current?.scrollIntoView({ block: "start" });
  }, [qs, answers, kind, target, title, difficulty, deadline, startedAt, certifies, name, addAttempt]);

  // Countdown: recompute from the deadline each tick (no drift), auto-submit at zero.
  useEffect(() => {
    if (phase !== "running") return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [phase]);
  const remaining = Math.max(0, (deadline - now) / 1000);
  useEffect(() => {
    if (phase === "running" && remaining <= 0) submit();
  }, [phase, remaining, submit]);

  const answeredCount = qs.filter((q) => answers[q.id]?.length).length;

  // ---------- setup ----------
  if (phase === "setup") {
    const best = (d: Difficulty) => Math.max(-1, ...mine.filter((a) => a.difficulty === d).map((a) => a.pct));
    const canStart = pool.length > 0 && (!certifies || name.trim().length >= 2);
    return (
      <section ref={topRef} className="not-prose my-10 rounded-xl border-2 border-accent/30 bg-surface p-6" aria-label="Final quiz">
        <div className="mb-5 flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent/10 text-accent">
            <Trophy className="size-5" aria-hidden />
          </span>
          <div>
            <h3 className="text-lg font-semibold">{certifies ? `${title} exam` : "Final quiz"}</h3>
            <p className="text-sm text-muted-foreground">
              Timed, randomly drawn from {pool.length} questions, so every retake is different.
              {certifies
                ? ` Score ${PASS_PCT}% or more to earn a certificate.`
                : " Aim for 80%+ before moving on."}
            </p>
          </div>
        </div>

        <div role="radiogroup" aria-label="Difficulty" className="grid gap-3 sm:grid-cols-3">
          {DIFFICULTIES.map((d) => {
            const c = cfg[d];
            const b = best(d);
            return (
              <button
                key={d}
                type="button"
                role="radio"
                aria-checked={difficulty === d}
                onClick={() => setDifficulty(d)}
                className={cn(
                  "rounded-lg border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  difficulty === d ? "border-accent bg-accent/10" : "border-border hover:bg-muted"
                )}
              >
                <span className="block font-semibold">{DIFFICULTY_LABEL[d]}</span>
                <span className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{Math.min(c.count, pool.length)} questions</span>
                  <span className="flex items-center gap-1">
                    <Clock className="size-3" aria-hidden />
                    {c.minutes} min
                  </span>
                </span>
                <span className="mt-2 block text-xs leading-snug text-muted-foreground">{c.blurb}</span>
                {b >= 0 && (
                  <span className={cn("mt-2 block text-xs font-medium", b >= PASS_PCT ? "text-success" : "text-warn")}>
                    Best: {b}%
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {certifies && (
          <label className="mt-5 block max-w-sm space-y-1.5">
            <span className="text-sm font-medium">Your name (printed on the certificate)</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              autoComplete="name"
              placeholder="e.g. Ada Lovelace"
              className="h-10 w-full rounded-md border border-input bg-bg px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button size="lg" onClick={start} disabled={!canStart}>
            <Timer /> Start {DIFFICULTY_LABEL[difficulty].toLowerCase()} {certifies ? "exam" : "quiz"}
          </Button>
          {certifies && name.trim().length < 2 && (
            <span className="text-xs text-muted-foreground">Enter your name to start.</span>
          )}
          {mine.length > 0 && <span className="text-xs text-muted-foreground">{mine.length} previous attempt(s)</span>}
        </div>
      </section>
    );
  }

  // ---------- running ----------
  if (phase === "running") {
    const q = qs[cur];
    const low = remaining < 60;
    return (
      <section ref={topRef} className="not-prose my-10 scroll-mt-20 rounded-xl border-2 border-accent/30 bg-surface" aria-label="Quiz in progress">
        <div className="sticky top-14 z-10 flex flex-wrap items-center justify-between gap-3 rounded-t-xl border-b border-border bg-surface/95 px-5 py-3 backdrop-blur">
          <span className="text-sm font-semibold">
            {DIFFICULTY_LABEL[difficulty]} · Question {cur + 1}/{qs.length}
          </span>
          <span
            role="timer"
            aria-label={`Time remaining ${formatClock(remaining)}`}
            className={cn(
              "flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-sm font-semibold tabular-nums",
              low ? "animate-pulse bg-danger/10 text-danger" : "bg-muted"
            )}
          >
            <Clock className="size-4" aria-hidden /> {formatClock(remaining)}
          </span>
        </div>

        <div className="h-1 bg-muted" aria-hidden>
          <div className="h-full bg-accent transition-all" style={{ width: `${(answeredCount / qs.length) * 100}%` }} />
        </div>

        <div className="p-5">
          <QuestionCard
            key={q.id}
            q={q}
            selected={answers[q.id] ?? []}
            onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
            revealed={false}
          />

          <div className="mt-6 flex items-center justify-between gap-2">
            <Button variant="outline" onClick={() => setCur((c) => c - 1)} disabled={cur === 0}>
              <ChevronLeft /> Previous
            </Button>
            {cur < qs.length - 1 ? (
              <Button onClick={() => setCur((c) => c + 1)}>
                Next <ChevronRight />
              </Button>
            ) : (
              <Button
                onClick={() => {
                  const left = qs.length - answeredCount;
                  if (left === 0 || window.confirm(`${left} question(s) unanswered. Submit anyway?`)) submit();
                }}
              >
                <Flag /> Submit
              </Button>
            )}
          </div>

          <nav aria-label="Jump to question" className="mt-6 flex flex-wrap gap-1.5 border-t border-border pt-4">
            {qs.map((x, j) => (
              <button
                key={x.id}
                type="button"
                onClick={() => setCur(j)}
                aria-current={j === cur ? "step" : undefined}
                aria-label={`Question ${j + 1}${answers[x.id]?.length ? ", answered" : ""}`}
                className={cn(
                  "size-8 rounded-md border text-xs font-medium tabular-nums",
                  j === cur && "ring-2 ring-ring",
                  answers[x.id]?.length ? "border-accent bg-accent/15 text-accent" : "border-border text-muted-foreground"
                )}
              >
                {j + 1}
              </button>
            ))}
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto"
              onClick={() => {
                if (window.confirm("Submit now?")) submit();
              }}
            >
              Submit early
            </Button>
          </nav>
        </div>
      </section>
    );
  }

  // ---------- results ----------
  const r = result!;
  const passed = r.pct >= PASS_PCT;
  return (
    <section ref={topRef} className="not-prose my-10 scroll-mt-20 rounded-xl border-2 border-accent/30 bg-surface p-6" aria-label="Quiz results">
      <div className="flex flex-wrap items-center gap-5">
        <div
          className={cn(
            "grid size-24 shrink-0 place-items-center rounded-full border-4 text-2xl font-bold tabular-nums",
            passed ? "border-success text-success" : "border-warn text-warn"
          )}
        >
          {r.pct}%
        </div>
        <div className="space-y-1">
          <p className="text-lg font-semibold">
            {passed ? "Passed" : "Not yet"}: {r.correct}/{r.total} correct
          </p>
          <p className="text-sm text-muted-foreground">
            {DIFFICULTY_LABEL[r.difficulty]} · {formatClock(r.durationSec)} taken · pass mark {PASS_PCT}%
          </p>
          {!passed && (
            <p className="text-sm text-muted-foreground">
              Review the explanations below, re-read the chunks you missed, then retake. You get a fresh set of questions.
            </p>
          )}
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        {r.certId && (
          <Button asChild>
            <Link href={`/certificate?id=${encodeURIComponent(r.id)}`}>
              <Award /> View certificate
            </Link>
          </Button>
        )}
        <Button variant={r.certId ? "outline" : "default"} onClick={start}>
          <RotateCcw /> Retake ({DIFFICULTY_LABEL[difficulty]})
        </Button>
        <Button variant="outline" onClick={() => setPhase("setup")}>
          Change difficulty
        </Button>
      </div>

      <h4 className="mt-8 mb-4 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Review</h4>
      <ol className="space-y-6">
        {qs.map((q, j) => (
          <li key={q.id} className="rounded-lg border border-border p-4">
            <QuestionCard q={q} index={j} selected={answers[q.id] ?? []} onChange={() => {}} revealed />
          </li>
        ))}
      </ol>
    </section>
  );
}
