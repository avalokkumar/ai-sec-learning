/** Self-check for quiz + Leitner logic. Run: pnpm check:quiz */
import assert from "node:assert/strict";
import { drawQuiz, isCorrect, scoreQuiz, shuffleOptions, rng } from "../src/lib/quiz";
import { nextLeitner, isDue } from "../src/lib/leitner";
import type { Question } from "../src/types/content";

const mk = (id: string, difficulty: Question["difficulty"], answer = [0], type: Question["type"] = "single"): Question => ({
  id,
  type,
  difficulty,
  q: id,
  options: ["a", "b", "c", "d"],
  answer,
  explain: "",
});

const pool = [
  ...Array.from({ length: 3 }, (_, i) => mk(`e${i}`, "easy")),
  ...Array.from({ length: 4 }, (_, i) => mk(`m${i}`, "medium")),
  ...Array.from({ length: 5 }, (_, i) => mk(`h${i}`, "hard")),
];

// Target difficulty first, then neighbours; never duplicates; caps at pool size.
const hard = drawQuiz(pool, "hard", 7, 1);
assert.equal(hard.length, 7);
assert.equal(hard.filter((q) => q.difficulty === "hard").length, 5);
assert.equal(hard.filter((q) => q.difficulty === "medium").length, 2);
assert.equal(new Set(hard.map((q) => q.id)).size, 7);
assert.equal(drawQuiz(pool, "easy", 99, 2).length, pool.length);
// Same seed → same draw (retake with new seed differs).
assert.deepEqual(drawQuiz(pool, "medium", 5, 42), drawQuiz(pool, "medium", 5, 42));

// Option shuffle keeps the right answer pointing at the same text.
const multi = mk("x", "easy", [1, 3], "multi");
const sh = shuffleOptions(multi, rng(7));
assert.deepEqual(sh.answer.map((i) => sh.options[i]).sort(), ["b", "d"]);

// Scoring: multi needs the exact set.
assert.ok(isCorrect(multi, [3, 1]));
assert.ok(!isCorrect(multi, [1]));
assert.ok(!isCorrect(multi, [1, 2, 3]));
assert.deepEqual(scoreQuiz([multi, mk("y", "easy")], { x: [1, 3], y: [2] }), { correct: 1, total: 2, pct: 50 });

// Leitner: forward on correct (cap at 3), back to 1 on wrong; new cards are due.
const now = 0;
const c1 = nextLeitner(undefined, true, now);
assert.equal(c1.box, 2);
assert.equal(nextLeitner(nextLeitner(c1, true, now), true, now).box, 3);
assert.equal(nextLeitner({ box: 3, due: 0 }, false, now).box, 1);
assert.ok(isDue(undefined, now));
assert.ok(!isDue(c1, now));

console.log("quiz + leitner checks passed");
