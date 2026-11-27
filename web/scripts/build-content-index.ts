/**
 * Build-time content pipeline.
 * Reads the markdown tree (learning/ + planning/) and emits:
 *   web/content-index/index.json          — nav/metadata + Zod-validated
 *   web/content-index/topics/<slug>.json  — per-topic rendered HTML + TOC
 *   web/content-index/search.json         — client search docs
 *
 * Fidelity guardrail: this pipeline RENDERS content; it never rewrites it.
 * Malformed content (missing frontmatter fields) fails the build.
 *
 * Content formats are parsed AS-IS:
 *   - notes use blockquote frontmatter: `> **Domain:** mcp`
 *   - sections are `## N. Title`
 *   - wiki-links are `[[slug]]`
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeStringify from "rehype-stringify";
import rehypeShiki from "@shikijs/rehype";
import GithubSlugger from "github-slugger";
import readingTime from "reading-time";
import { parse as parseYaml } from "yaml";
import {
  ContentIndexSchema,
  TopicSchema,
  QuestionSchema,
  AnimationSchema,
  type Question,
  type Flashcard,
  type Animation,
  type TopicMeta,
  type Domain,
  type Milestone,
  type Week,
  type DepEdge,
  type WikiLink,
  type Section,
  type SearchDoc,
} from "../src/types/content";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, "..", "..");
const LEARNING = path.join(REPO, "learning");
const OUT = path.resolve(__dirname, "..", "content-index");

const DOMAINS = [
  "foundations",
  "apis",
  "security",
  "platform",
  "siem",
  "observability",
  "data",
  "mcp",
  "agents",
  "architecture",
] as const;

// Milestone → week range (stable facts from learning/roadmap.md).
const MILESTONES: { id: string; n: number; title: string; weeks: number[]; blurb: string }[] = [
  { id: "M1", n: 1, title: "Foundations", weeks: [1, 2, 3, 4], blurb: "HTTP/REST, API engineering, auth, Linux/networking/distributed systems." },
  { id: "M2", n: 2, title: "Platform Engineering", weeks: [5, 6, 7], blurb: "Kubernetes, platform engineering, service mesh, API gateways." },
  { id: "M3", n: 3, title: "SIEM & Observability", weeks: [9, 10, 11, 12], blurb: "SIEM internals, log analytics, OpenTelemetry, observability platforms." },
  { id: "M4", n: 4, title: "Data Platforms", weeks: [13, 14, 15], blurb: "Kafka, data pipelines, streaming & normalization, SIEM integrations." },
  { id: "M5", n: 5, title: "MCP & AI Systems", weeks: [17, 18, 19, 20], blurb: "MCP fundamentals/implementations/security, AI agents, agentic systems, RAG." },
  { id: "M6", n: 6, title: "Security & Integration", weeks: [21, 22, 23, 24], blurb: "Security engineering, API standardization, unified platform & architecture design." },
];
const weekToMilestone = (w: number) => MILESTONES.find((m) => m.weeks.includes(w))?.id ?? "M1";

function read(p: string) {
  return fs.readFileSync(p, "utf8");
}
function extractWikiLinks(s: string): string[] {
  const out: string[] = [];
  const re = /\[\[([a-z0-9-]+)\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) out.push(m[1]);
  return out;
}

/** Parse blockquote frontmatter: lines like `> **Key:** value` after the H1, before `---`. */
function parseNoteFrontmatter(raw: string) {
  const lines = raw.split("\n");
  const fm: Record<string, string> = {};
  let title = "";
  for (const line of lines) {
    if (!title && line.startsWith("# ")) {
      title = line.slice(2).trim();
      continue;
    }
    if (line.startsWith("---")) break;
    const m = line.match(/^>\s*\*\*([^:*]+):\*\*\s*(.*)$/);
    if (m) fm[m[1].trim().toLowerCase()] = m[2].trim();
  }
  return { title, fm };
}

