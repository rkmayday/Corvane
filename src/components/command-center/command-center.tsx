"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useMotionTemplate, useMotionValue } from "motion/react";
import { Check, Loader2, Rocket, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { GOAL_MAX, GOAL_MIN, RunRequestSchema, STACK_OPTIONS, type Mode, type RunResponse } from "@/lib/run-request";
import { startRun } from "@/data/runs";
import { loadPreferences } from "@/lib/preferences";
import type { Template } from "@/lib/templates";
import { cn } from "@/lib/utils";
import { BudgetField, parseBudget } from "./budget-field";
import { ModeSelector } from "./mode-selector";

type Stack = (typeof STACK_OPTIONS)[number];

const EXAMPLES = [
  "Build and deploy a SaaS waitlist app with Stripe billing and a dark-mode dashboard",
  "A habit tracker with streaks, reminders and a weekly summary chart",
  "A FastAPI service that turns uploaded CSVs into clean, typed JSON",
];

/** The single-prompt goal composer: magnetic spotlight border, stack pills, mode toggle, budget slider, launch. */
export function GoalComposer({ template }: { template?: Template }) {
  const router = useRouter();
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const [goal, setGoal] = React.useState(template?.goal ?? "");
  const [stack, setStack] = React.useState<Set<Stack>>(new Set(template?.stack ?? []));
  const [mode, setMode] = React.useState<Mode>(template?.mode ?? "hybrid");
  const [budgetRaw, setBudgetRaw] = React.useState("");
  const [attempted, setAttempted] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [launching, setLaunching] = React.useState(false);
  const [issues, setIssues] = React.useState<string[]>([]);

  // Saved defaults from Settings, unless a template set them.
  React.useEffect(() => {
    const p = loadPreferences();
    setBudgetRaw(p.budget);
    if (!template) {
      setMode(p.mode);
      setStack(new Set(p.stack));
    }
  }, [template]);

  const budget = parseBudget(budgetRaw);
  const goalOk = goal.trim().length >= GOAL_MIN;
  const canStart = goalOk && budget.error === null && !submitting && !launching;

  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 320)}px`;
  }, [goal]);

  // Magnetic spotlight: a radial glow on the border that follows the cursor.
  const mx = useMotionValue(-400);
  const my = useMotionValue(-400);
  const spotlight = useMotionTemplate`radial-gradient(22rem circle at ${mx}px ${my}px, color-mix(in srgb, var(--accent) 55%, transparent), transparent 65%)`;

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
    if (!canStart) return;
    setSubmitting(true);
    setIssues([]);
    try {
      const parsed = RunRequestSchema.safeParse({ goal, stack: [...stack], mode, budgetUsd: budget.value });
      const data: RunResponse = parsed.success
        ? { status: "accepted", runId: startRun(parsed.data) }
        : { status: "invalid", issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) };
      if (data.status === "accepted") {
        // Particle launch: the bar compresses into an orb that shoots up into the workspace.
        setLaunching(true);
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        setTimeout(() => router.push(`/workspace/${data.runId}`), reduce ? 0 : 900);
        return;
      }
      setIssues(data.issues.map((i) => i.message));
    } catch {
      setIssues(["Couldn't reach the server. Try again."]);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative w-full">
      <AnimatePresence>
        {launching && (
          <motion.div
            key="orb"
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 z-20 -ml-7 -mt-7 size-14 rounded-full bg-accent"
            style={{ boxShadow: "0 0 40px 12px var(--accent), 0 0 120px 40px color-mix(in srgb, var(--accent) 40%, transparent)" }}
            initial={{ scale: 0, opacity: 0, y: 0 }}
            animate={{ scale: [0, 1.2, 0.6], opacity: [0, 1, 1], y: [0, 0, -900] }}
            transition={{ duration: 0.9, times: [0, 0.35, 1], ease: "easeIn" }}
          />
        )}
      </AnimatePresence>

      <motion.form
        onSubmit={(e) => {
          e.preventDefault();
          void start();
        }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          mx.set(e.clientX - r.left);
          my.set(e.clientY - r.top);
        }}
        onPointerLeave={() => {
          mx.set(-400);
          my.set(-400);
        }}
        animate={launching ? { scaleX: 0.06, scaleY: 0.12, opacity: 0 } : { scaleX: 1, scaleY: 1, opacity: 1 }}
        transition={{ duration: 0.4, ease: [0.7, 0, 0.84, 0] }}
        className="group relative rounded-2xl p-px text-left"
      >
        <div aria-hidden className="absolute inset-0 rounded-2xl bg-border" />
        <motion.div
          aria-hidden
          className="absolute inset-0 rounded-2xl opacity-0 transition-opacity duration-300 group-focus-within:opacity-60 group-hover:opacity-100"
          style={{ background: spotlight }}
        />
        <div className="relative rounded-[15px] bg-card shadow-[0_30px_80px_-40px_var(--glow)]">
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
                    on ? "border-accent/60 bg-accent-soft text-foreground" : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {on && <Check className="size-3" />}
                  {s}
                </button>
              );
            })}
          </div>

          <div className="grid gap-5 border-t border-border px-5 py-5 md:grid-cols-2">
            <section>
              <h2 className="mb-2 text-xs font-medium text-muted-foreground">Model mode</h2>
              <ModeSelector value={mode} onChange={setMode} />
            </section>
            <section>
              <h2 className="mb-2 text-xs font-medium text-muted-foreground">Hard budget cap</h2>
              <BudgetField state={budget} onChange={setBudgetRaw} />
            </section>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-b-[15px] border-t border-border bg-muted/40 px-5 py-3">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Workflow className="size-3.5 text-accent" />
              Runs on its own. Pause or steer it any time.
            </p>
            <div className="flex items-center gap-3">
              <span className="hidden items-center gap-1 text-xs text-muted-foreground sm:flex">
                <Kbd>⌘</Kbd>
                <Kbd>↵</Kbd>
              </span>
              <Button type="submit" disabled={!canStart} aria-label="Launch agent">
                {submitting || launching ? <Loader2 className="animate-spin" /> : <Rocket />}
                Launch agent
              </Button>
            </div>
          </div>
        </div>
      </motion.form>

      {attempted && !goalOk && <p className="mt-3 text-center text-xs text-danger">Describe the goal in a bit more detail.</p>}

      <AnimatePresence>
        {issues.length > 0 && (
          <motion.ul
            key="issues"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-4 rounded-xl border border-danger/40 bg-danger/10 p-4 text-sm text-danger"
          >
            {issues.map((m, n) => (
              <li key={n}>{m}</li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      {goal.trim() === "" && !launching && (
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => {
                setGoal(ex);
                textareaRef.current?.focus();
              }}
              className="rounded-full border border-border bg-card/50 px-3.5 py-1.5 text-xs text-muted-foreground transition-colors hover:border-accent/50 hover:text-foreground"
            >
              {ex}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
