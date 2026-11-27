import type { Metadata } from "next";
import { listMilestones, listWeeks, listTopicMetas } from "@/content";
import { Breadcrumbs } from "@/components/path/breadcrumbs";
import { MilestoneTimeline } from "@/components/path/milestone-timeline";

export const metadata: Metadata = {
  title: "Learning Path — AI-Native Security Platform Engineer",
  description:
    "A six-milestone journey from foundations to AI-native security platform engineering. Follow the M1 → M6 progression week by week.",
};

export default function PathPage() {
  const milestones = listMilestones();
  const weekCount = listWeeks().length;
  const topicCount = listTopicMetas().length;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Breadcrumbs items={[{ label: "Path" }]} />

      <header className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">Learning Path</h1>
        <p className="mt-2 max-w-prose text-muted-foreground">
          A guided progression through {milestones.length} milestones, {weekCount} weeks and {topicCount} topics —
          from engineering foundations to AI-native security platform work. Follow it in order, or jump to any
          milestone.
        </p>
      </header>

      <MilestoneTimeline milestones={milestones} />
    </div>
  );
}
