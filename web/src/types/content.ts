import { z } from "zod";

/**
 * Content model — the typed shape of the build-time content index.
 * Keys align with `learning/progress-tracker.md` slugs (single naming authority).
 * See planning/frontend/03-content-integration.md.
 */

export const WikiLinkSchema = z.object({
  slug: z.string(),
  domain: z.string().nullable(),
  exists: z.boolean(),
});
export type WikiLink = z.infer<typeof WikiLinkSchema>;

export const SectionSchema = z.object({
  id: z.string(), // heading anchor
  title: z.string(), // e.g. "Introduction"
  n: z.number().nullable(), // section number (1..20) if present
  depth: z.number(), // heading depth (2 or 3)
});
export type Section = z.infer<typeof SectionSchema>;

export const TopicMetaSchema = z.object({
  slug: z.string(),
  title: z.string(),
  domain: z.string(),
  level: z.string(), // Foundation | Basic | Intermediate | Advanced
  sourceSpecs: z.string().nullable(),
  week: z.number().nullable(),
  prerequisites: z.array(WikiLinkSchema),
  feedsInto: z.array(WikiLinkSchema),
  hasDiagram: z.boolean(),
  diagramCount: z.number(),
  readMins: z.number(),
  wordCount: z.number(),
  sectionCount: z.number(),
});
export type TopicMeta = z.infer<typeof TopicMetaSchema>;

/** Full topic payload (per-topic file): meta + rendered html + TOC. */
export const TopicSchema = TopicMetaSchema.extend({
  html: z.string(),
  sections: z.array(SectionSchema),
});
export type Topic = z.infer<typeof TopicSchema>;

export const DomainSchema = z.object({
  slug: z.string(),
  title: z.string(),
  blurb: z.string(),
  topicSlugs: z.array(z.string()),
  level: z.string(),
  weeks: z.string(), // e.g. "W1, W4"
  intraMapMermaid: z.string().nullable(),
});
export type Domain = z.infer<typeof DomainSchema>;

export const WeekSchema = z.object({
  id: z.string(), // "W1"
  n: z.number(),
  milestoneId: z.string(), // "M1"
  topic: z.string(), // human topic label from roadmap
  domain: z.string(),
  topicSlugs: z.array(z.string()),
  level: z.string(),
});
export type Week = z.infer<typeof WeekSchema>;

export const MilestoneSchema = z.object({
  id: z.string(), // "M1"
  n: z.number(),
  title: z.string(),
  weekRange: z.string(), // "W1–W4"
  weeks: z.array(z.string()),
  topicSlugs: z.array(z.string()),
  blurb: z.string(),
});
export type Milestone = z.infer<typeof MilestoneSchema>;

export const DepEdgeSchema = z.object({ from: z.string(), to: z.string() });
export type DepEdge = z.infer<typeof DepEdgeSchema>;

export const SearchDocSchema = z.object({
  id: z.string(),
  type: z.enum(["topic", "section", "domain", "milestone"]),
  title: z.string(),
  domain: z.string().nullable(),
  href: z.string(),
  text: z.string(),
});
export type SearchDoc = z.infer<typeof SearchDocSchema>;

/** The nav/metadata index (index.json). Per-topic HTML lives in topics/<slug>.json. */
export const ContentIndexSchema = z.object({
  generatedAt: z.string(),
  topics: z.array(TopicMetaSchema),
  domains: z.array(DomainSchema),
  milestones: z.array(MilestoneSchema),
  weeks: z.array(WeekSchema),
  deps: z.array(DepEdgeSchema),
  crossDomainMermaid: z.string().nullable(),
  trackableSlugs: z.array(z.string()),
  sequence: z.array(z.string()), // ordered topic slugs (roadmap order) for prev/next
});
export type ContentIndex = z.infer<typeof ContentIndexSchema>;
