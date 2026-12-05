"use client";

import * as React from "react";
import type { RunEvent } from "./events";
import { applyEvent, initialRunState, isFinished, type RunState } from "./run-state";

/** Subscribes to a run's SSE stream and folds events into view state. */
export function useRunStream(runId: string) {
  const [state, dispatch] = React.useReducer(applyEvent, initialRunState);
  const [error, setError] = React.useState<string | null>(null);
  // Raw events, kept for time-travel replay.
  const eventsRef = React.useRef<RunEvent[]>([]);

  React.useEffect(() => {
    const source = new EventSource(`/api/runs/${runId}/events`);
    let finished = false;
    source.onmessage = (msg) => {
      const event = JSON.parse(msg.data) as RunEvent;
      const last = eventsRef.current[eventsRef.current.length - 1];
      if (!last || event.seq > last.seq) eventsRef.current.push(event);
      dispatch(event);
      if (event.type === "run.finished") {
        finished = true;
        source.close();
      }
      setError(null);
    };
    source.onerror = () => {
      if (finished) return;
      // EventSource retries on its own; a closed source means the run is gone (e.g. server restarted).
      if (source.readyState === EventSource.CLOSED) setError("Lost the connection to this run.");
      else setError("Reconnecting…");
    };
    return () => source.close();
  }, [runId]);

  return { state, error, events: eventsRef.current };
}

export async function controlRun(runId: string, body: { action: "pause" | "resume" | "cancel" } | { action: "steer"; note: string }) {
  const res = await fetch(`/api/runs/${runId}/control`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.ok;
}

export async function answerApproval(runId: string, approvalId: string, approved: boolean, note?: string) {
  const res = await fetch(`/api/runs/${runId}/approvals/${approvalId}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ approved, note }),
  });
  return res.ok;
}

export type { RunState };
export { isFinished };
