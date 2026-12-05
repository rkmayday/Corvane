/**
 * The contract between the engine and the website.
 *
 * The mock engine (W2) and the real orchestrator (A1+) both emit exactly these events over SSE.
 * The UI renders only from this stream, so swapping engines needs no UI changes.
 * The stream doubles as the run's execution log.
 */

import type { Mode } from "./run-request";

export type ToolId =
  | "planner"
  | "claude-code"
  | "openai"
  | "gemini"
  | "oss"
  | "lovable"
  | "base44"
  | "figma"
  | "qa";

export type TaskStatus = "pending" | "running" | "verifying" | "passed" | "failed" | "paused" | "skipped";

export type ApprovalKind =
  | "budget_extension" // the next step would go past the budget cap
  | "loop_escalation"; // loop detection fired and a strategy change didn't fix it

export type ArtifactKind = "repo" | "zip" | "preview";

type Base = { runId: string; seq: number; at: string };

export type RunEvent = Base &
  (
    | { type: "run.started"; goal: string; stack: string[]; mode: Mode; budgetUsd: number | null }
    | { type: "task.created"; taskId: string; title: string; dependsOn: string[] }
    | { type: "task.status"; taskId: string; status: TaskStatus; note?: string }
    | { type: "route.decided"; taskId: string; tool: ToolId; model?: string; rationale: string }
    | { type: "turn.sent"; taskId: string; tool: ToolId; turn: number; prompt: string }
    | { type: "turn.received"; taskId: string; tool: ToolId; turn: number; response: string; tokens?: number }
    | { type: "cost.tick"; spentUsd: number; budgetUsd: number | null; tokens: number; tool: ToolId }
    | { type: "loop.detected"; taskId: string; attempts: number; diagnosis: string; nextStrategy: string }
    | {
        type: "approval.requested";
        approvalId: string;
        kind: ApprovalKind;
        title: string;
        detail: string;
        estimatedCostUsd?: number;
      }
    | { type: "approval.resolved"; approvalId: string; approved: boolean; note?: string }
    | { type: "user.steered"; note: string }
    | { type: "run.paused"; by: "user" | "engine"; reason: string }
    | { type: "run.resumed" }
    | { type: "artifact.ready"; kind: ArtifactKind; label: string; url: string }
    | { type: "run.finished"; outcome: "succeeded" | "failed" | "cancelled"; summary: string }
  );

export type RunEventType = RunEvent["type"];
