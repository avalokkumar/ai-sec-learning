import { FolderGit2 } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export const metadata = { title: "Projects — AI-Native Security Platform Engineer" };

export default function ProjectsPage() {
  return (
    <ComingSoon
      icon={FolderGit2}
      eyebrow="Build in public"
      title="Projects"
      description="Portfolio-grade builds that turn the path into shipped systems — a log pipeline into a SIEM, an API gateway with contracts and auth, an MCP server exposing real tools. Each project ties back to the topics it exercises."
      features={[
        "Guided, milestone-aligned build briefs with acceptance criteria",
        "Architecture prompts and reference diagrams for each system",
        "Links from every project back to the topics it exercises",
      ]}
    />
  );
}
