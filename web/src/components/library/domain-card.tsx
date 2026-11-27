import Link from "next/link";
import { ArrowUpRight, CalendarDays, Layers } from "lucide-react";
import type { Domain } from "@/types/content";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn, DOMAIN_META, levelBadgeClass } from "@/lib/utils";
import { canonicalLevel } from "@/components/library/level";

/**
 * Overview grid tile for a single domain. The whole card is one link target
 * (title acts as the accessible name); metadata badges summarise level / topic
 * count / weeks. Domain accent hue comes from the shared DOMAIN_META map.
 */
export function DomainCard({ domain }: { domain: Domain }) {
  const meta = DOMAIN_META[domain.slug];
  const hue = meta?.hue;
  const count = domain.topicSlugs.length;

  return (
    <Link
      href={`/library/${domain.slug}`}
      className="group block h-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
    >
      <Card className="flex h-full flex-col overflow-hidden transition-colors group-hover:border-ring/50">
        {/* accent rule keyed to the domain hue */}
        <span
          aria-hidden
          className="block h-1 w-full"
          style={hue ? { backgroundColor: `hsl(${hue} 70% 55%)` } : undefined}
        />
        <CardHeader className="gap-2">
          <div className="flex items-start justify-between gap-3">
            <CardTitle className="text-lg">{domain.title}</CardTitle>
            <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-fg" />
          </div>
          <CardDescription className="line-clamp-3">{domain.blurb}</CardDescription>
        </CardHeader>
        <CardContent className="mt-auto flex flex-wrap items-center gap-2">
          <Badge className={cn(levelBadgeClass(canonicalLevel(domain.level)))}>{domain.level}</Badge>
          <Badge className="border-border bg-muted text-muted-foreground">
            <Layers className="size-3" aria-hidden />
            {count} {count === 1 ? "topic" : "topics"}
          </Badge>
          <Badge className="border-border bg-muted text-muted-foreground">
            <CalendarDays className="size-3" aria-hidden />
            {domain.weeks}
          </Badge>
        </CardContent>
      </Card>
    </Link>
  );
}
