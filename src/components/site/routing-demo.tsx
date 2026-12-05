"use client";

import * as React from "react";
import { motion } from "motion/react";
import { Check, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ToolId } from "@/lib/events";
import { TOOLS } from "@/lib/tools";
import { cn } from "@/lib/utils";
import { RoutingPulse } from "./routing-pulse";

type Step = { tool: ToolId; label: string; why: string };

const SAMPLES: { prompt: string; steps: Step[] }[] = [
  {
    prompt: "A SaaS waitlist with Stripe billing and a dark dashboard",
    steps: [
      { tool: "openai", label: "Plan the PRD and task graph", why: "Strong, cheap reasoning for decomposition" },
      { tool: "figma", label: "Wireframes and design tokens", why: "Screens and tokens the builders can follow" },
      { tool: "lovable", label: "Scaffold React + Supabase", why: "Portable codebase that syncs to GitHub" },
      { tool: "claude-code", label: "Stripe checkout and webhooks", why: "Repo-wide edits with tests run in a sandbox" },
      { tool: "gemini", label: "Review and diagnose failures", why: "A second model reads the stack traces" },
    ],
  },
  {
    prompt: "An internal admin panel over our Postgres database",
    steps: [
      { tool: "openai", label: "Model the schema and screens", why: "Turns tables into a navigable spec" },
      { tool: "base44", label: "Scaffold with managed auth", why: "Built-in auth and data in one step" },
      { tool: "claude-code", label: "Custom queries and exports", why: "Exact SQL and CSV export logic" },
      { tool: "gemini", label: "Free-tier code review", why: "Catches placeholders before QA" },
    ],
  },
  {
    prompt: "A landing page with a waitlist form, free tools only",
    steps: [
      { tool: "gemini", label: "Plan on a free tier", why: "Free-only mode: no paid models" },
      { tool: "figma", label: "Layout and tokens", why: "Free plan is enough for one page" },
      { tool: "base44", label: "Build and host the form", why: "Free tier covers forms and storage" },
    ],
  },
];

/** Interactive routing preview for visitors: pick a prompt, watch Corvane hand it from tool to tool. */
export function RoutingDemo() {
  const [sample, setSample] = React.useState(0);
  const [step, setStep] = React.useState(-1);
  const [running, setRunning] = React.useState(false);
  const steps = SAMPLES[sample].steps;

  React.useEffect(() => {
    if (!running) return;
    if (step >= steps.length - 1) {
      const t = setTimeout(() => setRunning(false), 1600);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setStep((s) => s + 1), step < 0 ? 200 : 1600);
    return () => clearTimeout(t);
  }, [running, step, steps.length]);

  const active = running && step >= 0 ? steps[step].tool : null;
  const finished = !running && step >= steps.length - 1;

  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1fr_auto]">
      <div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Sample prompt">
          {SAMPLES.map((s, i) => (
            <button
              key={s.prompt}
              role="radio"
              aria-checked={i === sample}
              onClick={() => {
                setSample(i);
                setStep(-1);
                setRunning(false);
              }}
              className={cn(
                "rounded-full border px-3 py-1.5 text-left text-xs transition-colors",
                i === sample ? "border-accent/60 bg-accent-soft text-foreground" : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {s.prompt}
            </button>
          ))}
        </div>

        <ol className="mt-6 space-y-2">
          {steps.map((s, i) => {
            const state = i < step || finished ? "done" : i === step && running ? "active" : "idle";
            return (
              <motion.li
                key={`${sample}-${i}`}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className={cn(
                  "flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors",
                  state === "active" ? "bg-card" : "border-border bg-card/40",
                )}
                style={state === "active" ? { borderColor: TOOLS[s.tool].color, boxShadow: `0 0 30px -12px ${TOOLS[s.tool].color}` } : undefined}
              >
                <span
                  className="grid size-7 shrink-0 place-items-center rounded-md font-mono text-[10px] font-bold"
                  style={{ background: `${TOOLS[s.tool].color}22`, color: TOOLS[s.tool].color }}
                >
                  {state === "done" ? <Check className="size-3.5" /> : TOOLS[s.tool].short}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    {s.label} <span className="text-muted-foreground">→ {TOOLS[s.tool].label}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">{s.why}</p>
                </div>
              </motion.li>
            );
          })}
        </ol>

        <div className="mt-5 flex items-center gap-3">
          <Button
            onClick={() => {
              setStep(-1);
              setRunning(true);
            }}
            disabled={running}
          >
            {finished ? <RotateCcw /> : <Play />}
            {finished ? "Replay routing" : running ? "Routing…" : "Run the demo"}
          </Button>
          <span className="text-xs text-muted-foreground">No sign-in. Nothing is sent anywhere.</span>
        </div>
      </div>

      <div className="mx-auto">
        <RoutingPulse active={running ? active : undefined} auto={!running} size={400} />
      </div>
    </div>
  );
}
