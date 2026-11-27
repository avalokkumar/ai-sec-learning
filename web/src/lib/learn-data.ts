"use client";

import { useEffect, useState } from "react";
import type { TaggedFlashcard, TaggedQuestion } from "@/types/content";

const cache = new Map<string, Promise<unknown>>();

function useJson<T>(url: string): T[] | null {
  const [data, setData] = useState<T[] | null>(null);
  useEffect(() => {
    let live = true;
    if (!cache.has(url)) cache.set(url, fetch(url).then((r) => (r.ok ? r.json() : [])));
    (cache.get(url) as Promise<T[]>).then((d) => live && setData(d)).catch(() => live && setData([]));
    return () => {
      live = false;
    };
  }, [url]);
  return data;
}

export const useAllQuestions = () => useJson<TaggedQuestion>("/learn-questions.json");
export const useAllFlashcards = () => useJson<TaggedFlashcard>("/learn-flashcards.json");
