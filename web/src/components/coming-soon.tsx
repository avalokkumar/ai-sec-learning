import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ComingSoonProps {
  icon: React.ComponentType<{ className?: string }>;
  eyebrow?: string;
  title: string;
  description: string;
  features?: string[];
}

const BACK_LINKS = [
  { href: "/", label: "Dashboard" },
  { href: "/path", label: "Learning Path" },
  { href: "/library", label: "Library" },
];

/** On-brand placeholder for routes shipping in a later phase. Server component. */
export function ComingSoon({ icon: Icon, eyebrow, title, description, features }: ComingSoonProps) {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col justify-center px-4 py-12">
      <div className="grid size-12 place-items-center rounded-xl border border-border bg-surface text-accent shadow-sm">
        <Icon className="size-6" aria-hidden />
      </div>

      {eyebrow && (
        <p className="mt-6 text-xs font-medium uppercase tracking-wide text-accent">{eyebrow}</p>
      )}
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-3 max-w-prose text-muted-foreground">{description}</p>

      <div className="mt-6 inline-flex w-fit items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
        <span className="size-1.5 rounded-full bg-warn" aria-hidden />
        Coming in the next phase
      </div>

      {features && features.length > 0 && (
        <ul className="mt-8 space-y-2.5">
          {features.map((f) => (
            <li key={f} className="flex items-start gap-2.5 text-sm">
              <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              <span className="text-fg">{f}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-10 flex flex-wrap items-center gap-2">
        <Button asChild variant="default">
          <Link href="/">
            <ArrowLeft className="size-4" aria-hidden />
            Back to Dashboard
          </Link>
        </Button>
        {BACK_LINKS.slice(1).map(({ href, label }) => (
          <Button key={href} asChild variant="outline">
            <Link href={href}>{label}</Link>
          </Button>
        ))}
      </div>
    </div>
  );
}
