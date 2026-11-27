import { LEVEL_ORDER } from "@/lib/utils";

/**
 * Content `level` strings are noisy (e.g. "Intermediate (`learning_plan.md` L226)"
 * or "Intermediate→Advanced"). Reduce to the canonical base level so badges tint
 * consistently via `levelBadgeClass`.
 */
export function canonicalLevel(raw: string): string {
  for (const lvl of LEVEL_ORDER) {
    if (raw.includes(lvl)) return lvl;
  }
  const first = raw.split(/[^A-Za-z]+/).find(Boolean);
  return first ?? raw;
}
