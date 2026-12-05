"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Check, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { GOAL_MAX, GOAL_MIN, STACK_OPTIONS, type Mode, type RunResponse } from "@/lib/run-request";
import { cn } from "@/lib/utils";
import { BudgetField, parseBudget } from "./budget-field";
import { ModeSelector } from "./mode-selector";
import { PaidOptInDialog } from "./paid-opt-in-dialog";
import { RefusalPanel } from "./refusal-panel";

type Stack = (typeof STACK_OPTIONS)[number];

const EXAMPLES = [
  "A SaaS waitlist app with Stripe billing and a dark-mode admin dashboard",
  "A habit tracker with streaks, reminders and a weekly summary chart",
  "A FastAPI service that turns uploaded CSVs into clean, typed JSON",
];

export function CommandCenter() {
  const router = useRouter();
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const [goal, setGoal] = React.useState("");
  const [stack, setStack] = React.useState<Set<Stack>>(new Set());
  const [mode, setMode] = React.useState<Mode>("free");
  const [paidOptIn, setPaidOptIn] = React.useState(false);
  const [pendingMode, setPendingMode] = React.useState<Exclude<Mode, "free"> | null>(null);
  const [budgetRaw, setBudgetRaw] = React.useState("");
  const [attempted, setAttempted] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [result, setResult] = React.useState<RunResponse | null>(null);

  const budget = parseBudget(budgetRaw, mode);
  const goalOk = goal.trim().length >= GOAL_MIN;
  const canStart = goalOk && budget.error === null && !submitting;

  // Auto-grow the goal box.
  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 320)}px`;
  }, [goal]);

  function requestMode(next: Mode) {
    if (next === mode) return;
    if (next === "free") {
      setMode("free");
      setPaidOptIn(false);
    } else {
      setPendingMode(next);
    }
  }

  function toggleStack(s: Stack) {
    setStack((prev) => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next;
    });
  }

  async function start() {
    setAttempted(true);
    if (!canStart || budget.value === null) return;
    setSubmitting(true);
    setResult(null);
    try {
      const res = await fetch("/api/runs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ goal, stack: [...stack], mode, budgetUsd: budget.value, paidOptIn }),
      });
      const data = (await res.json()) as RunResponse;
      if (data.status === "accepted") {
        router.push(`/runs/${data.runId}`);
        return;
      }
      setResult(data);
    } catch {
      setResult({ status: "invalid", issues: [{ path: "", message: "Couldn't reach the server. Try again." }] });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-16 md:pt-24">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <p className="flex items-center justify-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-accent shadow-[0_0_10px_var(--accent)]" />
          Autonomous build agent
        </p>
        <h1 className="mt-4 text-balance text-center text-4xl font-semibold tracking-tight md:text-5xl">
          What should Corvane build?
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-balance text-center text-muted-foreground">
          One goal in. Corvane plans it, routes each piece to the right AI, tests the result and shows you every
          step.
        </p>
      </motion.div>

      <motion.form
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.08 }}
        onSubmit={(e) => {
          e.preventDefault();
          void start();
        }}
        className="mt-10 rounded-xl border border-border bg-card/80 shadow-[0_30px_80px_-40px_var(--glow)] backdrop-blur-xl transition-colors focus-within:border-accent/60"
      >
        <textarea
          ref={textareaRef}
          value={goal}
          onChange={(e) => setGoal(e.target.value.slice(0, GOAL_MAX))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void start();
            }
          }}
          rows={3}
          aria-label="Goal"
          placeholder="Describe the software you want, as if briefing a senior engineer…"
          className="block w-full resize-none bg-transparent px-5 pb-2 pt-5 text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground/70"
        />
        <div className="flex flex-wrap gap-1.5 px-5 pb-4 pt-1" aria-label="Stack preferences">
          {STACK_OPTIONS.map((s) => {
            const on = stack.has(s);
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => toggleStack(s)}
                className={cn(
                  "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-xs transition-colors",
                  on
                    ? "border-accent/60 bg-accent-soft text-foreground"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {on && <Check className="size-3" />}
                {s}
              </button>
            );
          })}
        </div>

        <div className="space-y-5 border-t border-border px-5 py-5">
          <section>
            <h2 className="mb-2 text-xs font-medium text-muted-foreground">Mode</h2>
            <ModeSelector value={mode} onRequest={requestMode} />
          </section>
          <section>
            <h2 className="mb-2 text-xs font-medium text-muted-foreground">Budget cap (required)</h2>
            <BudgetField state={budget} mode={mode} onChange={setBudgetRaw} showError={attempted || budgetRaw !== ""} />
          </section>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-b-xl border-t border-border bg-muted/40 px-5 py-3">
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 text-success" />
            Safety-checked before planning. Deploys and payments always ask you first.
          </p>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
              <Kbd>⌘</Kbd>
              <Kbd>↵</Kbd>
            </span>
            <Button type="submit" disabled={!canStart} aria-label="Start run">
              {submitting ? <Loader2 className="animate-spin" /> : <ArrowUp />}
              Start
            </Button>
          </div>
        </div>
      </motion.form>

      {attempted && !goalOk && (
        <p className="mt-3 text-center text-xs text-danger">Describe the goal in a bit more detail.</p>
      )}

      <AnimatePresence>
        {result?.status === "refused" && (
          <RefusalPanel key="refused" category={result.category} reason={result.reason} onDismiss={() => setResult(null)} />
        )}
        {result?.status === "invalid" && (
          <motion.ul key="invalid"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-4 rounded-xl border border-danger/40 bg-danger/8 p-4 text-sm text-danger"
          >
            {result.issues.map((i, n) => (
              <li key={n}>{i.message}</li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      {goal.trim() === "" && (
        <div className="mt-8">
          <p className="text-center text-xs text-muted-foreground">Try one</p>
          <div className="mt-3 flex flex-col gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => {
                  setGoal(ex);
                  textareaRef.current?.focus();
                }}
                className="rounded-lg border border-border bg-card/50 px-4 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      )}

      <PaidOptInDialog
        mode={pendingMode}
        onCancel={() => setPendingMode(null)}
        onConfirm={() => {
          if (pendingMode) {
            setMode(pendingMode);
            setPaidOptIn(true);
          }
          setPendingMode(null);
        }}
      />
    </div>
  );
}
