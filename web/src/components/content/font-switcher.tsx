"use client";

import { useEffect } from "react";
import { Type } from "lucide-react";
import { READING_FONTS, usePrefs, type ReadingFont } from "@/store/prefs";

/**
 * Reading-font dropdown for lesson articles. Sets the `--reading-font` CSS var on the
 * document root; `.prose-note` consumes it, so the whole article body re-fonts at once.
 * Choice persists via the prefs store (localStorage).
 */
export function FontSwitcher() {
  const readingFont = usePrefs((s) => s.readingFont);
  const setReadingFont = usePrefs((s) => s.setReadingFont);

  useEffect(() => {
    document.documentElement.style.setProperty("--reading-font", READING_FONTS[readingFont].stack);
  }, [readingFont]);

  return (
    <label className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 h-8 text-sm text-muted-foreground focus-within:ring-2 focus-within:ring-ring">
      <Type className="size-4 shrink-0" aria-hidden />
      <span className="sr-only">Reading font</span>
      <select
        aria-label="Reading font"
        value={readingFont}
        onChange={(e) => setReadingFont(e.target.value as ReadingFont)}
        className="cursor-pointer bg-transparent pr-1 text-fg outline-none"
      >
        {(Object.keys(READING_FONTS) as ReadingFont[]).map((k) => (
          <option key={k} value={k} className="bg-surface text-fg">
            {READING_FONTS[k].label}
          </option>
        ))}
      </select>
    </label>
  );
}
