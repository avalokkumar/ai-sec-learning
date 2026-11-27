import { BarChart3 } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export const metadata = { title: "Progress — AI-Native Security Platform Engineer" };

export default function ProgressPage() {
  return (
    <ComingSoon
      icon={BarChart3}
      eyebrow="See the climb"
      title="Progress"
      description="Your completion across the six milestones — topics finished, weeks cleared, streaks kept, and what to resume next. Depth over breadth, made visible."
      features={[
        "Milestone and week completion at a glance",
        "Resume-where-you-left-off and current streak",
        "Coverage by domain so you can spot the gaps",
      ]}
    />
  );
}