/** Body = everything after the first horizontal rule that closes frontmatter. */
function noteBody(raw: string) {
  const idx = raw.indexOf("\n---\n");
  const body = idx >= 0 ? raw.slice(idx + 5) : raw;
  // Convert [[slug]] into markdown links the renderer can style. Resolution done later via class.
  return body;
}

let SLUG_MAP: Map<string, string> = new Map(); // slug -> domain

function resolveWiki(slug: string): WikiLink {
  const domain = SLUG_MAP.get(slug) ?? null;
  return { slug, domain, exists: !!domain };
}

/** Replace [[slug]] tokens with anchor HTML (resolved or "planned"). Run on markdown before parse. */
function transformWikiLinks(md: string): string {
  return md.replace(/\[\[([a-z0-9-]+)\]\]/g, (_all, slug: string) => {
    const domain = SLUG_MAP.get(slug);
    const label = slug.replace(/-/g, " ");
    if (domain) {
      return `<a class="wiki-link" href="/learn/${domain}/${slug}" data-slug="${slug}">${label}</a>`;
    }
    return `<span class="wiki-link wiki-planned" data-slug="${slug}" title="Planned topic — not yet written">${label}</span>`;
  });
}

async function makeProcessor() {
  return unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeSlug)
    .use(rehypeAutolinkHeadings, { behavior: "wrap" })
    .use(rehypeShiki, {
      themes: { light: "github-light", dark: "github-dark" },
      defaultColor: false,
    })
    .use(rehypeStringify, { allowDangerousHtml: true });
}

