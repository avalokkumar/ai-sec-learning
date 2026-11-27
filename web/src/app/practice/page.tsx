import { PracticeBoard } from "@/components/learn/practice-board";

export const metadata = { title: "Practice — AI-Native Security Platform Engineer" };

export default function PracticePage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <header className="mb-8 max-w-reading">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">Active recall</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Practice</h1>
        <p className="mt-3 text-muted-foreground">
          Untimed drills from every topic&apos;s question bank. Answer before you look, then read the explanation. Wrong
          answers show you what to re-read.
        </p>
      </header>
      <PracticeBoard />
    </div>
  );
}
