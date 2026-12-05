"use client";

import * as React from "react";
import { motion, useSpring, useTransform } from "motion/react";
import { CircleStop, Lock, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MODES } from "@/lib/run-request";
import { isFinished, type RunState, type RunStatus } from "@/lib/run-state";
import { StrikeMeter } from "./gates";
import { IS_PLACEHOLDER } from "@/data/runs";
import { cn, formatUsd } from "@/lib/utils";

const STATUS: Record<RunStatus, { label: string; className: string; pulse?: boolean }> = {
  connecting: { label: "Connecting", className: "text-muted-foreground bg-muted" },
  awaiting: { label: "Awaiting agent", className: "text-muted-foreground bg-white/[0.06]" },
  running: { label: "Running", className: "text-accent bg-accent-soft", pulse: true },
  paused: { label: "Paused", className: "text-warning bg-warning/15" },
  waiting: { label: "Needs you", className: "text-warning bg-warning/15", pulse: true },
  succeeded: { label: "Succeeded", className: "text-success bg-success/15" },
  failed: { label: "Failed", className: "text-danger bg-danger/15" },
  cancelled: { label: "Cancelled", className: "text-muted-foreground bg-muted" },
};

export function StatusPill({ status }: { status: RunStatus }) {
  const s = STATUS[status];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium", s.className)}>
      <span className={cn("size-1.5 rounded-full bg-current", s.pulse && "animate-pulse")} />
      {s.label}
    </span>
  );
}

function useElapsed(start?: string, end?: string) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    if (end) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [end]);
  if (!start) return "0:00";
  const ms = Math.max(0, (end ? Date.parse(end) : now) - Date.parse(start));
  const total = Math.floor(ms / 1000);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function RunHeader({
  state,
  onPause,
  onResume,
  onCancel,
  busy,
}: {
  state: RunState;
  onPause: () => void;
  onResume: () => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const elapsed = useElapsed(state.startedAt, state.finishedAt);
  const done = isFinished(state.status);
  const mode = MODES.find((m) => m.id === state.mode)?.label;

  return (
    <div className="sticky top-14 z-20 flex flex-col gap-4 border-b border-white/[0.06] bg-background/70 px-4 py-4 backdrop-blur-2xl md:px-6 lg:flex-row lg:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status={state.status} />
          <span className="text-xs text-muted-foreground">{mode}</span>
          {state.status !== "awaiting" && <span className="font-mono text-xs tabular-nums text-muted-foreground">{elapsed}</span>}
          <StrikeMeter breaker={state.breaker} />
          {IS_PLACEHOLDER && (
            <span
              className="rounded-full border border-dashed border-white/20 px-2 py-0.5 text-[11px] text-muted-foreground"
              title="No AI is connected. This run is a scripted placeholder; the real agent plugs in at src/data/runs.ts."
            >
              Placeholder run · no AI connected
            </span>
          )}
        </div>
        <h1 className="mt-1.5 truncate text-lg font-semibold tracking-tight" title={state.goal}>
          {state.goal || "Loading run…"}
        </h1>
      </div>
      <div className="flex items-center gap-4">
        <SpendGauge spent={state.spentUsd} budget={state.budgetUsd} tokens={state.tokens} lockKey={state.loops.length} />
        {!done && (
          <div className="flex gap-2">
            {state.status === "awaiting" ? null : state.status === "paused" ? (
              <Button size="sm" onClick={onResume} disabled={busy}>
                <Play /> Resume
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={onPause} disabled={busy || state.status === "connecting"}>
                <Pause /> Pause
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={onCancel} disabled={busy} aria-label="Cancel run">
              <CircleStop />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Spring-loaded spend gauge: the fill springs to the new spend, turns from emerald to amber at 80% of the cap,
 * and snaps shut with a metallic jolt whenever loop detection trips the breaker.
 */
function SpendGauge({ spent, budget, tokens, lockKey }: { spent: number; budget: number | null; tokens: number; lockKey: number }) {
  const pct = budget ? Math.min(1, spent / budget) : 0;
  const width = useSpring(0, { stiffness: 140, damping: 18 });
  React.useEffect(() => width.set(pct * 100), [pct, width]);
  const widthPct = useTransform(width, (v) => `${v}%`);
  const hot = pct >= 0.8;

  const [locked, setLocked] = React.useState(false);
  React.useEffect(() => {
    if (lockKey === 0) return;
    setLocked(true);
    const t = setTimeout(() => setLocked(false), 2600);
    return () => clearTimeout(t);
  }, [lockKey]);

  return (
    <motion.div
      key={lockKey}
      animate={lockKey ? { x: [0, -3, 3, -2, 2, 0] } : undefined}
      transition={{ duration: 0.35 }}
      className={cn(
        "w-52 rounded-full border px-3 py-1.5 transition-colors",
        locked ? "border-zinc-400/60 bg-[linear-gradient(135deg,#3f3f46,#18181b,#52525b)]" : "border-border bg-card/80",
      )}
      aria-label={`Spend ${formatUsd(spent)}${budget ? ` of ${formatUsd(budget)}` : ""}`}
    >
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="flex items-center gap-1 font-mono tabular-nums text-foreground">
          {locked && <Lock className="size-3 text-zinc-300" />}
          {formatUsd(spent)}
        </span>
        <span className="font-mono tabular-nums text-muted-foreground">
          {budget ? `/ ${formatUsd(budget)}` : `${(tokens / 1000).toFixed(1)}k tok`}
        </span>
      </div>
      <div className="mt-1 h-1 overflow-hidden rounded-full bg-muted">
        <motion.div
          className="h-full rounded-full"
          style={{ width: budget ? widthPct : "0%", background: locked ? "#a1a1aa" : hot ? "var(--warning)" : "#34d399" }}
        />
      </div>
    </motion.div>
  );
}
