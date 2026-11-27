"use client";

import { SearchPalette } from "@/components/search/search-palette";

/**
 * Global mount point for the command palette. Render this once, high in the
 * tree (e.g. in the root layout, just inside the theme provider). It has no
 * visible footprint until opened via useUI().setSearchOpen(true) — the AppShell
 * already wires ⌘/Ctrl-K and the top-bar search button to that store.
 */
export function GlobalSearch() {
  return <SearchPalette />;
}
