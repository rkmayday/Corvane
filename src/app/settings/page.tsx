"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BudgetField, parseBudget } from "@/components/command-center/budget-field";
import { ModeSelector } from "@/components/command-center/mode-selector";
import { DEFAULT_PREFS, loadPreferences, savePreferences, type Preferences } from "@/lib/preferences";
import { STACK_OPTIONS } from "@/lib/run-request";
import { cn } from "@/lib/utils";

export default function SettingsPage() {
  const [prefs, setPrefs] = React.useState<Preferences>(DEFAULT_PREFS);
  const [saved, setSaved] = React.useState(false);
  React.useEffect(() => setPrefs(loadPreferences()), []);

  const budget = parseBudget(prefs.budget);
  const update = (p: Partial<Preferences>) => {
    setPrefs((cur) => ({ ...cur, ...p }));
    setSaved(false);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 md:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">Defaults for every new run. You can still change them per run.</p>

      <div className="mt-8 space-y-8 rounded-xl border border-border bg-card/60 p-6">
        <section>
          <h2 className="mb-2 text-sm font-medium">Default mode</h2>
          <ModeSelector value={prefs.mode} onChange={(mode) => update({ mode })} />
        </section>
        <section>
          <h2 className="mb-2 text-sm font-medium">Default budget cap</h2>
          <BudgetField state={budget} onChange={(raw) => update({ budget: raw })} />
        </section>
        <section>
          <h2 className="mb-2 text-sm font-medium">Preferred stack</h2>
          <div className="flex flex-wrap gap-1.5">
            {STACK_OPTIONS.map((s) => {
              const on = prefs.stack.includes(s);
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={on}
                  onClick={() => update({ stack: on ? prefs.stack.filter((x) => x !== s) : [...prefs.stack, s] })}
                  className={cn(
                    "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-xs transition-colors",
                    on ? "border-accent/60 bg-accent-soft text-foreground" : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {on && <Check className="size-3" />}
                  {s}
                </button>
              );
            })}
          </div>
        </section>
        <div className="flex items-center gap-3 border-t border-border pt-6">
          <Button
            disabled={budget.error !== null}
            onClick={() => {
              savePreferences(prefs);
              setSaved(true);
            }}
          >
            Save defaults
          </Button>
          {saved && <span className="text-sm text-success">Saved</span>}
        </div>
      </div>
    </div>
  );
}
