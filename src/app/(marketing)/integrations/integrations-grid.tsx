"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Search } from "lucide-react";
import { INTEGRATIONS, type Category, type Connection } from "@/lib/integrations";
import { cn } from "@/lib/utils";

const CATEGORIES: ("All" | Category)[] = ["All", "App builders", "Design", "Coding agents", "Models"];
const CONNECTIONS: ("Any" | Connection)[] = ["Any", "OAuth", "BYOK", "Platform credits"];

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
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card/50 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex h-9 min-w-56 flex-1 items-center gap-2 rounded-md border border-input bg-background px-3 focus-within:border-accent">
            <Search className="size-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tools"
              aria-label="Search tools"
              className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} className="size-4 accent-[var(--accent)]" />
            Free tier available
          </label>
        </div>
        <Chips label="Category" options={CATEGORIES} value={category} onChange={setCategory} />
        <Chips label="Connection" options={CONNECTIONS} value={connection} onChange={setConnection} />
      </div>

      <motion.ul layout className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {items.map((i) => (
            <motion.li
              key={i.name}
              layout
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="flex flex-col rounded-xl border border-border bg-card/60 p-5 transition-colors hover:border-[color:var(--c)]"
              style={{ ["--c" as string]: `${i.color}88` }}
            >
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-lg font-mono text-xs font-bold" style={{ background: `${i.color}22`, color: i.color }}>
                  {i.short}
                </span>
                <div>
                  <h3 className="font-medium">{i.name}</h3>
                  <p className="text-xs text-muted-foreground">{i.category}</p>
                </div>
                <span
                  className={cn(
                    "ml-auto rounded-full px-2 py-0.5 text-[11px]",
                    i.status === "First adapter" ? "bg-accent-soft text-accent" : "bg-muted text-muted-foreground",
                  )}
                >
                  {i.status}
                </span>
              </div>
              <p className="mt-4 flex-1 text-sm leading-relaxed text-muted-foreground">{i.bestAt}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {i.connections.map((c) => (
                  <span key={c} className="rounded-md border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                    {c}
                  </span>
                ))}
                <span
                  className={cn(
                    "rounded-md px-2 py-0.5 text-[11px]",
                    i.freeTier ? "bg-success/15 text-success" : "bg-muted text-muted-foreground",
                  )}
                >
                  {i.freeTier ? "Free tier" : "Paid only"}
                </span>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
      {items.length === 0 && <p className="mt-10 text-center text-sm text-muted-foreground">No tools match those filters.</p>}
    </div>
  );
}

function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label={label}>
      <span className="mr-1 w-20 text-xs text-muted-foreground">{label}</span>
      {options.map((o) => (
        <button
          key={o}
          role="radio"
          aria-checked={value === o}
          onClick={() => onChange(o)}
          className={cn(
            "h-7 rounded-full border px-2.5 text-xs transition-colors",
            value === o ? "border-accent/60 bg-accent-soft text-foreground" : "border-border text-muted-foreground hover:text-foreground",
          )}
        >
          {o}
        </button>
      ))}
    </div>
  );
}
