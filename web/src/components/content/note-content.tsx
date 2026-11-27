"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { renderMermaid } from "@/lib/mermaid";

/**
 * Renders pre-built note HTML (from the content pipeline) and progressively enhances it:
 *  - renders mermaid diagrams (theme-aware, cached)
 *  - adds copy buttons to code blocks
 * Content is verbatim from the pipeline — this only decorates the DOM.
 */
export function NoteContent({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  // Mermaid render (re-runs on theme change).
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let cancelled = false;
    const nodes = Array.from(root.querySelectorAll<HTMLElement>(".mermaid-diagram[data-mermaid]"));
    nodes.forEach(async (node, i) => {
      const b64 = node.getAttribute("data-mermaid");
      if (!b64) return;
      let src: string;
      try {
        src = decodeURIComponent(escape(window.atob(b64)));
      } catch {
        src = window.atob(b64);
      }
      try {
        const svg = await renderMermaid(`mmd-${i}-${dark ? "d" : "l"}`, src, dark);
        if (!cancelled) node.innerHTML = svg;
      } catch {
        if (!cancelled)
          node.innerHTML = `<pre class="text-xs text-danger">Diagram failed to render.\n\n${src.replace(/</g, "&lt;")}</pre>`;
      }
    });
    return () => {
      cancelled = true;
    };
  }, [html, dark]);

  // Copy buttons on code blocks (run once per html).
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const pres = Array.from(root.querySelectorAll("pre"));
    const cleanups: (() => void)[] = [];
    pres.forEach((pre) => {
      if (pre.querySelector(".copy-btn")) return;
      pre.classList.add("relative", "group");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className =
        "copy-btn absolute right-2 top-2 rounded-md border border-border bg-surface px-2 py-1 text-xs text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100";
      btn.textContent = "Copy";
      btn.setAttribute("aria-label", "Copy code");
      const onClick = async () => {
        const code = pre.querySelector("code")?.textContent ?? pre.textContent ?? "";
        try {
          await navigator.clipboard.writeText(code);
          btn.textContent = "Copied";
          setTimeout(() => (btn.textContent = "Copy"), 1500);
        } catch {
          btn.textContent = "Failed";
        }
      };
      btn.addEventListener("click", onClick);
      pre.appendChild(btn);
      cleanups.push(() => btn.removeEventListener("click", onClick));
    });
    return () => cleanups.forEach((c) => c());
  }, [html]);

  return <div ref={ref} className="prose-note max-w-reading" dangerouslySetInnerHTML={{ __html: html }} />;
}
