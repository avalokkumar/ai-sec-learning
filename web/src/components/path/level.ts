import { LEVEL_ORDER } from "@/lib/utils";

/**
 * Topic-meta `level` strings can carry provenance noise
 * (e.g. "Intermediate (`learning_plan.md` L226; revisited Advanced in W24)").
 * Normalise to the canonical level word for badge display/classing.
 */
export function normalizeLevel(level: string): string {
  const match = LEVEL_ORDER.find((l) => level.startsWith(l));
  return match ?? level.split(/[\s(]/)[0] ?? level;
}
