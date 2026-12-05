"use client";

/**
 * THE DATA SEAM. Every screen reads and writes runs through this file and nothing else.
 *
 * Today it is backed by an in-browser scripted demo (`./demo`) so the design can be explored without a backend.
 * To integrate a real engine, re-implement the functions below (keep their names and types) against your API,
 * e.g. POST to start a run, an SSE/WebSocket subscription for events, POSTs for control and approvals.
 * The UI's contract is the event union in `src/lib/events.ts`; see docs/INTEGRATION.md.
 */

import * as React from "react";
import type { RunEvent } from "@/lib/events";
import type { RunRequest } from "@/lib/run-request";
import { reduceRun, type ApprovalView } from "@/lib/run-state";
import type { RunSummary } from "@/lib/run-summary";
import { toMarkdown } from "@/lib/log-format";
import { runDemoScript } from "./demo/script";

/**
 * Which engine drives runs.
 * - "none" (default): no agent is connected. Starting a build creates the run and the workspace waits, empty,
 *   showing where the agent's work will appear. This is the placeholder for the partner's engine.
 * - "demo": the scripted run in ./demo plays instead, for reviewing animations. Opt in with
 *   NEXT_PUBLIC_CORVANE_ENGINE=demo in .env.local.
 */
export const ENGINE: "none" | "demo" = process.env.NEXT_PUBLIC_CORVANE_ENGINE === "demo" ? "demo" : "none";

/** True while runs are the scripted demo (labelled in the UI so it's never mistaken for real output). */
export const IS_PLACEHOLDER = ENGINE === "demo";

/** True when a run is waiting for an agent that isn't connected yet. */
export function isAwaitingAgent(eventCount: number) {
  return ENGINE === "none" && eventCount <= 1;
}
import {
  anyListeners,
  cancelRun,
  createRun,
  emit,
  pauseRun,
  resolveApproval,
  resumeRun,
  runs,
  steerRun,
} from "./demo/store";

// ---------- Commands ----------

/** Start a run and return its id. */
export function startRun(req: RunRequest): string {
  const run = createRun(req);
  emit(run, { type: "run.started", ...req });
  // Integration point: hand the run to the real agent here. Until then it waits (or plays the demo if opted in).
  if (ENGINE === "demo") void runDemoScript(run);
  return run.id;
}

export function controlRun(runId: string, action: "pause" | "resume" | "cancel" | { steer: string }) {
  const run = runs.get(runId);
  if (!run) return false;
  if (action === "pause") pauseRun(run, "user", "Paused by you");
  else if (action === "resume") resumeRun(run);
  else if (action === "cancel") cancelRun(run);
  else steerRun(run, action.steer);
  return true;
}

export function answerApproval(runId: string, approvalId: string, approved: boolean, note?: string) {
  const run = runs.get(runId);
  return run ? resolveApproval(run, approvalId, approved, note) : false;
}

/** Delete every run, log and transcript. */
export function purgeAll() {
  for (const run of runs.values()) cancelRun(run);
  const n = runs.size;
  runs.clear();
  for (const notify of anyListeners) notify();
  return n;
}

// ---------- Queries ----------

/** Subscribe to one run's events. Replays history first, then streams. Returns an unsubscribe. */
export function subscribeToRun(runId: string, onEvent: (e: RunEvent) => void): (() => void) | null {
  const run = runs.get(runId);
  if (!run) return null;
  for (const e of run.events) onEvent(e);
  run.listeners.add(onEvent);
  return () => run.listeners.delete(onEvent);
}

export function getRunEvents(runId: string): RunEvent[] | null {
  return runs.get(runId)?.events ?? null;
}

export function downloadRunLog(runId: string) {
  const events = getRunEvents(runId);
  if (!events) return;
  const url = URL.createObjectURL(new Blob([toMarkdown(events)], { type: "text/markdown" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `corvane-run-${runId.slice(0, 8)}.md` });
  a.click();
  URL.revokeObjectURL(url);
}

function summarize(): RunSummary[] {
  return [...runs.values()]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((run) => {
      const s = reduceRun(run.events);
      const spendByTool: RunSummary["spendByTool"] = {};
      let last = 0;
      for (const e of run.events) {
        if (e.type !== "cost.tick") continue;
        const d = e.spentUsd - last;
        last = e.spentUsd;
        if (d > 0) spendByTool[e.tool] = Math.round(((spendByTool[e.tool] ?? 0) + d) * 100) / 100;
      }
      return {
        id: run.id,
        goal: run.goal,
        mode: run.mode,
        createdAt: run.createdAt,
        status: isAwaitingAgent(run.events.length) ? "awaiting" : s.status,
        spentUsd: s.spentUsd,
        budgetUsd: s.budgetUsd,
        tasksDone: s.tasks.filter((t) => t.status === "passed").length,
        tasksTotal: s.tasks.length,
        pendingApprovals: s.approvals.filter((a) => !a.resolved).length,
        turns: s.turnCount,
        tools: s.tools,
        tokens: s.tokens,
        spendByTool,
      };
    });
}

// Cached snapshots so useSyncExternalStore gets stable references between changes.
let version = 0;
let cachedVersion = -1;
let cachedRuns: RunSummary[] = [];
let cachedApprovals: (ApprovalView & { runId: string; goal: string })[] = [];
anyListeners.add(() => {
  version++;
});

function refresh() {
  if (cachedVersion === version) return;
  cachedVersion = version;
  cachedRuns = summarize();
  cachedApprovals = [...runs.values()].flatMap((run) =>
    reduceRun(run.events)
      .approvals.filter((a) => !a.resolved)
      .map((a) => ({ ...a, runId: run.id, goal: run.goal })),
  );
}

function subscribeAll(cb: () => void) {
  // Throttle to one notification per frame: lists don't need every event.
  let raf = 0;
  const listener = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      cb();
    });
  };
  anyListeners.add(listener);
  return () => {
    anyListeners.delete(listener);
    cancelAnimationFrame(raf);
  };
}

/** All runs, newest first. */
export function useRuns(): RunSummary[] {
  return React.useSyncExternalStore(
    subscribeAll,
    () => (refresh(), cachedRuns),
    () => EMPTY_RUNS,
  );
}

/** Pending approvals across all runs. */
export function usePendingApprovals() {
  return React.useSyncExternalStore(
    subscribeAll,
    () => (refresh(), cachedApprovals),
    () => EMPTY_APPROVALS,
  );
}

const EMPTY_RUNS: RunSummary[] = [];
const EMPTY_APPROVALS: (ApprovalView & { runId: string; goal: string })[] = [];
