/**
 * The contract between the engine and the website.
 *
 * The mock engine (W2) and the real orchestrator (A1+) both emit exactly these events over SSE.
 * The UI renders only from this stream, so swapping engines needs no UI changes.
 * Every event is also an audit-log row (policy §1, transparency).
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
  | "deploy_public" // publishing to a public production domain
  | "live_payments" // live payment keys, e.g. Stripe live mode
  | "outbound_message" // external emails or webhooks
  | "tier_upgrade" // moving above the run's current cost mode
  | "budget_extension" // spend would exceed the cap
  | "circuit_breaker"; // same error after 3 automated fix attempts

type Base = { runId: string; seq: number; at: string };

export type RunEvent = Base &
  (
    | { type: "run.started"; goal: string; mode: Mode; budgetUsd: number; sandboxOnly: boolean }
    | { type: "safety.verdict"; decision: "allow" | "allow_sandbox_only" | "refuse"; reason?: string }
    | { type: "task.created"; taskId: string; title: string; dependsOn: string[] }
    | { type: "task.status"; taskId: string; status: TaskStatus; note?: string }
    | { type: "route.decided"; taskId: string; tool: ToolId; model?: string; rationale: string }
    | { type: "turn.sent"; taskId: string; tool: ToolId; turn: number; prompt: string }
    | { type: "turn.received"; taskId: string; tool: ToolId; turn: number; response: string; tokens?: number }
    | { type: "cost.tick"; spentUsd: number; budgetUsd: number; tool: ToolId }
    | {
        type: "approval.requested";
        approvalId: string;
        kind: ApprovalKind;
        title: string;
        /** Plain-English explanation shown to the user. */
        detail: string;
        estimatedCostUsd?: number;
      }
    | { type: "approval.resolved"; approvalId: string; approved: boolean; note?: string }
    | { type: "circuit.tripped"; taskId: string; attempts: number; diagnosis: string }
    | { type: "user.steered"; note: string }
    | { type: "run.paused"; by: "user" | "engine"; reason: string }
    | { type: "run.resumed" }
    | {
        type: "artifact.ready";
        kind: "zip" | "repo" | "preview" | "manifest";
        url: string;
        secretScan: "clean" | "findings";
        licenseCheck: "clean" | "flagged";
      }
    | { type: "run.finished"; outcome: "succeeded" | "failed" | "refused" | "cancelled"; summary: string }
  );

export type RunEventType = RunEvent["type"];
