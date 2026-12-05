"use client";

import { cn } from "@/lib/utils";

const PRESETS = [5, 20, 50];

export type BudgetState = { raw: string; value: number | null; error: string | null };

/** Blank means no cap. */
export function parseBudget(raw: string): BudgetState {
  if (raw.trim() === "") return { raw, value: null, error: null };
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) return { raw, value: null, error: "Enter a dollar amount above $0, or leave it blank." };
  if (value > 10_000) return { raw, value: null, error: "That's above the $10,000 limit." };
  return { raw, value, error: null };
}

export function BudgetField({ state, onChange }: { state: BudgetState; onChange: (raw: string) => void }) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={state.value ?? 0}
          onChange={(e) => onChange(e.target.value === "0" ? "" : e.target.value)}
          aria-label="Hard budget cap"
          aria-valuetext={state.value ? `$${state.value}` : "No cap"}
          className="h-1.5 flex-1 cursor-pointer accent-[var(--accent)]"
        />
        <span className="w-16 text-right font-mono text-sm tabular-nums">{state.value ? `$${state.value}` : "No cap"}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label
          className={cn(
            "flex h-9 items-center rounded-md border bg-background pl-3 transition-colors focus-within:border-accent",
            state.error ? "border-danger" : "border-input",
          )}
        >
          <span className="text-sm text-muted-foreground">$</span>
          <input
            inputMode="decimal"
            aria-label="Budget cap in US dollars"
            aria-invalid={Boolean(state.error)}
            placeholder="No cap"
            value={state.raw}
            onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
            className="h-full w-20 bg-transparent px-1.5 text-sm tabular-nums outline-none placeholder:text-muted-foreground/60"
          />
        </label>
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(state.value === p ? "" : String(p))}
            className={cn(
              "h-9 rounded-md border px-3 text-sm tabular-nums transition-colors",
              state.value === p
                ? "border-accent bg-accent-soft text-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            ${p}
          </button>
        ))}
      </div>
      <p className={cn("mt-2 text-xs", state.error ? "text-danger" : "text-muted-foreground")}>
        {state.error ?? "Optional. With a cap set, Corvane asks you before spending past it."}
      </p>
    </div>
  );
}
