/**
 * Pure reducer: event stream → view state. Used by the Theater (client) and by list endpoints (server),
 * so both always agree on what a run looks like.
 */

import type { ApprovalKind, ArtifactKind, RunEvent, TaskStatus, ToolId } from "./events";
import type { Mode } from "./run-request";

export type RunStatus = "connecting" | "running" | "paused" | "waiting" | "succeeded" | "failed" | "cancelled";

export type TaskView = {
  id: string;
  title: string;
  dependsOn: string[];
  status: TaskStatus;
  note?: string;
  tool?: ToolId;
  model?: string;
};

export type TurnView = {
  key: string;
  taskId: string;
  tool: ToolId;
  turn: number;
  prompt: string;
  sentAt: string;
  response?: string;
  receivedAt?: string;
  tokens?: number;
};

export type ApprovalView = {
  id: string;
  kind: ApprovalKind;
  title: string;
  detail: string;
  estimatedCostUsd?: number;
  requestedAt: string;
  resolved?: { approved: boolean; note?: string; at: string };
};

export type ArtifactView = { kind: ArtifactKind; label: string; url: string };

export type RunState = {
  lastSeq: number;
  goal: string;
  stack: string[];
  mode: Mode;
  startedAt?: string;
  finishedAt?: string;
  status: RunStatus;
  summary?: string;
  budgetUsd: number | null;
  spentUsd: number;
  tokens: number;
  tasks: TaskView[];
  turns: TurnView[];
  /** Tools in the order they first spoke. */
  tools: ToolId[];
  activeTool?: ToolId;
  approvals: ApprovalView[];
  artifacts: ArtifactView[];
  loops: { taskId: string; attempts: number; diagnosis: string; nextStrategy: string; at: string }[];
  /** Routing decisions, steering, pauses: the narrative column of the Theater. */
  timeline: RunEvent[];
};

export const initialRunState: RunState = {
  lastSeq: 0,
  goal: "",
  stack: [],
  mode: "hybrid",
  status: "connecting",
  budgetUsd: null,
  spentUsd: 0,
  tokens: 0,
  tasks: [],
  turns: [],
  tools: [],
  approvals: [],
  artifacts: [],
  loops: [],
  timeline: [],
};

const TIMELINE_TYPES = new Set<RunEvent["type"]>([
  "run.started",
  "route.decided",
  "loop.detected",
  "approval.requested",
  "approval.resolved",
  "user.steered",
  "run.paused",
  "run.resumed",
  "artifact.ready",
  "run.finished",
]);

function liveStatus(s: RunState): RunStatus {
  if (s.approvals.some((a) => !a.resolved)) return "waiting";
  return s.status === "paused" ? "paused" : "running";
}

export function applyEvent(state: RunState, e: RunEvent): RunState {
  if (e.seq <= state.lastSeq) return state; // dedupe on reconnect
  let s: RunState = { ...state, lastSeq: e.seq };
  if (TIMELINE_TYPES.has(e.type)) s.timeline = [...s.timeline, e];

  switch (e.type) {
    case "run.started":
      s = { ...s, goal: e.goal, stack: e.stack, mode: e.mode, budgetUsd: e.budgetUsd, startedAt: e.at, status: "running" };
      break;
    case "task.created":
      s.tasks = [...s.tasks, { id: e.taskId, title: e.title, dependsOn: e.dependsOn, status: "pending" }];
      break;
    case "task.status":
      s.tasks = s.tasks.map((t) => (t.id === e.taskId ? { ...t, status: e.status, note: e.note ?? t.note } : t));
      break;
    case "route.decided":
      s.tasks = s.tasks.map((t) => (t.id === e.taskId ? { ...t, tool: e.tool, model: e.model } : t));
      break;
    case "turn.sent":
      s.turns = [
        ...s.turns,
        { key: `${e.taskId}:${e.tool}:${e.turn}`, taskId: e.taskId, tool: e.tool, turn: e.turn, prompt: e.prompt, sentAt: e.at },
      ];
      if (!s.tools.includes(e.tool)) s.tools = [...s.tools, e.tool];
      s.activeTool = e.tool;
      break;
    case "turn.received": {
      const key = `${e.taskId}:${e.tool}:${e.turn}`;
      s.turns = s.turns.map((t) =>
        t.key === key ? { ...t, response: e.response, receivedAt: e.at, tokens: e.tokens } : t,
      );
      break;
    }
    case "cost.tick":
      s = { ...s, spentUsd: e.spentUsd, budgetUsd: e.budgetUsd, tokens: e.tokens };
      break;
    case "loop.detected":
      s.loops = [...s.loops, { taskId: e.taskId, attempts: e.attempts, diagnosis: e.diagnosis, nextStrategy: e.nextStrategy, at: e.at }];
      break;
    case "approval.requested":
      s.approvals = [
        ...s.approvals,
        { id: e.approvalId, kind: e.kind, title: e.title, detail: e.detail, estimatedCostUsd: e.estimatedCostUsd, requestedAt: e.at },
      ];
      s.status = "waiting";
      break;
    case "approval.resolved":
      s.approvals = s.approvals.map((a) =>
        a.id === e.approvalId ? { ...a, resolved: { approved: e.approved, note: e.note, at: e.at } } : a,
      );
      s.status = liveStatus(s);
      break;
    case "run.paused":
      s.status = "paused";
      break;
    case "run.resumed":
      s.status = "running";
      s.status = liveStatus(s);
      break;
    case "artifact.ready":
      s.artifacts = [...s.artifacts, { kind: e.kind, label: e.label, url: e.url }];
      break;
    case "run.finished":
      s = { ...s, status: e.outcome, summary: e.summary, finishedAt: e.at, activeTool: undefined };
      break;
    case "user.steered":
      break;
  }
  return s;
}

export function reduceRun(events: RunEvent[]): RunState {
  return events.reduce(applyEvent, initialRunState);
}

export function isFinished(status: RunStatus) {
  return status === "succeeded" || status === "failed" || status === "cancelled";
}
