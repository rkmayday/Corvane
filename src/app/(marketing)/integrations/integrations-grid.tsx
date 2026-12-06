"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Search } from "lucide-react";
import { INTEGRATIONS, type Category, type Connection } from "@/lib/integrations";
import { cn } from "@/lib/utils";

const CATEGORIES: ("All" | Category)[] = ["All", "App builders", "Design", "Coding agents", "Models"];
const CONNECTIONS: ("Any" | Connection)[] = ["Any", "OAuth", "BYOK", "Platform credits"];

/**
 * The integrations as an editorial index, after the project lists on atlasmotion.com: one large row per tool,
 * filters set as a single line of type. Hovering a row slides its name over. (No floating photographs: Rex found
 * they covered the text.)
 */
export function IntegrationsGrid() {
  const [category, setCategory] = React.useState<(typeof CATEGORIES)[number]>("All");
  const [connection, setConnection] = React.useState<(typeof CONNECTIONS)[number]>("Any");
  const [freeOnly, setFreeOnly] = React.useState(false);
  const [query, setQuery] = React.useState("");

  const items = INTEGRATIONS.filter(
    (i) =>
      (category === "All" || i.category === category) &&
      (connection === "Any" || i.connections.includes(connection)) &&
      (!freeOnly || i.freeTier) &&
      (!query.trim() || `${i.name} ${i.bestAt}`.toLowerCase().includes(query.trim().toLowerCase())),
  );

  return (
    <div>
      <div className="flex flex-col gap-5 border-y border-white/[0.08] py-5">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2" role="radiogroup" aria-label="Category">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              role="radio"
              aria-checked={category === c}
              onClick={() => setCategory(c)}
              className={cn(
                "text-[clamp(1.1rem,1.8vw,1.6rem)] tracking-[-0.02em] transition-colors",
                category === c ? "text-[#f3efe6]" : "text-[#f3efe6]/35 hover:text-[#f3efe6]/70",
              )}
            >
              {c}
              <sup className="ml-1 font-mono text-[10px] text-[#f3efe6]/40">
                {c === "All" ? INTEGRATIONS.length : INTEGRATIONS.filter((i) => i.category === c).length}
              </sup>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs text-muted-foreground">
          <label className="flex h-8 min-w-52 flex-1 items-center gap-2 border-b border-white/15 focus-within:border-accent">
            <Search className="size-3.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tools"
              aria-label="Search tools"
              className="h-full flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </label>
          <span className="font-mono uppercase tracking-[0.14em]">Connect</span>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Connection">
            {CONNECTIONS.map((o) => (
              <button
                key={o}
                role="radio"
                aria-checked={connection === o}
                onClick={() => setConnection(o)}
                className={cn(
                  "h-7 rounded-full border px-2.5 transition-colors",
                  connection === o ? "border-[#f3efe6]/60 text-[#f3efe6]" : "border-white/10 hover:text-foreground",
                )}
              >
                {o}
              </button>
            ))}
          </div>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} className="size-3.5 accent-[var(--accent)]" />
            Free tier only
          </label>
        </div>
      </div>

      <motion.ol layout className="mt-2">
        <AnimatePresence mode="popLayout" initial={false}>
          {items.map((i) => (
            <motion.li
              key={i.name}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="group grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-x-4 gap-y-3 border-b border-white/[0.08] py-7 md:grid-cols-[3rem_minmax(0,1.15fr)_minmax(0,1fr)_auto] md:gap-x-8"
            >
              <span className="font-mono text-[11px] text-[#f3efe6]/40">{String(INTEGRATIONS.indexOf(i) + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="text-[clamp(2rem,4.4vw,3.8rem)] font-semibold leading-[0.95] tracking-[-0.045em] text-[#f3efe6] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-3">
                  {i.name}
                </h3>
                <p className="mt-2 font-[family-name:var(--font-display)] text-lg italic text-[#f3efe6]/55">{i.category}</p>
              </div>
              <div className="col-start-2 md:col-start-auto">
                <p className="max-w-sm text-[15px] leading-snug text-[#f3efe6]/70">{i.bestAt}</p>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {i.connections.map((c) => (
                    <li key={c} className="rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.1em] text-[#f3efe6]/70">
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="col-start-2 flex items-center gap-3 md:col-start-auto md:flex-col md:items-end">
                <span className={cn("font-mono text-[10px] uppercase tracking-[0.14em]", i.status === "First adapter" ? "text-accent" : "text-[#f3efe6]/40")}>
                  {i.status}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#f3efe6]/55">{i.freeTier ? "Free tier" : "Paid only"}</span>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ol>
      {items.length === 0 && <p className="mt-10 text-center text-sm text-muted-foreground">No tools match those filters.</p>}
    </div>
  );
}
