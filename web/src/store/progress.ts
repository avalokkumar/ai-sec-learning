"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Difficulty } from "@/types/content";
import { nextLeitner, type LeitnerCard } from "@/lib/leitner";

export interface Attempt {
  id: string;
  kind: "topic" | "domain";
  target: string; // topic slug or domain slug
  title: string;
  difficulty: Difficulty;
  correct: number;
  total: number;
  pct: number;
  durationSec: number;
  at: string; // ISO
  name?: string;
  /** set only for passed domain exams */
  certId?: string;
}

interface ProgressState {
  completed: Record<string, string>; // slug -> ISO date
  attempts: Attempt[];
  leitner: Record<string, LeitnerCard>; // flashcard id -> box/due
  toggleComplete: (slug: string) => void;
  addAttempt: (a: Attempt) => void;
  reviewCard: (id: string, correct: boolean) => void;
}

/** Browser-only persistence (static site, no backend). */
export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      completed: {},
      attempts: [],
      leitner: {},
      toggleComplete: (slug) =>
        set((s) => {
          const completed = { ...s.completed };
          if (completed[slug]) delete completed[slug];
          else completed[slug] = new Date().toISOString();
          return { completed };
        }),
      addAttempt: (a) => set((s) => ({ attempts: [a, ...s.attempts].slice(0, 500) })),
      reviewCard: (id, correct) =>
        set((s) => ({ leitner: { ...s.leitner, [id]: nextLeitner(s.leitner[id], correct, Date.now()) } })),
    }),
    { name: "learn-progress" }
  )
);
