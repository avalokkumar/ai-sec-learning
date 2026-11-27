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
  questionCount: z.number(),
  flashcardCount: z.number(),
});
export type TopicMeta = z.infer<typeof TopicMetaSchema>;

// ---- learning blocks (authored as ```quiz / ```flashcards / ```animation fences in notes) ----

export const DifficultySchema = z.enum(["easy", "medium", "hard"]);
export type Difficulty = z.infer<typeof DifficultySchema>;

export const QuestionSchema = z
  .object({
    id: z.string(), // stable: <slug>:q<n>
    type: z.enum(["single", "multi", "truefalse", "scenario"]),
    difficulty: DifficultySchema,
    scenario: z.string().optional(),
    q: z.string(),
    options: z.array(z.string()),
    answer: z.array(z.number()), // indexes into options (truefalse: [0]=True, [1]=False)
    explain: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.answer.length === 0) ctx.addIssue({ code: "custom", message: `${v.id}: no answer` });
    if (v.answer.some((a) => a < 0 || a >= v.options.length))
      ctx.addIssue({ code: "custom", message: `${v.id}: answer index out of range` });
    if ((v.type === "single" || v.type === "truefalse") && v.answer.length !== 1)
      ctx.addIssue({ code: "custom", message: `${v.id}: ${v.type} needs exactly one answer` });
    if (v.type === "scenario" && !v.scenario)
      ctx.addIssue({ code: "custom", message: `${v.id}: scenario question needs a scenario` });
  });
export type Question = z.infer<typeof QuestionSchema>;

export const FlashcardSchema = z.object({ id: z.string(), front: z.string(), back: z.string() });
export type Flashcard = z.infer<typeof FlashcardSchema>;

export const AnimationSchema = z.object({
  title: z.string(),
  nodes: z.array(
    z.object({ id: z.string(), label: z.string(), x: z.number().min(0).max(100), y: z.number().min(0).max(100) })
  ),
  steps: z
    .array(
      z.object({
        from: z.string(),
        to: z.string(),
        label: z.string(),
        narration: z.string(),
      })
    )
    .min(1),
});
export type Animation = z.infer<typeof AnimationSchema>;

/** Rows of public/learn-questions.json + learn-flashcards.json (tagged with their topic). */
export type TopicTag = { topicSlug: string; topicTitle: string; domain: string };
export type TaggedQuestion = Question & TopicTag;
export type TaggedFlashcard = Flashcard & TopicTag;

/** Full topic payload (per-topic file): meta + rendered html + TOC + learning blocks. */
export const TopicSchema = TopicMetaSchema.extend({
  html: z.string(),
  sections: z.array(SectionSchema),
  /** inline checks, keyed by placeholder id */
  checks: z.record(z.string(), z.array(QuestionSchema)),
  /** whole-topic question pool for the final quiz (inline checks + ```quiz final blocks) */
  pool: z.array(QuestionSchema),
  flashcards: z.array(FlashcardSchema),
  animations: z.record(z.string(), AnimationSchema),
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
