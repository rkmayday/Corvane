"use client";

import * as React from "react";
import { motion } from "motion/react";
import type { BirdMood } from "@/components/bird/bird";
import { RavenPerch3D } from "@/components/raven/raven-perch-3d";
import type { RunState } from "@/lib/run-state";
import { TOOLS } from "@/lib/tools";

/** Pure: run state -> what the bird should be doing and the one-line caption under it. */
export function birdMoodFor(s: RunState, alerting: boolean): { mood: BirdMood; label: string; detail?: string } {
  const pending = s.approvals.find((a) => !a.resolved);
  const live = [...s.turns].reverse().find((t) => t.response === undefined);
  const running = s.tasks.find((t) => t.status === "running" || t.status === "verifying");

  if (s.status === "awaiting") return { mood: "listening", label: "Waiting for an agent", detail: "Ready the moment one is connected." };
  if (s.status === "succeeded") return { mood: "perched", label: "Verified", detail: "Every check passed." };
  if (s.status === "failed" || s.status === "cancelled") return { mood: "listening", label: s.status === "failed" ? "Stopped" : "Cancelled", detail: s.summary };
  if (s.breaker?.status === "tripped" && pending?.kind === "loop_escalation") {
    return { mood: "alert", label: "Circuit breaker tripped", detail: "Paused after 3 failed fixes. Needs your call." };
  }
  if (pending) return { mood: "listening", label: "Waiting for you", detail: pending.title };
  if (s.status === "paused") return { mood: "listening", label: "Paused", detail: "Listening for your steer." };
  if (alerting) {
    const c = s.critiques.at(-1);
    return { mood: "alert", label: "Caught something", detail: c && c.seq === s.lastAlertSeq ? c.issue : "A check failed. Routing a fix." };
  }
  if (s.status === "connecting" || !running) return { mood: "listening", label: "Listening", detail: s.goal || undefined };
  if (running.id === "plan") return { mood: "planning", label: "Planning", detail: running.title };
  if (live) return { mood: "negotiating", label: `Talking to ${TOOLS[live.tool].label}`, detail: running.title };
  return { mood: "planning", label: "Thinking", detail: running.title };
}

type Shown = { mood: BirdMood; label: string; detail?: string };

/** Moods that must show immediately; everything else has to hold steady before the bird changes. */
const URGENT: BirdMood[] = ["alert", "perched"];
const SETTLE_MS = 700;

/**
 * The workspace's living bird and its caption. Moods are discrete and derived from state. Two rules keep it calm:
 * "alert" is held for a moment after each catch so the reaction is visible, and routine moods (planning vs
 * negotiating between turns) must hold for SETTLE_MS before they show, so the bird never twitches on every event.
 */
export function BirdStatus({ state, compact = false }: { state: RunState; compact?: boolean }) {
  const [alerting, setAlerting] = React.useState(false);
  React.useEffect(() => {
    if (!state.lastAlertSeq) return;
    setAlerting(true);
    const t = setTimeout(() => setAlerting(false), 2200);
    return () => clearTimeout(t);
  }, [state.lastAlertSeq]);

  const next = birdMoodFor(state, alerting);
  const [shown, setShown] = React.useState<Shown>(next);
  const nextKey = `${next.mood}|${next.label}|${next.detail ?? ""}`;
  React.useEffect(() => {
    const waitingOnUser = next.label === "Waiting for you" || next.label === "Circuit breaker tripped";
    if (URGENT.includes(next.mood) || waitingOnUser) {
      setShown(next);
      return;
    }
    const t = setTimeout(() => setShown(next), SETTLE_MS);
    return () => clearTimeout(t);
    // nextKey captures every field of `next`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextKey]);

  const { mood, label, detail } = shown;
  const tone = mood === "alert" ? "text-warning" : mood === "perched" ? "text-success" : "text-foreground";

  return (
    <div className="glass lit flex flex-col items-center overflow-hidden rounded-2xl px-3 pb-4 pt-2">
      <div data-flight-origin>
        <RavenPerch3D mood={mood} size={compact ? 170 : 220} title={`Corvane: ${label}`} />
      </div>
      <div className="mt-1 w-full text-center" aria-live="polite">
        <motion.p key={label} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className={`text-sm font-medium ${tone}`}>
          {label}
        </motion.p>
        {detail && <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{detail}</p>}
      </div>
    </div>
  );
}
