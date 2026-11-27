"use client";

import { type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useUI } from "@/store/ui";
import { TableOfContents } from "@/components/content/table-of-contents";
import type { Section } from "@/types/content";

/**
 * Three-region reading layout:
 *   LEFT  = current domain's note list (server-rendered, passed as `sideNav`)
 *   CENTER = the article (`children`)
 *   RIGHT = sticky table of contents (scroll-spy)
 *
 * <1024px: left nav is hidden (available via the app drawer) and the TOC
 * collapses into a top disclosure. Focus mode hides both side panels and
 * centers the reading column.
 */
export function ReaderShell({
  sideNav,
  sections,
  children,
}: {
  sideNav: ReactNode;
  sections: Section[];
  children: ReactNode;
}) {
  const focusMode = useUI((s) => s.focusMode);
  const hasToc = sections.length > 0;

  return (
    <div
      className={cn(
        "mx-auto grid w-full grid-cols-1 gap-8 px-4 py-8 sm:px-6 lg:gap-10 lg:px-8",
        focusMode
          ? "max-w-3xl"
          : "max-w-[100rem] lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_15rem]"
      )}
    >
      {/* LEFT — domain note list */}
      {!focusMode && (
        <aside className="hidden lg:block">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pb-6">{sideNav}</div>
        </aside>
      )}

      {/* CENTER — article + mobile TOC disclosure */}
      <div className="min-w-0">
        {hasToc && !focusMode && (
          <details className="group mb-6 rounded-lg border border-border bg-surface xl:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
              On this page
              <ChevronDown className="size-4 text-muted-foreground transition-transform group-[[open]]:rotate-180" />
            </summary>
            <div className="border-t border-border px-4 py-3">
              <TableOfContents sections={sections} />
            </div>
          </details>
        )}
        {children}
      </div>

      {/* RIGHT — sticky TOC (xl and up) */}
      {hasToc && !focusMode && (
        <aside className="hidden xl:block">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pb-6">
            <TableOfContents sections={sections} />
          </div>
        </aside>
      )}
    </div>
  );
}
