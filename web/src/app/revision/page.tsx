import { RefreshCw } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export const metadata = { title: "Revision — AI-Native Security Platform Engineer" };

export default function RevisionPage() {
  return (
    <ComingSoon
      icon={RefreshCw}
      eyebrow="Keep it durable"
      title="Revision"
      description="A spaced-repetition queue that brings topics back at the right interval, so the foundations you built in M1 are still sharp when you reach the MCP and SIEM work in later milestones."
      features={[
        "Review queue ordered by how close each topic is to fading",
        "Quick summaries and diagrams for fast refreshes",
        "Progress-aware scheduling once tracking lands",
      ]}
    />
  );
}
