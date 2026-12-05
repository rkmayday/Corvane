"use client";

import { motion } from "motion/react";
import { CheckCircle2, CircleDollarSign, Flag, MessageSquareQuote, Package, Pause, Play, Repeat, Route, XCircle } from "lucide-react";
import type { RunEvent } from "@/lib/events";
import { TOOLS } from "@/lib/tools";
import { cn } from "@/lib/utils";

function describe(e: RunEvent, titles: Record<string, string>): { icon: React.ReactNode; title: string; detail?: string; tone?: "warn" | "good" | "bad" } | null {
  switch (e.type) {
    case "run.started":
      return { icon: <Flag />, title: "Run started" };
    case "route.decided":
      return {
        icon: <Route />,
        title: `${titles[e.taskId] ?? e.taskId} → ${TOOLS[e.tool].label}${e.model ? ` (${e.model})` : ""}`,
        detail: e.rationale,
      };
    case "loop.detected":
      return { icon: <Repeat />, title: `Loop detected after ${e.attempts} attempts`, detail: `${e.diagnosis} ${e.nextStrategy}`, tone: "warn" };
    case "approval.requested":
      return { icon: <CircleDollarSign />, title: e.title, tone: "warn" };
    case "approval.resolved":
      return { icon: e.approved ? <CheckCircle2 /> : <XCircle />, title: e.approved ? "You approved" : "You declined", detail: e.note };
    case "user.steered":
      return { icon: <MessageSquareQuote />, title: "You steered", detail: e.note };
    case "run.paused":
      return { icon: <Pause />, title: e.by === "user" ? "You paused the run" : "Engine paused", detail: e.reason };
    case "run.resumed":
      return { icon: <Play />, title: "Resumed" };
    case "artifact.ready":
      return { icon: <Package />, title: `${e.label} ready`, tone: "good" };
    case "run.finished":
      return {
        icon: e.outcome === "succeeded" ? <CheckCircle2 /> : <XCircle />,
        title: `Run ${e.outcome}`,
        detail: e.summary,
        tone: e.outcome === "succeeded" ? "good" : "bad",
      };
    default:
      return null;
  }
}

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function Timeline({ events, titles }: { events: RunEvent[]; titles: Record<string, string> }) {
  return (
    <ol className="space-y-3">
      {[...events].reverse().map((e) => {
        const d = describe(e, titles);
        if (!d) return null;
        return (
          <motion.li key={e.seq} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2.5">
            <span
              className={cn(
                "mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground [&_svg]:size-3.5",
                d.tone === "warn" && "bg-warning/15 text-warning",
                d.tone === "good" && "bg-success/15 text-success",
                d.tone === "bad" && "bg-danger/15 text-danger",
              )}
            >
              {d.icon}
            </span>
            <div className="min-w-0">
              <p className="text-[13px] leading-snug">{d.title}</p>
              {d.detail && <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{d.detail}</p>}
              <p className="mt-0.5 font-mono text-[10px] text-muted-foreground/70">{time(e.at)}</p>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
