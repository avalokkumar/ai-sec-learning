"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import type { Animation } from "@/types/content";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Step animator. Pure render of `t` (0..steps.length): step i = floor(t), the token travels
 * from→to during the first TRAVEL of each step, then holds while the narration is read.
 * Same t → same frame, so scrubbing, stepping and playback all agree (cf. what_happen_when's seek(t)).
 */
const STEP_SEC = 2.6;
const TRAVEL = 0.55;
const W = 20; // node box size in viewBox units
const H = 9;
const VB_H = 64;

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

export function StepAnimator({ anim }: { anim: Animation }) {
  const n = anim.steps.length;
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const reduced = useRef(false);
  const last = useRef<number | null>(null);
  const arrowId = `arrow-${useId().replace(/:/g, "")}`;

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = (now: number) => {
      const dt = last.current == null ? 0 : (now - last.current) / 1000;
      last.current = now;
      setT((prev) => {
        let next = prev + (dt * speed) / STEP_SEC;
        // reduced motion: skip the travel tween, jump straight to "arrived"
        if (reduced.current && next % 1 < TRAVEL) next = Math.floor(next) + TRAVEL;
        if (next >= n) {
          setPlaying(false);
          return n;
        }
        return next;
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      last.current = null;
    };
  }, [playing, speed, n]);

  const i = Math.min(Math.floor(t), n - 1);
  const p = t >= n ? 1 : Math.min(1, (t - i) / TRAVEL);
  const step = anim.steps[i];
  const node = (id: string) => anim.nodes.find((x) => x.id === id)!;
  const pos = (id: string) => {
    const nd = node(id);
    // map 0..100 into the area where a whole node box fits
    return { x: W / 2 + (nd.x / 100) * (100 - W), y: H / 2 + 1 + (nd.y / 100) * (VB_H - H - 2) };
  };

  /** Offset an edge sideways so request/response on the same pair don't overlap. */
  const edge = (from: string, to: string) => {
    const a = pos(from);
    const b = pos(to);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const off = from < to ? 1.4 : -1.4;
    const ox = (-dy / len) * off;
    const oy = (dx / len) * off;
    return { x1: a.x + ox, y1: a.y + oy, x2: b.x + ox, y2: b.y + oy };
  };

  const go = useCallback((k: number) => {
    setPlaying(false);
    setT(Math.max(0, Math.min(n - 1, k)) + TRAVEL);
  }, [n]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === " ") {
      e.preventDefault();
      setPlaying((x) => !x);
    } else if (e.key === "ArrowRight") go(i + 1);
    else if (e.key === "ArrowLeft") go(i - 1);
  };

  const e = edge(step.from, step.to);
  const k = ease(p);
  const tok = { x: e.x1 + (e.x2 - e.x1) * k, y: e.y1 + (e.y2 - e.y1) * k };
  const active = new Set([step.from, step.to]);

  return (
    <figure
      className="not-prose my-8 overflow-hidden rounded-lg border border-border bg-surface"
      aria-label={`Animation: ${anim.title}`}
    >
      <figcaption className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5 text-sm font-semibold">
        <span>{anim.title}</span>
        <span className="font-mono text-xs font-normal text-muted-foreground">
          step {i + 1}/{n}
        </span>
      </figcaption>

      <div tabIndex={0} onKeyDown={onKey} className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
        <svg viewBox={`0 0 100 ${VB_H}`} className="block w-full" role="img" aria-label={step.narration}>
          <defs>
            <marker id={arrowId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto">
              <path d="M0,0 L10,5 L0,10 z" className="fill-muted-foreground" />
            </marker>
          </defs>

          {/* completed steps */}
          {anim.steps.slice(0, i).map((s, j) => {
            const ed = edge(s.from, s.to);
            return (
              <line key={j} {...ed} className="stroke-muted-foreground/35" strokeWidth={0.35} markerEnd={`url(#${arrowId})`} />
            );
          })}

          {/* current step: line draws in behind the token */}
          <line x1={e.x1} y1={e.y1} x2={tok.x} y2={tok.y} className="stroke-accent" strokeWidth={0.6} />
          {p >= 1 && <line {...e} className="stroke-accent" strokeWidth={0.6} markerEnd={`url(#${arrowId})`} />}

          {anim.nodes.map((nd) => {
            const c = pos(nd.id);
            const on = active.has(nd.id);
            return (
              <g key={nd.id}>
                <rect
                  x={c.x - W / 2}
                  y={c.y - H / 2}
                  width={W}
                  height={H}
                  rx={1.6}
                  className={cn(
                    "transition-colors",
                    on ? "fill-accent/15 stroke-accent" : "fill-muted stroke-border"
                  )}
                  strokeWidth={0.4}
                />
                <text
                  x={c.x}
                  y={c.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={cn("text-[2.3px] font-semibold", on ? "fill-fg" : "fill-muted-foreground")}
                >
                  {nd.label}
                </text>
              </g>
            );
          })}

          {/* step label at the edge midpoint */}
          <text
            x={(e.x1 + e.x2) / 2}
            y={(e.y1 + e.y2) / 2 - 2}
            textAnchor="middle"
            className="fill-accent text-[2.1px] font-semibold"
            style={{ opacity: Math.min(1, p * 2) }}
          >
            {step.label}
          </text>

          <circle cx={tok.x} cy={tok.y} r={1.3} className="fill-accent" />
        </svg>
      </div>

      <p className="min-h-[3.5rem] border-t border-border px-4 py-3 text-sm leading-relaxed" aria-live="polite">
        <span className="mr-2 font-semibold text-accent">{step.label}.</span>
        {step.narration}
      </p>

      <div className="flex flex-wrap items-center gap-2 border-t border-border bg-muted/40 px-3 py-2">
        <Button size="icon" variant="ghost" aria-label="Previous step" onClick={() => go(i - 1)} disabled={i === 0}>
          <ChevronLeft />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => {
            if (t >= n) setT(0);
            setPlaying((x) => !x);
          }}
        >
          {playing ? <Pause /> : <Play />}
        </Button>
        <Button size="icon" variant="ghost" aria-label="Next step" onClick={() => go(i + 1)} disabled={i >= n - 1}>
          <ChevronRight />
        </Button>
        <input
          type="range"
          min={0}
          max={n}
          step={0.01}
          value={t}
          aria-label="Scrub animation"
          onChange={(ev) => {
            setPlaying(false);
            setT(Number(ev.target.value));
          }}
          className="mx-2 min-w-24 flex-1 accent-[hsl(var(--accent))]"
        />
        <select
          aria-label="Playback speed"
          value={speed}
          onChange={(ev) => setSpeed(Number(ev.target.value))}
          className="h-8 rounded-md border border-border bg-surface px-1 text-xs"
        >
          {[0.5, 1, 1.5, 2].map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
        <Button size="icon" variant="ghost" aria-label="Restart" onClick={() => { setPlaying(false); setT(0); }}>
          <RotateCcw />
        </Button>
      </div>
    </figure>
  );
}