/** Pull `## N. Title` and `### ...` headings for the TOC. */
function extractSections(body: string): Section[] {
  const slugger = new GithubSlugger();
  const out: Section[] = [];
  for (const line of body.split("\n")) {
    const m2 = line.match(/^##\s+(.*)$/);
    const m3 = line.match(/^###\s+(.*)$/);
    if (m2 && !line.startsWith("###")) {
      const title = m2[1].trim();
      const num = title.match(/^(\d+)\.\s*(.*)$/);
      out.push({
        id: slugger.slug(title),
        title: num ? num[2] : title,
        n: num ? Number(num[1]) : null,
        depth: 2,
      });
    } else if (m3) {
      const title = m3[1].trim();
      out.push({ id: slugger.slug(title), title, n: null, depth: 3 });
    }
  }
  return out;
}

/**
 * Learning blocks. Authored as fenced YAML in the note, next to the text they test:
 *   ```quiz          inline "Check yourself" (rendered in place, also joins the final pool)
 *   ```quiz final    final-quiz pool only (renders the final quiz launcher in place)
 *   ```flashcards    front/back cards (rendered as a deck, feed the Leitner queue)
 *   ```animation     step animation (nodes + steps)
 * Each fence is swapped for a placeholder div the client hydrates. Malformed YAML fails the build.
 */
type RawQ = {
  q: string;
  type?: Question["type"];
  difficulty?: Question["difficulty"];
  scenario?: string;
  options?: string[];
  answer: number | number[] | boolean;
  explain: string;
};

function normalizeQuestion(r: RawQ, id: string, defaultDifficulty: Question["difficulty"]): Question {
  const type = r.type ?? (typeof r.answer === "boolean" ? "truefalse" : Array.isArray(r.answer) ? "multi" : "single");
  const options = type === "truefalse" ? ["True", "False"] : r.options ?? [];
  const answer = typeof r.answer === "boolean" ? [r.answer ? 0 : 1] : Array.isArray(r.answer) ? r.answer : [r.answer];
  return QuestionSchema.parse({
    id,
    type,
    difficulty: r.difficulty ?? defaultDifficulty,
    scenario: r.scenario,
    q: String(r.q).trim(),
    options: options.map(String),
    answer,
    explain: String(r.explain ?? "").trim(),
  });
}

/**
 * Prose fields (q, explain, scenario, front, back) are single-line free text that routinely contains
 * `: `, leading quotes or `#`, all of which break plain YAML scalars. Quote them before parsing.
 * Values already fully quoted, or block scalars (| >), are left alone.
 */
const PROSE_KEY = /^(\s*(?:-\s+)?(?:q|explain|scenario|front|back):[ \t]+)(.+)$/;
function quoteProse(src: string): string {
  return src
    .split("\n")
    .map((line) => {
      const m = line.match(PROSE_KEY);
      if (!m) return line;
      const v = m[2].trim();
      if (/^[|>][-+]?$/.test(v)) return line;
      if (/^".*"$/.test(v)) {
        try {
          JSON.parse(v);
          return line;
        } catch {
          /* fall through: quote it */
        }
      }
      return m[1] + JSON.stringify(v);
    })
    .join("\n");
}

function extractLearningBlocks(body: string, slug: string, where: string) {
  const checks: Record<string, Question[]> = {};
  const pool: Question[] = [];
  const flashcards: Flashcard[] = [];
  const animations: Record<string, Animation> = {};
  let qn = 0;
  let cn = 0;
  let an = 0;
  let fn = 0;
  const md = body.replace(/```(quiz|flashcards|animation)([^\n]*)\n([\s\S]*?)```/g, (_all, kind: string, args: string, src: string) => {
    const fail = (msg: string): never => {
      throw new Error(`BLOCK: ${where} \`\`\`${kind}${args}: ${msg.split("\n").slice(0, 4).join(" | ")}`);
    };
    try {
      return renderBlock(kind, args, src, fail);
    } catch (e) {
      BLOCK_ERRORS.push((e as Error).message);
      return "";
    }
  });
  return { md, checks, pool, flashcards, animations };

  function renderBlock(kind: string, args: string, src: string, fail: (m: string) => never): string {
    let data: unknown;
    try {
      data = parseYaml(kind === "animation" ? src : quoteProse(src));
    } catch (e) {
      fail(`bad YAML: ${(e as Error).message}`);
    }
    if (kind === "quiz") {
      if (!Array.isArray(data)) fail("expected a YAML list of questions");
      const final = args.trim() === "final";
      const qs = (data as RawQ[]).map((r) => {
        try {
          return normalizeQuestion(r, `${slug}:q${++qn}`, final ? "medium" : "easy");
        } catch (e) {
          return fail((e as Error).message);
        }
      });
      pool.push(...qs);
      if (final) return `\n<div class="lb-final"></div>\n`;
      const id = `c${++cn}`;
      checks[id] = qs;
      return `\n<div class="lb-check" data-id="${id}"></div>\n`;
    }
    if (kind === "flashcards") {
      if (!Array.isArray(data)) fail("expected a YAML list of {front, back}");
      for (const c of data as { front: string; back: string }[]) {
        if (!c?.front || !c?.back) fail("each card needs front + back");
        flashcards.push({ id: `${slug}:f${++fn}`, front: String(c.front), back: String(c.back) });
      }
      return `\n<div class="lb-flashcards"></div>\n`;
    }
    const parsed = AnimationSchema.safeParse(data);
    if (!parsed.success) fail(parsed.error.message);
    const anim = parsed.data!;
    const ids = new Set(anim.nodes.map((n) => n.id));
    for (const s of anim.steps) if (!ids.has(s.from) || !ids.has(s.to)) fail(`step ${s.from}->${s.to} uses unknown node`);
    const id = `a${++an}`;
    animations[id] = anim;
    return `\n<div class="lb-anim" data-id="${id}"></div>\n`;
  }
}
const BLOCK_ERRORS: string[] = [];

/** Style marked blockquotes as callouts: `> **Explain it simply:** ...` etc. */
const CALLOUTS: Record<string, string> = {
  "Explain it simply": "feynman",
  "In practice": "practice",
  "Watch out": "warning",
  "Analogy": "analogy",
  "Survey": "survey",
};
function markCallouts(html: string): string {
  return html.replace(/<blockquote>\s*<p><strong>([^<:]+):?<\/strong>/g, (all, label: string) => {
    const kind = CALLOUTS[label.replace(/:$/, "").trim()];
    return kind ? all.replace("<blockquote>", `<blockquote class="callout callout-${kind}">`) : all;
  });
}

/** Mermaid fences are left as raw code for client render — pre-mark them. */
function protectMermaid(md: string): string {
  // Convert ```mermaid blocks into a div the client picks up, preserving source verbatim.
  return md.replace(/```mermaid\n([\s\S]*?)```/g, (_all, src: string) => {
    const encoded = Buffer.from(src).toString("base64");
    return `<div class="mermaid-diagram" data-mermaid="${encoded}"></div>`;
  });
}

async function buildTopics() {
  const processor = await makeProcessor();
  const metas: TopicMeta[] = [];
  const topicFiles: { slug: string; payload: unknown }[] = [];
  const searchDocs: SearchDoc[] = [];

  for (const domain of DOMAINS) {
    const dir = path.join(LEARNING, domain);
    if (!fs.existsSync(dir)) continue;
    const files = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".md") && f !== "index.md");
    for (const file of files) {
      const slug = file.replace(/\.md$/, "");
      const raw = read(path.join(dir, file));
      const { title, fm } = parseNoteFrontmatter(raw);
      if (!title) throw new Error(`FIDELITY: ${domain}/${file} has no H1 title`);
      if (!fm["domain"] || !fm["target level"]) {
        throw new Error(`FIDELITY: ${domain}/${file} missing blockquote frontmatter (domain/target level)`);
      }
      const blocks = extractLearningBlocks(noteBody(raw), slug, `${domain}/${file}`);
      const body = blocks.md;
      const sections = extractSections(body);
      const diagramCount = (body.match(/```mermaid/g) ?? []).length;
      const rt = readingTime(body);

      const weekMatch = (fm["source specs"] ?? "").match(/Week\s+(\d+)/i);
      const week = weekMatch ? Number(weekMatch[1]) : null;

      const meta: TopicMeta = {
        slug,
        title,
        domain,
        level: fm["target level"],
        sourceSpecs: fm["source specs"] ?? null,
        week,
        prerequisites: extractWikiLinks(fm["prerequisites"] ?? "").map(resolveWiki),
        feedsInto: extractWikiLinks(fm["feeds into"] ?? "").map(resolveWiki),
        hasDiagram: diagramCount > 0,
        diagramCount,
        readMins: Math.max(1, Math.round(rt.minutes)),
        wordCount: rt.words,
        sectionCount: sections.filter((s) => s.depth === 2).length,
        questionCount: blocks.pool.length,
        flashcardCount: blocks.flashcards.length,
      };
      metas.push(meta);

      // Render: protect mermaid, resolve wiki-links, then markdown -> html.
      const prepared = transformWikiLinks(protectMermaid(body));
      const html = markCallouts(String(await processor.process(prepared)));

      const payload = TopicSchema.parse({
        ...meta,
        html,
        sections,
        checks: blocks.checks,
        pool: blocks.pool,
        flashcards: blocks.flashcards,
        animations: blocks.animations,
      });
      topicFiles.push({ slug, payload });

      // search docs: topic + per-section
      const plain = body.replace(/[#>*`\[\]]/g, " ").replace(/\s+/g, " ").slice(0, 4000);
      searchDocs.push({
        id: `topic:${slug}`,
        type: "topic",
        title,
        domain,
        href: `/learn/${domain}/${slug}`,
        text: plain,
      });
      for (const s of sections.filter((x) => x.depth === 2)) {
        searchDocs.push({
          id: `section:${slug}:${s.id}`,
          type: "section",
          title: `${title} — ${s.title}`,
          domain,
          href: `/learn/${domain}/${slug}#${s.id}`,
          text: s.title,
        });
      }
    }
  }
  return { metas, topicFiles, searchDocs };
}

