"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { Section } from "@/types/content";

/**
 * Sticky "On this page" table of contents with IntersectionObserver scroll-spy.
 * Sections are rendered flat with depth-3 entries visually nested under depth-2.
 * Clicking scrolls to the heading anchor (ids already exist in the note HTML).
 */
export function TableOfContents({ sections, className }: { sections: Section[]; className?: string }) {
  const [activeId, setActiveId] = useState<string>("");
  // Track visible headings across observer callbacks so the topmost wins.
  const visible = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (sections.length === 0) return;
    const ids = sections.map((s) => s.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.current.add(entry.target.id);
          else visible.current.delete(entry.target.id);
        }
        // Pick the first heading (in document order) currently visible.
        const first = ids.find((id) => visible.current.has(id));
        if (first) {
          setActiveId(first);
        } else {
          // Nothing intersecting the top band — keep the last heading above the fold.
          const scrolled = elements.filter((el) => el.getBoundingClientRect().top < 120);
          if (scrolled.length) setActiveId(scrolled[scrolled.length - 1].id);
        }
      },
      // Top band of the viewport so the active item tracks the reading position.
      { rootMargin: "-80px 0px -70% 0px", threshold: [0, 1] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    // Update the URL hash without a jump so it's shareable.
    history.replaceState(null, "", `#${id}`);
    setActiveId(id);
  };

  if (sections.length === 0) return null;

  return (
    <nav aria-label="On this page" className={cn("text-sm", className)}>
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">On this page</p>
      <ul className="space-y-1 border-l border-border">
        {sections.map((s) => {
          const active = activeId === s.id;
          return (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                onClick={(e) => handleClick(e, s.id)}
                aria-current={active ? "location" : undefined}
                className={cn(
                  "-ml-px block border-l-2 py-1 leading-snug transition-colors",
                  s.depth >= 3 ? "pl-6 text-[0.8125rem]" : "pl-3",
                  active
                    ? "border-accent font-medium text-accent"
                    : "border-transparent text-muted-foreground hover:border-border hover:text-fg"
                )}
              >
                {s.title}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
