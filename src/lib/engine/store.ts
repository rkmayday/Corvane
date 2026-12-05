/**
 * In-process run store and control primitives shared by engines.
 *
 * The mock engine runs inside the Next.js server process, so state lives on globalThis (survives dev HMR).
 * The real orchestrator (A1) replaces this with Postgres + a worker; the HTTP routes and events stay the same.
 */

import type { ApprovalKind, RunEvent } from "@/lib/events";
import type { Mode } from "@/lib/run-request";

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
export type EventInput = DistributiveOmit<RunEvent, "runId" | "seq" | "at">;

export type ApprovalAnswer = { approved: boolean; note?: string };

export type RunRecord = {
  id: string;
  goal: string;
  stack: string[];
  mode: Mode;
  budgetUsd: number | null;
  spentUsd: number;
  tokens: number;
  createdAt: string;
  events: RunEvent[];
  listeners: Set<(e: RunEvent) => void>;
  paused: boolean;
  cancelled: boolean;
  finished: boolean;
  pauseWaiters: (() => void)[];
  pendingApprovals: Map<string, (a: ApprovalAnswer) => void>;
  steerNotes: string[];
};

/** Thrown inside an engine to end the run with a given outcome. */
export class StopRun extends Error {
  constructor(
    public outcome: "failed" | "cancelled",
    public summary: string,
  ) {
    super(summary);
  }
}

const g = globalThis as unknown as { __corvaneRuns?: Map<string, RunRecord> };
export const runs: Map<string, RunRecord> = (g.__corvaneRuns ??= new Map());

export function createRun(input: {
  goal: string;
  stack: string[];
  mode: Mode;
  budgetUsd: number | null;
}): RunRecord {
  const run: RunRecord = {
    id: crypto.randomUUID(),
    ...input,
    spentUsd: 0,
    tokens: 0,
    createdAt: new Date().toISOString(),
    events: [],
    listeners: new Set(),
    paused: false,
    cancelled: false,
    finished: false,
    pauseWaiters: [],
    pendingApprovals: new Map(),
    steerNotes: [],
  };
  runs.set(run.id, run);
  return run;
}

export function emit(run: RunRecord, input: EventInput): RunEvent {
  const event = { ...input, runId: run.id, seq: run.events.length + 1, at: new Date().toISOString() } as RunEvent;
  run.events.push(event);
  for (const listener of run.listeners) {
    try {
      listener(event);
    } catch {
      // A broken subscriber must never stop the run.
    }
  }
  return event;
}

/** Called by engines between steps: honours pause and cancel. */
export async function checkpoint(run: RunRecord) {
  if (run.cancelled) throw new StopRun("cancelled", "You cancelled the run.");
  while (run.paused) {
    await new Promise<void>((resolve) => run.pauseWaiters.push(resolve));
    if (run.cancelled) throw new StopRun("cancelled", "You cancelled the run.");
  }
}

export function pauseRun(run: RunRecord, by: "user" | "engine", reason: string) {
  if (run.paused || run.finished) return;
  run.paused = true;
  emit(run, { type: "run.paused", by, reason });
}

export function resumeRun(run: RunRecord) {
  if (!run.paused || run.finished) return;
  run.paused = false;
  emit(run, { type: "run.resumed" });
  for (const wake of run.pauseWaiters.splice(0)) wake();
}

export function cancelRun(run: RunRecord) {
  if (run.finished) return;
  run.cancelled = true;
  for (const [id] of run.pendingApprovals) resolveApproval(run, id, false, "Run cancelled");
  for (const wake of run.pauseWaiters.splice(0)) wake();
}

export function steerRun(run: RunRecord, note: string) {
  if (run.finished) return;
  run.steerNotes.push(note);
  emit(run, { type: "user.steered", note });
}

export function requestApproval(
  run: RunRecord,
  a: { kind: ApprovalKind; title: string; detail: string; estimatedCostUsd?: number },
): Promise<ApprovalAnswer> {
  const approvalId = crypto.randomUUID();
  emit(run, { type: "approval.requested", approvalId, ...a });
  return new Promise((resolve) => run.pendingApprovals.set(approvalId, resolve));
}

export function resolveApproval(run: RunRecord, approvalId: string, approved: boolean, note?: string): boolean {
  const resolve = run.pendingApprovals.get(approvalId);
  if (!resolve) return false;
  run.pendingApprovals.delete(approvalId);
  emit(run, { type: "approval.resolved", approvalId, approved, note });
  resolve({ approved, note });
  return true;
}

export function finishRun(
  run: RunRecord,
  outcome: "succeeded" | "failed" | "cancelled",
  summary: string,
) {
  if (run.finished) return;
  run.finished = true;
  emit(run, { type: "run.finished", outcome, summary });
}
