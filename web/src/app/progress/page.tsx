import { listTopicMetas } from "@/content";
import { ProgressDashboard } from "@/components/learn/progress-dashboard";

export const metadata = { title: "Progress — AI-Native Security Platform Engineer" };

export default function ProgressPage() {
  const topics = listTopicMetas().map((t) => ({ slug: t.slug, title: t.title, domain: t.domain }));
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-8 max-w-reading">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">See the climb</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Progress</h1>
        <p className="mt-3 text-muted-foreground">Stored in this browser only.</p>
      </header>
      <ProgressDashboard topics={topics} />
    </div>
  );
}
