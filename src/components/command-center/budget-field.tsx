"use client";

import { BUDGET_MAX, type Mode } from "@/lib/run-request";
import { cn } from "@/lib/utils";

const PRESETS = [5, 20, 50];

export type BudgetState = { raw: string; value: number | null; error: string | null };

export function parseBudget(raw: string, mode: Mode): BudgetState {
  if (raw.trim() === "") return { raw, value: null, error: "Set a budget cap to start." };
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return { raw, value: null, error: "Enter a dollar amount." };
  if (value > BUDGET_MAX) return { raw, value: null, error: `Cap is limited to $${BUDGET_MAX} per run.` };
  if (mode !== "free" && value <= 0) return { raw, value: null, error: "Paid modes need a cap above $0." };
  return { raw, value, error: null };
}

export function BudgetField({
  state,
  mode,
  onChange,
  showError,
}: {
  state: BudgetState;
  mode: Mode;
  onChange: (raw: string) => void;
  showError: boolean;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <label
          className={cn(
            "flex h-9 items-center rounded-md border bg-background pl-3 transition-colors focus-within:border-accent",
            showError && state.error ? "border-danger" : "border-input",
          )}
        >
          <span className="text-sm text-muted-foreground">$</span>
          <input
            inputMode="decimal"
            aria-label="Budget cap in US dollars"
            aria-invalid={Boolean(showError && state.error)}
            placeholder={mode === "free" ? "0" : "20"}
            value={state.raw}
            onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ""))}
            className="h-full w-20 bg-transparent px-1.5 text-sm tabular-nums outline-none placeholder:text-muted-foreground/60"
          />
        </label>
        {mode === "free" && (
          <button
            type="button"
            onClick={() => onChange("0")}
            className="h-9 rounded-md border border-border px-3 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            $0
          </button>
        )}
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => onChange(String(p))}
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
      <p className={cn("mt-2 text-xs", showError && state.error ? "text-danger" : "text-muted-foreground")}>
        {showError && state.error
          ? state.error
          : "Hard ceiling. The run pauses and asks you before it would go over."}
      </p>
    </div>
  );
}
