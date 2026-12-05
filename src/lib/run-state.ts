/**
 * Pure reducer: event stream → view state. Used by the Theater (client) and by list endpoints (server),
 * so both always agree on what a run looks like.
 */

import type { ApprovalKind, ArtifactKind, DiffLine, RunEvent, TaskStatus, ToolId } from "./events";
import type { Mode } from "./run-request";

export type RunStatus = "connecting" | "awaiting" | "running" | "paused" | "waiting" | "succeeded" | "failed" | "cancelled";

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
  seq: number;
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

export type FileView = {
  path: string;
  status: "added" | "modified" | "deleted";
  additions: number;
  deletions: number;
  tool: ToolId;
  seq: number;
};

export type DiffView = { seq: number; path: string; tool: ToolId; hunk: DiffLine[] };

export type CritiqueView = { seq: number; taskId: string; tool: ToolId; issue: string; correction: string };

export type BreakerView = {
  taskId: string;
  strikes: number;
  max: number;
  status: "armed" | "tripped" | "cleared";
  diagnosis?: string;
  nextStrategy?: string;
  attempts: { attempt: number; passed: boolean; summary: string }[];
};

export type ScanView = { status: "running" | "clean" | "findings"; scanned: number; total: number; findings: number };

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
  files: FileView[];
  diffs: DiffView[];
  terminal: string[];
  critiques: CritiqueView[];
  preview: { screens: string[]; note: string; version: number } | null;
  scan: ScanView | null;
  /** Three-strike debugging circuit breaker for the task currently being fixed. */
  breaker: BreakerView | null;
  /** seq of the last moment worth a sharp reaction (critique, failed test, breaker). Drives the bird's "alert". */
  lastAlertSeq: number;
  /** Count of Talker turns, for the projects grid. */
  turnCount: number;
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
  files: [],
  diffs: [],
  terminal: [],
  critiques: [],
  preview: null,
  scan: null,
  breaker: null,
  lastAlertSeq: 0,
  turnCount: 0,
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
  "talker.critique",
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
        { key: `${e.taskId}:${e.tool}:${e.turn}`, seq: e.seq, taskId: e.taskId, tool: e.tool, turn: e.turn, prompt: e.prompt, sentAt: e.at },
      ];
      if (!s.tools.includes(e.tool)) s.tools = [...s.tools, e.tool];
      s.activeTool = e.tool;
      s.turnCount = s.turnCount + 1;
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
      s.breaker = {
        ...(s.breaker ?? { taskId: e.taskId, strikes: e.attempts, max: e.attempts, attempts: [] }),
        status: "tripped",
        diagnosis: e.diagnosis,
        nextStrategy: e.nextStrategy,
      };
      s.lastAlertSeq = e.seq;
      break;
    case "fix.attempt": {
      const prev = s.breaker && s.breaker.taskId === e.taskId ? s.breaker : { taskId: e.taskId, strikes: 0, max: e.max, status: "armed" as const, attempts: [] };
      s.breaker = {
        ...prev,
        max: e.max,
        strikes: e.passed ? prev.strikes : Math.min(e.max, prev.strikes + 1),
        status: e.passed ? "cleared" : prev.status,
        attempts: [...prev.attempts, { attempt: e.attempt, passed: e.passed, summary: e.summary }],
      };
      if (!e.passed) s.lastAlertSeq = e.seq;
      break;
    }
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
    case "file.changed": {
      const file: FileView = { path: e.path, status: e.change, additions: e.additions, deletions: e.deletions, tool: e.tool, seq: e.seq };
      const existing = s.files.find((f) => f.path === e.path);
      s.files = existing
        ? s.files.map((f) =>
            f.path === e.path
              ? { ...file, status: f.status === "added" && e.change === "modified" ? "added" : e.change, additions: f.additions + e.additions, deletions: f.deletions + e.deletions }
              : f,
          )
        : [...s.files, file];
      if (e.hunk) s.diffs = [...s.diffs, { seq: e.seq, path: e.path, tool: e.tool, hunk: e.hunk }];
      break;
    }
    case "terminal.output":
      s.terminal = [...s.terminal, ...e.lines].slice(-400);
      break;
    case "talker.critique":
      s.critiques = [...s.critiques, { seq: e.seq, taskId: e.taskId, tool: e.tool, issue: e.issue, correction: e.correction }];
      s.lastAlertSeq = e.seq;
      break;
    case "preview.updated":
      s.preview = { screens: e.screens, note: e.note, version: (s.preview?.version ?? 0) + 1 };
      break;
    case "secret.scan":
      s.scan = { status: e.status, scanned: e.scanned, total: e.total, findings: e.findings };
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
