"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Command as CommandIcon } from "lucide-react";
import { NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { CommandMenu, openCommandMenu } from "@/components/command-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Kbd } from "@/components/ui/kbd";

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-2">
      <span className="grid size-7 place-items-center rounded-lg bg-[linear-gradient(135deg,var(--accent),var(--sheen))] text-accent-foreground shadow-[0_6px_20px_-6px_var(--accent)]">
        <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden>
          <path d="M4 15c3-1 5-4 6-8 2 1 4 1 7-1-1 3-3 5-5 6l5 6c-3 0-6-1-8-3-1 1-3 1-5 0z" />
        </svg>
      </span>
      <span className="text-[15px] font-semibold tracking-tight">Corvane</span>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-card/40 px-3 py-4 backdrop-blur md:flex">
        <Logo />
        <nav className="mt-6 flex flex-col gap-0.5" aria-label="Main">
          {NAV.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 rounded-md bg-muted"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                  />
                )}
                <item.icon className="relative size-4" />
                <span className="relative">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto rounded-lg border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
          <p className="font-medium text-foreground">Engine: mock</p>
          <p className="mt-1">Runs are simulated until the agent engine ships.</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-border bg-background/70 px-4 backdrop-blur-xl md:px-6">
          <div className="md:hidden">
            <Logo />
          </div>
          <button
            onClick={openCommandMenu}
            className="hidden h-9 w-72 items-center gap-2 rounded-md border border-border bg-muted/50 px-3 text-sm text-muted-foreground transition-colors hover:text-foreground md:flex"
          >
            <CommandIcon className="size-3.5" />
            Search or jump to…
            <span className="ml-auto flex gap-1">
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </span>
          </button>
          <ThemeToggle />
        </header>
        <main className="backdrop flex-1">{children}</main>
      </div>
      <CommandMenu />
    </div>
  );
}