function parseDomainIndex(domain: string): { blurb: string; level: string; weeks: string; mermaid: string | null } {
  const p = path.join(LEARNING, domain, "index.md");
  if (!fs.existsSync(p)) return { blurb: "", level: "", weeks: "", mermaid: null };
  const raw = read(p);
  const mm = raw.match(/```mermaid\n([\s\S]*?)```/);
  // blurb: first non-heading, non-blockquote paragraph
  let blurb = "";
  for (const line of raw.split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#") || t.startsWith(">") || t.startsWith("|") || t.startsWith("```")) continue;
    blurb = t.replace(/\[\[([a-z0-9-]+)\]\]/g, "$1").replace(/[*`]/g, "");
    break;
  }
  return { blurb, level: "", weeks: "", mermaid: mm ? mm[1] : null };
}

function buildDomains(metas: TopicMeta[]): Domain[] {
  const rootIdx = read(path.join(LEARNING, "index.md"));
  return DOMAINS.map((slug) => {
    const info = parseDomainIndex(slug);
    const topicSlugs = metas.filter((m) => m.domain === slug).map((m) => m.slug);
    // level + weeks from the root index.md domain table row
    const row = rootIdx.split("\n").find((l) => l.includes(`\`${slug}/\``));
    let level = "";
    let weeks = "";
    let blurb = info.blurb;
    if (row) {
      const cells = row.split("|").map((c) => c.trim());
      // | `slug/` | Covers | Weeks | Level | Index |
      if (cells.length >= 5) {
        if (!blurb) blurb = cells[2];
        weeks = cells[3];
        level = cells[4];
      }
    }
    return {
      slug,
      title: slug.charAt(0).toUpperCase() + slug.slice(1),
      blurb: blurb || `${slug} domain`,
      topicSlugs,
      level,
      weeks,
      intraMapMermaid: info.mermaid,
    };
  });
}

