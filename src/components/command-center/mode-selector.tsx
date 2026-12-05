"use client";

import { motion } from "motion/react";
import { MODES, type Mode } from "@/lib/run-request";
import { cn } from "@/lib/utils";

export function ModeSelector({ value, onChange }: { value: Mode; onChange: (mode: Mode) => void }) {
  return (
    <div role="radiogroup" aria-label="Cost and model mode" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
      {MODES.map((m) => {
        const active = m.id === value;
        return (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(m.id)}
            className={cn(
              "relative rounded-md px-3 py-2 text-left transition-colors",
              active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active && (
              <motion.span
                layoutId="mode-active"
                className="absolute inset-0 rounded-md border border-border bg-card shadow-sm"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative text-sm font-medium">{m.label}</span>
            <span className="relative mt-0.5 hidden text-xs leading-snug text-muted-foreground sm:block">{m.blurb}</span>
          </button>
        );
      })}
    </div>
  );
}
