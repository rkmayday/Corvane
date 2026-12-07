"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { LEGAL_PAGES, SITE_NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-background/60 backdrop-blur-2xl backdrop-saturate-150">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 md:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Site">
          {SITE_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-md px-3 py-2 text-sm transition-colors",
                pathname.startsWith(item.href) ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className="hidden px-2 text-sm text-muted-foreground hover:text-foreground sm:block">
            Log in
          </Link>
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link href="/projects">Open app</Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-border px-4 py-3 md:hidden" aria-label="Site">
          {[{ href: "/", label: "Home" }, ...SITE_NAV, { href: "/login", label: "Log in" }, { href: "/projects", label: "Open app" }].map((item) => (
            <Link key={item.href} href={item.href} className="block rounded-md px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

const PRODUCT = [
  { href: "/", label: "Home" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/integrations", label: "Integrations" },
  { href: "/pricing", label: "Pricing" },
];
const APP = [
  { href: "/new", label: "New build" },
  { href: "/projects", label: "Projects" },
  { href: "/vault", label: "Vault" },
  { href: "/billing", label: "Billing" },
  { href: "/settings", label: "Settings" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.06]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-[1.4fr_1fr_1fr_1.4fr] md:px-6">
        <div>
          <Logo ravenHome />
          <p className="mt-4 max-w-xs px-2 text-sm leading-relaxed text-muted-foreground">
            One goal in. Corvane plans it, routes each piece to the right AI, and talks it through until it ships.
          </p>
        </div>
        <FooterColumn title="Product" links={PRODUCT} />
        <FooterColumn title="App" links={APP} />
        <FooterColumn title="Legal & Trust" links={[{ href: "/legal", label: "Trust Center" }, ...LEGAL_PAGES]} />
      </div>
      <div className="border-t border-border">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted-foreground md:px-6">
          © {new Date().getFullYear()} Corvane. You own 100% of the code Corvane builds for you.
          <span className="mt-1 block text-muted-foreground/60">
            Arctic photography from Wikimedia Commons (credits in /arctic/CREDITS.md). Scroll experience inspired by{" "}
            <a href="https://atlasmotion.com" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-foreground hover:underline">
              Atlas Motion Systems
            </a>{" "}
            and the interactive work of{" "}
            <a href="https://lusion.co" target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:text-foreground hover:underline">
              Lusion
            </a>
            .
          </span>
        </p>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{title}</h2>
      <ul className="mt-4 space-y-2.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