function parseRoadmap(metas: TopicMeta[]): { weeks: Week[]; sequence: string[] } {
  const raw = read(path.join(LEARNING, "roadmap.md"));
  const weeks: Week[] = [];
  const sequence: string[] = [];
  const bySlug = new Set(metas.map((m) => m.slug));
  // Parse the "Week → domain note map" table rows: | W1 | topic | domain | `a`, `b` | level |
  for (const line of raw.split("\n")) {
    const m = line.match(/^\|\s*W(\d+)\s*\|/);
    if (!m) continue;
    const cells = line.split("|").map((c) => c.trim());
    if (cells.length < 6) continue;
    const n = Number(m[1]);
    const topic = cells[2];
    const domain = cells[3];
    const noteCell = cells[4];
    const level = cells[5];
    const slugs = (noteCell.match(/`([a-z0-9-]+)`/g) ?? [])
      .map((s) => s.replace(/`/g, ""))
      .filter((s) => bySlug.has(s));
    weeks.push({
      id: `W${n}`,
      n,
      milestoneId: weekToMilestone(n),
      topic,
      domain,
      topicSlugs: slugs,
      level,
    });
    for (const s of slugs) if (!sequence.includes(s)) sequence.push(s);
  }
  // Append any topics not captured by the roadmap table (safety) in domain order.
  for (const m of metas) if (!sequence.includes(m.slug)) sequence.push(m.slug);
  return { weeks, sequence };
}

function buildMilestones(weeks: Week[]): Milestone[] {
  return MILESTONES.map((ms) => {
    const wks = weeks.filter((w) => w.milestoneId === ms.id);
    const topicSlugs: string[] = [];
    for (const w of wks) for (const s of w.topicSlugs) if (!topicSlugs.includes(s)) topicSlugs.push(s);
    const wkIds = ms.weeks.map((w) => `W${w}`);
    return {
      id: ms.id,
      n: ms.n,
      title: ms.title,
      weekRange: `W${ms.weeks[0]}–W${ms.weeks[ms.weeks.length - 1]}`,
      weeks: wkIds,
      topicSlugs,
      blurb: ms.blurb,
    };
  });
}

function parseDeps(metas: TopicMeta[]): DepEdge[] {
  const raw = read(path.join(LEARNING, "dependencies.md"));
  const mm = raw.match(/```mermaid\n([\s\S]*?)```/);
  if (!mm) return [];
  const bySlug = new Set(metas.map((m) => m.slug));
  const edges: DepEdge[] = [];
  // dependencies.md uses node IDs (aliases) with labels: ID[label]. Build ID->slug via label text.
  const idToSlug = new Map<string, string>();
  for (const line of mm[1].split("\n")) {
    const decl = line.match(/(\w+)\[([a-z0-9-]+)\]/g);
    if (decl) {
      for (const d of decl) {
        const mm2 = d.match(/(\w+)\[([a-z0-9-]+)\]/);
        if (mm2 && bySlug.has(mm2[2])) idToSlug.set(mm2[1], mm2[2]);
      }
    }
  }
  for (const line of mm[1].split("\n")) {
    const e = line.trim().match(/^(\w+)\s*-->\s*(\w+)/);
    if (e) {
      const from = idToSlug.get(e[1]);
      const to = idToSlug.get(e[2]);
      if (from && to) edges.push({ from, to });
    }
  }
  return edges;
}

function parseTrackable(): string[] {
  const raw = read(path.join(LEARNING, "progress-tracker.md"));
  const out: string[] = [];
  for (const line of raw.split("\n")) {
    const m = line.match(/^-\s*\[[ x~]\]\s*([a-z0-9-]+)\s*$/);
    if (m) out.push(m[1]);
  }
  return Array.from(new Set(out));
}

function crossDomainMermaid(): string | null {
  const raw = read(path.join(LEARNING, "index.md"));
  const mm = raw.match(/```mermaid\n([\s\S]*?)```/);
  return mm ? mm[1] : null;
}

async function main() {
  console.log("[content] scanning", LEARNING);
  // First pass: slug map for wiki-link resolution.
  SLUG_MAP = new Map();
  for (const domain of DOMAINS) {
    const dir = path.join(LEARNING, domain);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      if (f.endsWith(".md") && f !== "index.md") SLUG_MAP.set(f.replace(/\.md$/, ""), domain);
    }
  }

  const { metas, topicFiles, searchDocs } = await buildTopics();
  if (BLOCK_ERRORS.length) {
    const only = process.argv.find((a) => a.startsWith("--domain="))?.slice(9);
    const mine = only ? BLOCK_ERRORS.filter((e) => e.startsWith(`BLOCK: ${only}/`)) : BLOCK_ERRORS;
    if (mine.length) console.error(mine.join("\n"));
    if (!process.argv.includes("--check")) throw new Error(`${BLOCK_ERRORS.length} malformed learning block(s)`);
    if (mine.length) console.log(`[content] ${mine.length} malformed block(s) — fix before anything else`);
  }
  const domains = buildDomains(metas);
  const { weeks, sequence } = parseRoadmap(metas);
  const milestones = buildMilestones(weeks);
  const deps = parseDeps(metas);
  const trackableSlugs = parseTrackable();

  // add domain + milestone search docs
  for (const d of domains)
    searchDocs.push({ id: `domain:${d.slug}`, type: "domain", title: d.title, domain: d.slug, href: `/library/${d.slug}`, text: d.blurb });
  for (const m of milestones)
    searchDocs.push({ id: `milestone:${m.id}`, type: "milestone", title: `${m.id} ${m.title}`, domain: null, href: `/path/${m.id}`, text: m.blurb });

  const index = ContentIndexSchema.parse({
    generatedAt: new Date().toISOString(),
    topics: metas,
    domains,
    milestones,
    weeks,
    deps,
    crossDomainMermaid: crossDomainMermaid(),
    trackableSlugs,
    sequence,
  });

  // `--check`: validate only (no writes, safe to run concurrently) + report template minimums.
  if (process.argv.includes("--check")) {
    const only = process.argv.find((a) => a.startsWith("--domain="))?.slice(9);
    let warns = 0;
    for (const t of topicFiles) {
      const p = t.payload as { slug: string; domain: string; html: string; pool: Question[]; flashcards: Flashcard[]; checks: Record<string, Question[]> };
      if (only && p.domain !== only) continue;
      const by = (d: string) => p.pool.filter((q) => q.difficulty === d).length;
      const types = new Set(p.pool.map((q) => q.type));
      const issues: string[] = [];
      if (p.pool.length < 24) issues.push(`pool ${p.pool.length} < 24`);
      for (const d of ["easy", "medium", "hard"]) if (by(d) < 6) issues.push(`${d} ${by(d)} < 6`);
      for (const ty of ["single", "multi", "truefalse", "scenario"]) if (!types.has(ty as Question["type"])) issues.push(`no ${ty} question`);
      if (Object.keys(p.checks).length < 4) issues.push(`only ${Object.keys(p.checks).length} inline checks`);
      if (p.flashcards.length < 8) issues.push(`flashcards ${p.flashcards.length} < 8`);
      if (!p.html.includes('class="lb-final"')) issues.push("no ```quiz final block");
      if (!Buffer.from(p.html).includes("mindmap") && !/data-mermaid="[^"]+"/.test(p.html)) issues.push("no diagrams");
      if (!p.html.includes("callout-feynman")) issues.push("no 'Explain it simply' callout");
      if (!p.html.includes("<details>")) issues.push("no <details> Q&A");
      const counts = `pool ${p.pool.length} (e${by("easy")}/m${by("medium")}/h${by("hard")}), cards ${p.flashcards.length}, checks ${Object.keys(p.checks).length}`;
      if (issues.length) warns++;
      console.log(`${issues.length ? "WARN" : "ok  "} ${p.domain}/${p.slug}: ${counts}${issues.length ? " :: " + issues.join("; ") : ""}`);
    }
    console.log(`[content] check done — ${warns} topic(s) below template minimums`);
    return;
  }

  // write
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(path.join(OUT, "topics"), { recursive: true });
  fs.writeFileSync(path.join(OUT, "index.json"), JSON.stringify(index, null, 0));
  for (const t of topicFiles)
    fs.writeFileSync(path.join(OUT, "topics", `${t.slug}.json`), JSON.stringify(t.payload, null, 0));
  fs.writeFileSync(path.join(OUT, "search.json"), JSON.stringify(searchDocs, null, 0));
  // Also expose the search index to the client (lazy-loaded by the command palette).
  const PUB = path.resolve(__dirname, "..", "public");
  fs.mkdirSync(PUB, { recursive: true });
  fs.writeFileSync(path.join(PUB, "search-index.json"), JSON.stringify(searchDocs, null, 0));
  // Practice + Revision load these lazily on the client (too big to inline into every page).
  const tag = (t: { slug: string; title: string; domain: string }) => ({ topicSlug: t.slug, topicTitle: t.title, domain: t.domain });
  const payloads = topicFiles.map((t) => t.payload as { slug: string; title: string; domain: string; pool: Question[]; flashcards: Flashcard[] });
  fs.writeFileSync(
    path.join(PUB, "learn-questions.json"),
    JSON.stringify(payloads.flatMap((t) => t.pool.map((q) => ({ ...q, ...tag(t) }))))
  );
  fs.writeFileSync(
    path.join(PUB, "learn-flashcards.json"),
    JSON.stringify(payloads.flatMap((t) => t.flashcards.map((c) => ({ ...c, ...tag(t) }))))
  );

  console.log(
    `[content] OK — ${metas.length} topics, ${domains.length} domains, ${weeks.length} weeks, ${milestones.length} milestones, ${deps.length} dep-edges, ${searchDocs.length} search docs`
  );
  const EXPECTED = 45; // 6+5+6+5+5+3+3+5+3+4 across the 10 domains
  if (metas.length !== EXPECTED)
    console.warn(`[content] WARN expected ${EXPECTED} notes; got ${metas.length}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
