import { Dumbbell } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export const metadata = { title: "Practice — AI-Native Security Platform Engineer" };

export default function PracticePage() {
  return (
    <ComingSoon
      icon={Dumbbell}
      eyebrow="Retrieval over recognition"
      title="Practice"
      description="Active-recall drills and scenario questions per topic — the deliberate reps that move a concept from “I’ve read it” to “I can reason about it under pressure.”"
      features={[
        "Concept checks and short-answer prompts scoped to each topic",
        "Scenario questions that mirror real platform-engineering decisions",
        "Spaced repetition that surfaces what you’re about to forget",
      ]}
    />
  );
}
