/**
 * Leitner system (learning guide): Box 1 daily, Box 2 every 3 days, Box 3 weekly.
 * Correct → move forward one box. Incorrect → back to Box 1.
 * A card with no record is new: Box 1, due now.
 */
export type Box = 1 | 2 | 3;
export interface LeitnerCard {
  box: Box;
  due: number; // epoch ms
}

const DAY = 86_400_000;
export const BOX_INTERVAL_DAYS: Record<Box, number> = { 1: 1, 2: 3, 3: 7 };

export function nextLeitner(card: LeitnerCard | undefined, correct: boolean, now: number): LeitnerCard {
  const box: Box = correct ? (Math.min((card?.box ?? 1) + 1, 3) as Box) : 1;
  return { box, due: now + BOX_INTERVAL_DAYS[box] * DAY };
}

export function isDue(card: LeitnerCard | undefined, now: number): boolean {
  return !card || card.due <= now;
}
