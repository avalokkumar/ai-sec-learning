"use client";

import { useEffect, useRef, useState, useId } from "react";
import { useTheme } from "next-themes";
import { renderMermaid } from "@/lib/mermaid";

/**
 * Renders a standalone mermaid diagram (domain/milestone maps, dependency graphs).
 * For diagrams embedded in note HTML use NoteContent instead.
 */
export function MermaidView({ source, className }: { source: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const id = useId().replace(/:/g, "");
  const [err, setErr] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const svg = await renderMermaid(`map-${id}-${dark ? "d" : "l"}`, source, dark);
        if (!cancelled && ref.current) ref.current.innerHTML = svg;
      } catch {
        if (!cancelled) setErr(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [source, dark, id]);

  if (err) {
    return (
      <pre className="overflow-x-auto rounded-lg border border-border bg-surface p-4 text-xs text-muted-foreground">
        {source}
      </pre>
    );
  }
  return (
    <div
      ref={ref}
      className={
        "mermaid-map flex justify-center overflow-x-auto rounded-lg border border-border bg-surface p-4 [&_svg]:h-auto [&_svg]:max-w-full " +
        (className ?? "")
      }
      role="img"
      aria-label="Diagram"
    />
  );
}
