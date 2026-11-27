"use client";

/** Lazy mermaid loader + render cache (keyed by source+theme). Mermaid is heavy → dynamic import. */
let mermaidMod: typeof import("mermaid").default | null = null;
const cache = new Map<string, string>();

async function getMermaid(dark: boolean) {
  if (!mermaidMod) {
    mermaidMod = (await import("mermaid")).default;
  }
  mermaidMod.initialize({
    startOnLoad: false,
    theme: dark ? "dark" : "neutral",
    securityLevel: "strict",
    fontFamily: "var(--font-sans), system-ui, sans-serif",
    themeVariables: dark
      ? { primaryColor: "#1e293b", lineColor: "#64748b", primaryTextColor: "#e2e8f0" }
      : { primaryColor: "#eff6ff", lineColor: "#94a3b8", primaryTextColor: "#0f172a" },
  });
  return mermaidMod;
}

export async function renderMermaid(id: string, src: string, dark: boolean): Promise<string> {
  const key = `${dark ? "d" : "l"}:${src}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const m = await getMermaid(dark);
  const { svg } = await m.render(id, src);
  cache.set(key, svg);
  return svg;
}
