"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Award } from "lucide-react";
import { useProgress } from "@/store/progress";
import { DIFFICULTY_LABEL, PASS_PCT } from "@/lib/quiz";
import { DOMAIN_META, cn } from "@/lib/utils";

type T = { slug: string; title: string; domain: string };

export function ProgressDashboard({ topics }: { topics: T[] }) {
  const { completed, attempts, leitner } = useProgress();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  const domains = Array.from(new Set(topics.map((t) => t.domain)));
  const done = topics.filter((t) => completed[t.slug]).length;
  const certs = attempts.filter((a) => a.certId);
  const boxCounts = [1, 2, 3].map((b) => Object.values(leitner).filter((c) => c.box === b).length);

  return (
    <div className="space-y-10">
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          { v: `${done}/${topics.length}`, l: "topics complete" },
          { v: attempts.length, l: "quiz attempts" },
          { v: certs.length, l: "certificates" },
          { v: boxCounts.join(" · "), l: "cards in box 1 · 2 · 3" },
        ].map((s) => (
          <div key={s.l} className="rounded-lg border border-border bg-surface p-4">
            <p className="text-2xl font-bold tabular-nums">{s.v}</p>
            <p className="text-sm text-muted-foreground">{s.l}</p>
          </div>
        ))}
      </div>

      <section aria-labelledby="by-domain">
        <h2 id="by-domain" className="mb-3 text-lg font-semibold">By domain</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {domains.map((d) => {
            const ts = topics.filter((t) => t.domain === d);
            const n = ts.filter((t) => completed[t.slug]).length;
            return (
              <li key={d} className="rounded-lg border border-border bg-surface p-4">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium">{DOMAIN_META[d]?.label ?? d}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {n}/{ts.length}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={n} aria-valuemax={ts.length}>
                  <div className="h-full bg-accent" style={{ width: `${(n / ts.length) * 100}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {certs.length > 0 && (
        <section aria-labelledby="certs">
          <h2 id="certs" className="mb-3 text-lg font-semibold">Certificates</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {certs.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/certificate?id=${encodeURIComponent(c.id)}`}
                  className="flex items-center gap-3 rounded-lg border border-success/40 bg-success/5 p-4 hover:bg-success/10"
                >
                  <Award className="size-6 text-success" aria-hidden />
                  <span className="text-sm">
                    <strong>{c.title}</strong> · {DIFFICULTY_LABEL[c.difficulty]} · {c.pct}%
                    <span className="block font-mono text-xs text-muted-foreground">{c.certId}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="history">
        <h2 id="history" className="mb-3 text-lg font-semibold">Quiz history</h2>
        {attempts.length === 0 ? (
          <p className="text-sm text-muted-foreground">No attempts yet. Every topic ends with a timed final quiz.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="px-3 py-2 font-medium">When</th>
                  <th className="px-3 py-2 font-medium">Quiz</th>
                  <th className="px-3 py-2 font-medium">Level</th>
                  <th className="px-3 py-2 text-right font-medium">Score</th>
                </tr>
              </thead>
              <tbody>
                {attempts.slice(0, 50).map((a) => (
                  <tr key={a.id} className="border-t border-border">
                    <td className="px-3 py-2 text-muted-foreground">{new Date(a.at).toLocaleString()}</td>
                    <td className="px-3 py-2">
                      <Link
                        href={a.kind === "domain" ? `/exam/${a.target}` : `/learn/${topics.find((t) => t.slug === a.target)?.domain}/${a.target}`}
                        className="hover:text-accent"
                      >
                        {a.title}
                      </Link>
                      <span className="ml-2 text-xs text-muted-foreground">{a.kind === "domain" ? "exam" : "final"}</span>
                    </td>
                    <td className="px-3 py-2">{DIFFICULTY_LABEL[a.difficulty]}</td>
                    <td className={cn("px-3 py-2 text-right font-medium tabular-nums", a.pct >= PASS_PCT ? "text-success" : "text-warn")}>
                      {a.pct}% ({a.correct}/{a.total})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
