import type { ToolId } from "./events";
import type { Mode } from "./run-request";
import type { RunStatus } from "./run-state";

/** Shape returned by GET /api/runs. */
export type RunSummary = {
  id: string;
  goal: string;
  mode: Mode;
  createdAt: string;
  status: RunStatus;
  spentUsd: number;
  budgetUsd: number | null;
  tasksDone: number;
  tasksTotal: number;
  pendingApprovals: number;
  turns: number;
  tools: ToolId[];
  tokens: number;
  spendByTool: Partial<Record<ToolId, number>>;
};
