"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/** Table of contents that highlights the section you're reading (one IntersectionObserver, no scroll handlers). */
export function Toc({ items }: { items: { id: string; label: string }[] }) {
  const [active, setActive] = React.useState(items[0]?.id);

  React.useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id);
      },
      { rootMargin: "-20% 0px -65% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);

  return (
    <nav aria-label="On this page" className="glass rounded-2xl p-4">
      <p className="eyebrow">On this page</p>
      <ol className="mt-3 space-y-0.5 text-sm">
        {items.map((i, n) => (
          <li key={i.id}>
            <a
              href={`#${i.id}`}
              aria-current={active === i.id ? "true" : undefined}
              className={cn(
                "flex gap-2.5 rounded-lg px-2 py-1.5 transition-colors",
                active === i.id ? "bg-white/[0.06] text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="w-4 shrink-0 font-mono text-[11px] leading-5 opacity-60">{String(n + 1).padStart(2, "0")}</span>
              <span className="leading-5">{i.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
