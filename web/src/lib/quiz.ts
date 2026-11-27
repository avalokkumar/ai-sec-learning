import type { Difficulty, Question } from "@/types/content";

export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

export const DIFFICULTY_LABEL: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };

/** Final-quiz shape per difficulty. Topic finals vs. the larger domain exam. */
export const QUIZ_CONFIG = {
  topic: {
    easy: { count: 10, minutes: 10, blurb: "Recall-focused. Definitions and core facts." },
    medium: { count: 15, minutes: 15, blurb: "Mixed recall and application." },
    hard: { count: 20, minutes: 20, blurb: "Scenario-heavy. Reasoning under constraints." },
  },
  domain: {
    easy: { count: 20, minutes: 20, blurb: "Recall across every topic in the domain." },
    medium: { count: 30, minutes: 35, blurb: "Mixed recall and application across the domain." },
    hard: { count: 40, minutes: 50, blurb: "Scenario-heavy, cross-topic reasoning." },
  },
} as const satisfies Record<"topic" | "domain", Record<Difficulty, { count: number; minutes: number; blurb: string }>>;

export const PASS_PCT = 80;

/** Order in which to fill a quiz when the target difficulty runs short. */
const FILL_ORDER: Record<Difficulty, Difficulty[]> = {
  easy: ["easy", "medium", "hard"],
  medium: ["medium", "hard", "easy"],
  hard: ["hard", "medium", "easy"],
};

/** Mulberry32 — small seeded PRNG so a draw is reproducible from its seed. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a string hash → seed, for stable per-question shuffles. */
export function seedOf(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

export function shuffle<T>(xs: readonly T[], rand: () => number): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Shuffle option order (not for true/false) and remap answer indexes to match. */
export function shuffleOptions(q: Question, rand: () => number): Question {
  if (q.type === "truefalse") return q;
  const order = shuffle(
    q.options.map((_, i) => i),
    rand
  );
  return {
    ...q,
    options: order.map((i) => q.options[i]),
    answer: q.answer.map((a) => order.indexOf(a)).sort((x, y) => x - y),
  };
}

/**
 * Draw `count` questions: target difficulty first, then neighbours (FILL_ORDER).
 * ponytail: domain exams draw randomly across the pooled topics with no per-topic quota;
 * add stratified sampling by topic if one topic starts dominating draws.
 */
export function drawQuiz(pool: Question[], difficulty: Difficulty, count: number, seed: number): Question[] {
  const rand = rng(seed);
  const picked: Question[] = [];
  for (const d of FILL_ORDER[difficulty]) {
    if (picked.length >= count) break;
    const bucket = shuffle(
      pool.filter((q) => q.difficulty === d),
      rand
    );
    picked.push(...bucket.slice(0, count - picked.length));
  }
  return shuffle(picked, rand).map((q) => shuffleOptions(q, rand));
}

export function isCorrect(q: Question, selected: number[]): boolean {
  if (selected.length !== q.answer.length) return false;
  const s = [...selected].sort((a, b) => a - b);
  return s.every((v, i) => v === q.answer[i]);
}

export function scoreQuiz(qs: Question[], answers: Record<string, number[]>) {
  const correct = qs.filter((q) => isCorrect(q, answers[q.id] ?? [])).length;
  const total = qs.length;
  return { correct, total, pct: total ? Math.round((correct / total) * 100) : 0 };
}

export function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Short, human-checkable certificate id: DOMAIN-DIFF-YYYYMMDD-XXXX. */
export function makeCertId(domain: string, difficulty: Difficulty, at: Date, seed: number): string {
  const ymd = at.toISOString().slice(0, 10).replace(/-/g, "");
  const tail = Math.floor(rng(seed)() * 36 ** 4)
    .toString(36)
    .toUpperCase()
    .padStart(4, "0");
  return `${domain.slice(0, 4).toUpperCase()}-${difficulty[0].toUpperCase()}-${ymd}-${tail}`;
}
