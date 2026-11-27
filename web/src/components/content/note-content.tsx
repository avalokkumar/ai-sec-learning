"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useTheme } from "next-themes";
import { renderMermaid } from "@/lib/mermaid";
import type { Topic } from "@/types/content";
import { InlineCheck } from "@/components/learn/inline-check";
import { FlashcardDeck } from "@/components/learn/flashcard-deck";
import { StepAnimator } from "@/components/learn/step-animator";
import { QuizRunner } from "@/components/learn/quiz-runner";

export type LessonBlocks = Pick<Topic, "slug" | "title" | "checks" | "pool" | "flashcards" | "animations">;

/**
 * Renders pre-built note HTML (from the content pipeline) and progressively enhances it:
 *  - renders mermaid diagrams (theme-aware, cached)
 *  - adds copy buttons to code blocks
 *  - mounts learning blocks (checks, flashcards, animations, final quiz) into their placeholders
 * Content is verbatim from the pipeline — this only decorates the DOM.
 */
export function NoteContent({ html, blocks }: { html: string; blocks?: LessonBlocks }) {
  const ref = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  const [mounts, setMounts] = useState<{ el: Element; node: ReactNode }[]>([]);
  const hasFinalSlot = html.includes('class="lb-final"');
  // Stable identity matters: the app-router React compares this prop by reference and would
  // otherwise reset innerHTML on every re-render, wiping mermaid SVGs, copy buttons and portals.
  const inner = useMemo(() => ({ __html: html }), [html]);

  useEffect(() => {
    const root = ref.current;
    if (!root || !blocks) return;
    const next: { el: Element; node: ReactNode }[] = [];
    root.querySelectorAll(".lb-check[data-id]").forEach((el) => {
      const qs = blocks.checks[el.getAttribute("data-id")!];
      if (qs) next.push({ el, node: <InlineCheck questions={qs} /> });
    });
    root.querySelectorAll(".lb-anim[data-id]").forEach((el) => {
      const a = blocks.animations[el.getAttribute("data-id")!];
      if (a) next.push({ el, node: <StepAnimator anim={a} /> });
    });
    root.querySelectorAll(".lb-flashcards").forEach((el, i) => {
      // all decks show the topic's full card set once; extra placeholders stay empty
      if (i === 0) next.push({ el, node: <FlashcardDeck cards={blocks.flashcards} /> });
    });
    const finals = root.querySelectorAll(".lb-final");
    if (finals[0]) next.push({ el: finals[0], node: finalQuiz(blocks) });
    setMounts(next);
  }, [html, blocks]);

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

  return (
    <>
      <div ref={ref} className="prose-note max-w-reading" dangerouslySetInnerHTML={inner} />
      {mounts.map((m, i) => createPortal(m.node, m.el, `lb-${i}`))}
      {/* notes without an explicit ```quiz final slot still get the final quiz at the end */}
      {blocks && !hasFinalSlot && blocks.pool.length > 0 && <div className="max-w-reading">{finalQuiz(blocks)}</div>}
    </>
  );
}

function finalQuiz(b: LessonBlocks) {
  return <QuizRunner kind="topic" target={b.slug} title={b.title} pool={b.pool} />;
}
