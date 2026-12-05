"use client";

import * as React from "react";
import { answerApproval as answer, controlRun as control, subscribeToRun } from "@/data/runs";
import type { RunEvent } from "./events";
import { applyEvent, initialRunState, isFinished, type RunState } from "./run-state";

/**
 * Folds a run's event stream into view state. Events arrive through the data seam (`src/data/runs.ts`);
 * visuals react to this state, they never drive it.
 */
export function useRunStream(runId: string) {
  const [state, dispatch] = React.useReducer(applyEvent, initialRunState);
  const [error, setError] = React.useState<string | null>(null);
  // Raw events, kept for time-travel replay.
  const eventsRef = React.useRef<RunEvent[]>([]);

  React.useEffect(() => {
    eventsRef.current = [];
    const unsubscribe = subscribeToRun(runId, (event) => {
      const last = eventsRef.current[eventsRef.current.length - 1];
      if (!last || event.seq > last.seq) eventsRef.current.push(event);
      dispatch(event);
    });
    setError(unsubscribe ? null : "This project isn't available.");
    return () => unsubscribe?.();
  }, [runId]);

  return { state, error, events: eventsRef.current };
}

export async function controlRun(runId: string, body: { action: "pause" | "resume" | "cancel" } | { action: "steer"; note: string }) {
  return control(runId, body.action === "steer" ? { steer: body.note } : body.action);
}

export async function answerApproval(runId: string, approvalId: string, approved: boolean, note?: string) {
  return answer(runId, approvalId, approved, note);
}

export type { RunState };
export { isFinished };
