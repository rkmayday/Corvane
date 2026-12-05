"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { MODES } from "@/lib/run-request";
import { TEMPLATES, type Template } from "@/lib/templates";
import { TOOLS } from "@/lib/tools";
import { cn } from "@/lib/utils";

const CATEGORIES: ("All" | Template["category"])[] = ["All", "SaaS", "Commerce", "AI", "Tools", "Content"];

export function TemplateGrid() {
  const [category, setCategory] = React.useState<(typeof CATEGORIES)[number]>("All");
  const items = TEMPLATES.filter((t) => category === "All" || t.category === category);

  return (
    <>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Category">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            role="radio"
            aria-checked={category === c}
            onClick={() => setCategory(c)}
            className={cn(
              "h-8 rounded-full border px-3 text-sm transition-colors",
              category === c ? "border-accent/60 bg-accent-soft text-foreground" : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {c}
          </button>
        ))}
      </div>
      <motion.ul layout className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {items.map((t) => (
            <motion.li
              key={t.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
            >
              <Link
                href={`/?template=${t.id}`}
                className="group flex h-full flex-col rounded-xl border border-border bg-card/60 p-5 transition-colors hover:border-accent/50"
              >
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{t.category}</span>
                  <span>{MODES.find((m) => m.id === t.mode)?.label}</span>
                </div>
                <h2 className="mt-3 font-medium">{t.title}</h2>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-muted-foreground">{t.blurb}</p>
                <div className="mt-5 flex items-center gap-1">
                  {t.route.map((tool, i) => (
                    <React.Fragment key={tool}>
                      {i > 0 && <span className="h-px w-3 bg-border" />}
                      <span
                        title={TOOLS[tool].label}
                        className="grid size-6 place-items-center rounded font-mono text-[9px] font-bold"
                        style={{ background: `${TOOLS[tool].color}22`, color: TOOLS[tool].color }}
                      >
                        {TOOLS[tool].short}
                      </span>
                    </React.Fragment>
                  ))}
                  <span className="ml-auto inline-flex items-center gap-1 text-xs text-accent opacity-0 transition-opacity group-hover:opacity-100">
                    Use <ArrowRight className="size-3.5" />
                  </span>
                </div>
              </Link>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </>
  );
}
