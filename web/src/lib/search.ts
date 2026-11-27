import { Index } from "flexsearch";
import type { SearchDoc } from "@/types/content";

export type { SearchDoc };
export type SearchType = SearchDoc["type"];

/**
 * Lazy, module-scoped search over /search-index.json (~971 docs).
 *
 * Two FlexSearch indexes are built once and cached for the lifetime of the
 * page: one over titles (+ domain) for high-signal matches, one over body
 * text for recall. Results merge title-first, then body, de-duplicated.
 * Shared by the command palette and the /search results page.
 */

let loadPromise: Promise<void> | null = null;
let docsById = new Map<string, SearchDoc>();
let titleIndex: Index | null = null;
let bodyIndex: Index | null = null;

/** Fetch + build the index once. Safe to call on every open — it caches. */
export function ensureSearchIndex(): Promise<void> {
  if (loadPromise) return loadPromise;
  loadPromise = (async () => {
    const res = await fetch("/search-index.json");
    if (!res.ok) throw new Error(`Failed to load search index (${res.status})`);
    const docs = (await res.json()) as SearchDoc[];

    const tIdx = new Index({ tokenize: "forward", cache: true });
    const bIdx = new Index({ tokenize: "forward", cache: true });
    const map = new Map<string, SearchDoc>();

    for (const doc of docs) {
      map.set(doc.id, doc);
      tIdx.add(doc.id, `${doc.title} ${doc.domain ?? ""}`);
      bIdx.add(doc.id, doc.text);
    }

    docsById = map;
    titleIndex = tIdx;
    bodyIndex = bIdx;
  })();
  return loadPromise;
}

/** Whether the index has finished building. */
export function isSearchReady(): boolean {
  return titleIndex !== null && bodyIndex !== null;
}

/** Run a query. Returns ranked, de-duplicated docs (title matches first). */
export function runSearch(query: string, limit = 40): SearchDoc[] {
  const q = query.trim();
  if (!q || !titleIndex || !bodyIndex) return [];

  const seen = new Set<string>();
  const out: SearchDoc[] = [];

  const collect = (ids: Array<string | number>) => {
    for (const id of ids) {
      if (out.length >= limit) break;
      const key = String(id);
      if (seen.has(key)) continue;
      const doc = docsById.get(key);
      if (!doc) continue;
      seen.add(key);
      out.push(doc);
    }
  };

  collect(titleIndex.search(q, { limit }) as Array<string | number>);
  if (out.length < limit) {
    collect(bodyIndex.search(q, { limit }) as Array<string | number>);
  }
  return out;
}

export const TYPE_ORDER: SearchType[] = ["topic", "section", "domain", "milestone"];

export const TYPE_LABEL: Record<SearchType, string> = {
  topic: "Topics",
  section: "Sections",
  domain: "Domains",
  milestone: "Milestones",
};

export interface SearchGroup {
  type: SearchType;
  label: string;
  docs: SearchDoc[];
}

/** Group results by type in a stable display order. */
export function groupByType(docs: SearchDoc[]): SearchGroup[] {
  const groups = new Map<SearchType, SearchDoc[]>();
  for (const doc of docs) {
    const arr = groups.get(doc.type);
    if (arr) arr.push(doc);
    else groups.set(doc.type, [doc]);
  }
  return TYPE_ORDER.filter((t) => groups.has(t)).map((t) => ({
    type: t,
    label: TYPE_LABEL[t],
    docs: groups.get(t)!,
  }));
}

/** A short, plain-text snippet for a doc (used under section/topic results). */
export function snippet(doc: SearchDoc, max = 140): string {
  const text = doc.text.replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}
