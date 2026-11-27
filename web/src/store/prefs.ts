"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/** Reading-font options for lesson articles. System-safe stacks — no downloads. */
export const READING_FONTS = {
  geist: { label: "Default (Geist)", stack: "var(--font-geist-sans), system-ui, sans-serif" },
  sans: { label: "Sans (system)", stack: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif" },
  serif: { label: "Serif (reading)", stack: "Georgia, Cambria, 'Times New Roman', serif" },
  mono: { label: "Mono", stack: "var(--font-geist-mono), ui-monospace, monospace" },
} as const;

export type ReadingFont = keyof typeof READING_FONTS;

interface PrefsState {
  readingFont: ReadingFont;
  setReadingFont: (f: ReadingFont) => void;
}

export const usePrefs = create<PrefsState>()(
  persist(
    (set) => ({
      readingFont: "geist",
      setReadingFont: (readingFont) => set({ readingFont }),
    }),
    { name: "learn-prefs" }
  )
);
