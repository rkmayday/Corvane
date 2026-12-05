"use client";

import { motion } from "motion/react";
import { Check, Circle, Loader2, Pause, RefreshCw, X, Minus } from "lucide-react";
import type { TaskStatus } from "@/lib/events";
import type { TaskView } from "@/lib/run-state";
import { toolColor } from "@/lib/tools";
import { cn } from "@/lib/utils";
import { ToolChip } from "./tool-badge";

const ICON: Record<TaskStatus, { icon: React.ReactNode; ring: string }> = {
  pending: { icon: <Circle className="size-3" />, ring: "text-muted-foreground border-border" },
  running: { icon: <Loader2 className="size-3 animate-spin" />, ring: "text-accent border-accent/50" },
  verifying: { icon: <RefreshCw className="size-3 animate-spin [animation-duration:2s]" />, ring: "text-warning border-warning/50" },
  passed: { icon: <Check className="size-3" />, ring: "text-success border-success/50 bg-success/10" },
  failed: { icon: <X className="size-3" />, ring: "text-danger border-danger/50 bg-danger/10" },
  paused: { icon: <Pause className="size-3" />, ring: "text-warning border-warning/50" },
  skipped: { icon: <Minus className="size-3" />, ring: "text-muted-foreground border-border" },
};

export function TaskTree({ tasks }: { tasks: TaskView[] }) {
  if (tasks.length === 0) {
    return <p className="px-1 text-sm text-muted-foreground">The planner is breaking the goal into tasks…</p>;
  }
  return (
    <ol className="relative">
      {tasks.map((t, i) => {
        const s = ICON[t.status];
        const last = i === tasks.length - 1;
        return (
          <motion.li
            key={t.id}
            layout
            initial={{ opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            className="relative flex gap-3 pb-5"
          >
            {!last && (
              <span
                className="absolute left-[11px] top-6 h-[calc(100%-18px)] w-px bg-border"
                style={t.tool && t.status === "passed" ? { background: toolColor(t.tool, 0.5) } : undefined}
                aria-hidden
              />
            )}
            <span
              className={cn("relative z-10 grid size-6 shrink-0 place-items-center rounded-full border-2 bg-card", s.ring)}
              style={t.tool && t.status !== "pending" ? { borderColor: toolColor(t.tool, 0.85), boxShadow: t.status === "running" ? `0 0 12px ${toolColor(t.tool, 0.6)}` : undefined } : undefined}
            >
              {s.icon}
            </span>
            <div className="min-w-0 pt-0.5">
              <p className={cn("text-sm leading-snug", t.status === "pending" ? "text-muted-foreground" : "text-foreground")}>
                {t.title}
              </p>
              {t.tool && (
                <div className="mt-1.5">
                  <ToolChip tool={t.tool} model={t.model} />
                </div>
              )}
              {t.note && <p className="mt-1 text-xs text-muted-foreground">{t.note}</p>}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
