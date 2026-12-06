"use client";

import * as React from "react";
import { AppBanner, AppSection } from "@/components/app-banner";
import { Check, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { BudgetField, parseBudget } from "@/components/command-center/budget-field";
import { ModeSelector } from "@/components/command-center/mode-selector";
import { clearPreferences, DEFAULT_PREFS, loadPreferences, savePreferences, type Preferences } from "@/lib/preferences";
import { STACK_OPTIONS } from "@/lib/run-request";
import { purgeAll } from "@/data/runs";
import { clearVault } from "@/data/vault";
import { cn } from "@/lib/utils";

const ZDR: { id: keyof Preferences["zeroRetention"]; label: string }[] = [
  { id: "anthropic", label: "Anthropic" },
  { id: "openai", label: "OpenAI" },
  { id: "google", label: "Google" },
];

export default function SettingsPage() {
  const [prefs, setPrefs] = React.useState<Preferences>(DEFAULT_PREFS);
  const [saved, setSaved] = React.useState(false);
  React.useEffect(() => setPrefs(loadPreferences()), []);

  const budget = parseBudget(prefs.budget);
  const monthly = parseBudget(prefs.monthlyLimit);
  const update = (p: Partial<Preferences>) => {
    setPrefs((cur) => ({ ...cur, ...p }));
    setSaved(false);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-6">
      <AppBanner src="/arctic/cave-roof.jpg" kicker="Settings" title="Settings" line="Make it *yours*" position="50% 40%">
        Account and sandbox preferences. Defaults apply to every new build.
      </AppBanner>

      <Card n="01" title="Build defaults">
        <Field label="Default mode">
          <ModeSelector value={prefs.mode} onChange={(mode) => update({ mode })} />
        </Field>
        <Field label="Default budget cap per build">
          <BudgetField state={budget} onChange={(raw) => update({ budget: raw })} />
        </Field>
        <Field label="Preferred stack">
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
        </Field>
      </Card>

      <Card n="02" title="Spend">
        <Field label="Global monthly limit">
          <label className={cn("flex h-9 w-40 items-center rounded-md border bg-background pl-3 focus-within:border-accent", monthly.error ? "border-danger" : "border-input")}>
            <span className="text-sm text-muted-foreground">$</span>
            <input
              inputMode="decimal"
              aria-label="Monthly limit in US dollars"
              placeholder="No limit"
              value={prefs.monthlyLimit}
              onChange={(e) => update({ monthlyLimit: e.target.value.replace(/[^\d.]/g, "") })}
              className="h-full w-full bg-transparent px-1.5 text-sm tabular-nums outline-none placeholder:text-muted-foreground/60"
            />
          </label>
          <p className="mt-2 text-xs text-muted-foreground">Shown on Billing. New builds stop when the month reaches it.</p>
        </Field>
      </Card>

      <Card n="03" title="GitHub auto-push">
        <Toggle
          label="Push to GitHub when a build succeeds"
          hint="Uses the GitHub token in your Vault."
          checked={prefs.autoPush.enabled}
          onChange={(enabled) => update({ autoPush: { ...prefs.autoPush, enabled } })}
        />
        <Toggle
          label="Create new repositories as private"
          checked={prefs.autoPush.privateRepo}
          onChange={(privateRepo) => update({ autoPush: { ...prefs.autoPush, privateRepo } })}
          disabled={!prefs.autoPush.enabled}
        />
        <Field label="Branch">
          <input
            value={prefs.autoPush.branch}
            disabled={!prefs.autoPush.enabled}
            onChange={(e) => update({ autoPush: { ...prefs.autoPush, branch: e.target.value.replace(/\s/g, "") } })}
            aria-label="Branch to push to"
            className="h-9 w-48 rounded-md border border-input bg-background px-3 font-mono text-sm outline-none focus:border-accent disabled:opacity-50"
          />
        </Field>
      </Card>

      <Card n="04" title="Zero data retention">
        <p className="-mt-1 mb-2 text-xs text-muted-foreground">
          Ask each provider not to keep your prompts and code, using its zero-retention option where it offers one.
        </p>
        {ZDR.map((z) => (
          <Toggle
            key={z.id}
            label={z.label}
            checked={prefs.zeroRetention[z.id]}
            onChange={(v) => update({ zeroRetention: { ...prefs.zeroRetention, [z.id]: v } })}
          />
        ))}
      </Card>

      <div className="sticky bottom-4 mt-6 flex items-center gap-3 rounded-xl border border-border bg-card/90 p-3 backdrop-blur">
        <Button
          disabled={budget.error !== null || monthly.error !== null}
          onClick={() => {
            savePreferences(prefs);
            setSaved(true);
          }}
        >
          Save settings
        </Button>
        {saved && <span className="text-sm text-success">Saved</span>}
      </div>

      <PurgeSection />
    </div>
  );
}

function PurgeSection() {
  const [open, setOpen] = React.useState(false);
  const [typed, setTyped] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState<string | null>(null);

  async function purge() {
    setBusy(true);
    const deleted = purgeAll();
    clearVault();
    clearPreferences();
    setBusy(false);
    setOpen(false);
    setTyped("");
    setDone(`Deleted ${deleted} projects, all logs, saved settings and connected keys.`);
  }

  return (
    <section className="mt-12 rounded-xl border border-danger/40 bg-danger/5 p-5">
      <h2 className="font-medium text-danger">Purge all data &amp; credentials</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Permanently deletes every project, execution log, sandbox transcript, saved setting and stored API key. This
        can&apos;t be undone.
      </p>
      <Button variant="danger" className="mt-4" onClick={() => setOpen(true)}>
        <Trash2 /> Purge everything
      </Button>
      {done && <p className="mt-3 text-sm text-muted-foreground">{done}</p>}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>Purge everything?</DialogTitle>
          <DialogDescription>
            Every project, log, transcript, setting and stored key is deleted for good. Type <span className="font-mono text-foreground">purge</span> to confirm.
          </DialogDescription>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            aria-label="Type purge to confirm"
            className="mt-4 h-9 w-full rounded-md border border-input bg-background px-3 font-mono text-sm outline-none focus:border-danger"
          />
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" disabled={typed !== "purge" || busy} onClick={purge}>
              Delete everything
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function Card({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <AppSection n={n} title={title} className="mt-12">
      <div className="space-y-6 md:pl-[calc(11px*2+1rem)]">{children}</div>
    </AppSection>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#f3efe6]/50">{label}</p>
      {children}
    </div>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className={cn("flex items-center justify-between gap-4", disabled && "opacity-50")}>
      <span>
        <span className="text-[15px] text-[#f3efe6]">{label}</span>
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-10 shrink-0 rounded-full transition-colors", checked ? "bg-accent" : "bg-muted")}
      >
        <span className={cn("absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left]", checked ? "left-[18px]" : "left-0.5")} />
      </button>
    </label>
  );
}
