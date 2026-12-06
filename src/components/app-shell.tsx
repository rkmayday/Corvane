"use client";

import Link from "next/link";
import { ArcticFilm } from "@/components/backgrounds/arctic-film";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { Command as CommandIcon } from "lucide-react";
import { NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { openCommandMenu } from "@/components/command-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/logo";
import { Kbd } from "@/components/ui/kbd";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <div className="flex min-h-dvh">
      <ArcticFilm dim={0.5} />
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border bg-card/40 px-3 py-4 backdrop-blur md:flex">
        <Logo />
        <nav className="mt-6 flex flex-col gap-0.5" aria-label="App">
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
        <div className="mt-auto space-y-3">
          <div className="rounded-lg border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">No agent connected</p>
            <p className="mt-1">Builds wait here until your partner&apos;s engine is plugged in.</p>
          </div>
          <AppFooterLinks />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-background/70 backdrop-blur-xl">
          <div className="flex h-14 items-center justify-between gap-4 px-4 md:px-6">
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
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden" aria-label="App">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "shrink-0 rounded-md px-3 py-1.5 text-sm",
                  isActive(item.href) ? "bg-muted text-foreground" : "text-muted-foreground",
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>
        <main className="backdrop flex-1">{children}</main>
        <div className="border-t border-border px-4 py-4 md:hidden">
          <AppFooterLinks />
        </div>
      </div>
    </div>
  );
}

function AppFooterLinks() {
  return (
    <p className="flex flex-wrap gap-x-3 gap-y-1 px-1 text-[11px] text-muted-foreground">
      <Link href="/legal" className="hover:text-foreground">
        Legal &amp; Trust
      </Link>
      <Link href="/legal/terms" className="hover:text-foreground">
        Terms
      </Link>
      <Link href="/legal/privacy" className="hover:text-foreground">
        Privacy
      </Link>
      <Link href="/how-it-works" className="hover:text-foreground">
        Site
      </Link>
    </p>
  );
}
