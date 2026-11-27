"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  LayoutDashboard,
  Route,
  Library,
  FolderGit2,
  Dumbbell,
  RefreshCw,
  BarChart3,
  Search,
  Menu,
  PanelLeftClose,
  PanelLeft,
  Shield,
  Award,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/nav/theme-toggle";
import { useUI } from "@/store/ui";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/path", label: "Learning Path", icon: Route },
  { href: "/library", label: "Library", icon: Library },
  { href: "/projects", label: "Projects", icon: FolderGit2 },
  { href: "/practice", label: "Practice", icon: Dumbbell },
  { href: "/revision", label: "Revision", icon: RefreshCw },
  { href: "/exam", label: "Exams", icon: Award },
  { href: "/progress", label: "Progress", icon: BarChart3 },
];

function NavLinks({ collapsed, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-1 flex-col gap-1" aria-label="Primary">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-accent/10 text-accent" : "text-muted-foreground hover:bg-muted hover:text-fg",
              collapsed && "justify-center px-2"
            )}
            title={collapsed ? label : undefined}
          >
            <Icon className="size-[18px] shrink-0" />
            {!collapsed && <span>{label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand({ collapsed }: { collapsed?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2 px-1 py-1">
      <span className="grid size-8 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
        <Shield className="size-5" />
      </span>
      {!collapsed && (
        <span className="text-sm font-semibold leading-tight">
          AI-Native Security
          <span className="block text-xs font-normal text-muted-foreground">Platform Engineer Path</span>
        </span>
      )}
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { sidebarCollapsed, toggleSidebar, mobileOpen, setMobileOpen, setSearchOpen, focusMode } = useUI();

  // Cmd/Ctrl-K global shortcut → open search palette.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      {!focusMode && (
        <aside
          className={cn(
            "sticky top-0 hidden h-screen shrink-0 flex-col gap-4 border-r border-border bg-surface p-3 lg:flex print:hidden",
            sidebarCollapsed ? "w-16" : "w-64"
          )}
        >
          <Brand collapsed={sidebarCollapsed} />
          <NavLinks collapsed={sidebarCollapsed} />
          <Button variant="ghost" size="sm" onClick={toggleSidebar} className="justify-start text-muted-foreground">
            {sidebarCollapsed ? <PanelLeft className="size-4" /> : <PanelLeftClose className="size-4" />}
            {!sidebarCollapsed && <span>Collapse</span>}
          </Button>
        </aside>
      )}

      {/* Mobile drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Brand />
          <NavLinks onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-bg/80 px-4 backdrop-blur print:hidden">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" />
          </Button>
          <button
            onClick={() => setSearchOpen(true)}
            className="group flex h-9 flex-1 items-center gap-2 rounded-md border border-border bg-surface px-3 text-sm text-muted-foreground hover:border-ring/50 sm:max-w-md"
            aria-label="Search (Command or Control K)"
          >
            <Search className="size-4" />
            <span className="flex-1 text-left">Search topics, sections…</span>
            <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] sm:inline">
              ⌘K
            </kbd>
          </button>
          <div className="ml-auto flex items-center gap-1">
            <ThemeToggle />
          </div>
        </header>

        <main id="main-content" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
