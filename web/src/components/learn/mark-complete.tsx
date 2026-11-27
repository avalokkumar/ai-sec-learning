"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useProgress } from "@/store/progress";

export function MarkComplete({ slug }: { slug: string }) {
  const done = useProgress((s) => !!s.completed[slug]);
  const toggle = useProgress((s) => s.toggleComplete);
  // persisted state only exists in the browser; render the neutral state until mounted
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const on = mounted && done;
  return (
    <Button
      variant={on ? "default" : "outline"}
      size="sm"
      aria-pressed={on}
      onClick={() => toggle(slug)}
      title={on ? "Completed: click to undo" : "Mark topic complete"}
    >
      {on ? <CheckCircle2 /> : <Circle />}
      <span className="hidden sm:inline">{on ? "Completed" : "Mark complete"}</span>
    </Button>
  );
}
