import Link from "next/link";
import { FolderGit2, Dumbbell, ClipboardCheck, RefreshCw, ArrowUpRight, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type NextStep = {
  key: string;
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
};

const STEPS: NextStep[] = [
  {
    key: "project",
    title: "Milestone project",
    description: "Apply the milestone's topics in a hands-on build.",
    href: "/projects",
    icon: FolderGit2,
  },
  {
    key: "exercises",
    title: "Exercises",
    description: "Reinforce concepts with targeted practice drills.",
    href: "/practice",
    icon: Dumbbell,
  },
  {
    key: "assessment",
    title: "Assessment",
    description: "Check your readiness before advancing.",
    href: "/practice",
    icon: ClipboardCheck,
  },
  {
    key: "revision",
    title: "Revision",
    description: "Spaced review of this milestone's material.",
    href: "/revision",
    icon: RefreshCw,
  },
];

/**
 * Cards for the milestone's project / exercises / assessment / revision.
 * These experiences arrive in a later phase — link out so the page is never a dead end.
 */
export function MilestoneNextSteps() {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {STEPS.map(({ key, title, description, href, icon: Icon }) => (
        <li key={key}>
          <Link
            href={href}
            className="group block h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
          >
            <Card className="h-full transition-colors group-hover:border-accent/40">
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="grid size-9 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <Badge className="border-warn/30 bg-warn/10 text-warn">Available next phase</Badge>
                </div>
                <div className="mt-3 flex items-center gap-1 font-medium text-fg">
                  {title}
                  <ArrowUpRight
                    className="size-3.5 text-muted-foreground transition-colors group-hover:text-accent"
                    aria-hidden
                  />
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{description}</p>
              </div>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
