import { RevisionQueue } from "@/components/learn/revision-queue";

export const metadata = { title: "Revision — AI-Native Security Platform Engineer" };

export default function RevisionPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-8 max-w-reading">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">Spaced repetition</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Revision</h1>
        <p className="mt-3 text-muted-foreground">
          Leitner flashcards. Get a card right and it moves to the next box and comes back later. Miss it and it drops
          to Box 1 and returns tomorrow. You spend your time on what you are about to forget.
        </p>
      </header>
      <RevisionQueue />
    </div>
  );
}
