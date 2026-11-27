"use client";

import { useMemo, useState } from "react";
import { Shuffle } from "lucide-react";
import type { Difficulty } from "@/types/content";
import { Button } from "@/components/ui/button";
import { useAllQuestions } from "@/lib/learn-data";
import { DIFFICULTIES, DIFFICULTY_LABEL, rng, shuffle, shuffleOptions } from "@/lib/quiz";
import { DOMAIN_META } from "@/lib/utils";
import { InlineCheck } from "./inline-check";

const SET = 10;
const selectCls = "h-9 rounded-md border border-input bg-surface px-2 text-sm";

/** Untimed practice: filter the whole question bank, answer a set of 10 with instant feedback. */
export function PracticeBoard() {
  const all = useAllQuestions();
  const [domain, setDomain] = useState("all");
  const [topic, setTopic] = useState("all");
  const [difficulty, setDifficulty] = useState<Difficulty | "all">("all");
  const [seed, setSeed] = useState(1);

  const domains = useMemo(() => Array.from(new Set((all ?? []).map((q) => q.domain))), [all]);
  const topics = useMemo(
    () =>
      Array.from(
        new Map((all ?? []).filter((q) => domain === "all" || q.domain === domain).map((q) => [q.topicSlug, q.topicTitle]))
      ),
    [all, domain]
  );
  const filtered = (all ?? []).filter(
    (q) =>
      (domain === "all" || q.domain === domain) &&
      (topic === "all" || q.topicSlug === topic) &&
      (difficulty === "all" || q.difficulty === difficulty)
  );
  const set = useMemo(() => {
    const r = rng(seed);
    return shuffle(filtered, r)
      .slice(0, SET)
      .map((q) => shuffleOptions(q, r));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed, all, domain, topic, difficulty]);

  if (!all) return <p className="text-sm text-muted-foreground">Loading question bank…</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="space-y-1 text-xs font-medium text-muted-foreground">
          <span className="block">Domain</span>
          <select
            className={selectCls}
            value={domain}
            onChange={(e) => {
              setDomain(e.target.value);
              setTopic("all");
            }}
          >
            <option value="all">All domains</option>
            {domains.map((d) => (
              <option key={d} value={d}>
                {DOMAIN_META[d]?.label ?? d}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs font-medium text-muted-foreground">
          <span className="block">Topic</span>
          <select className={selectCls} value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="all">All topics</option>
            {topics.map(([slug, title]) => (
              <option key={slug} value={slug}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-xs font-medium text-muted-foreground">
          <span className="block">Difficulty</span>
          <select className={selectCls} value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty | "all")}>
            <option value="all">Any</option>
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {DIFFICULTY_LABEL[d]}
              </option>
            ))}
          </select>
        </label>
        <Button variant="outline" onClick={() => setSeed((s) => s + 1)}>
          <Shuffle /> New set
        </Button>
        <span className="ml-auto text-sm text-muted-foreground">{filtered.length} matching questions</span>
      </div>

      {set.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">
          No questions match these filters.
        </p>
      ) : (
        <InlineCheck key={`${seed}-${domain}-${topic}-${difficulty}`} questions={set} />
      )}
    </div>
  );
}
