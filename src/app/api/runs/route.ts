import { NextResponse } from "next/server";
import { RunRequestSchema, type RunResponse } from "@/lib/run-request";
import { createRun, emit, runs } from "@/lib/engine/store";
import { runMockEngine } from "@/lib/engine/mock";
import { reduceRun } from "@/lib/run-state";
import type { RunEvent } from "@/lib/events";

export const dynamic = "force-dynamic";

/** Start a run. */
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ status: "invalid", issues: [{ path: "", message: "Body must be JSON." }] }, 400);
  }

  const parsed = RunRequestSchema.safeParse(body);
  if (!parsed.success) {
    return json(
      {
        status: "invalid",
        issues: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      },
      422,
    );
  }

  const { goal, stack, mode, budgetUsd } = parsed.data;
  const run = createRun({ goal, stack, mode, budgetUsd });
  emit(run, { type: "run.started", goal, stack, mode, budgetUsd });
  // Fire and forget: the engine streams its progress as events. A1 swaps this for the real orchestrator.
  void runMockEngine(run);

  return json({ status: "accepted", runId: run.id }, 201);
}

/** List runs, newest first. */
export async function GET() {
  const list = [...runs.values()]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((run) => {
      const s = reduceRun(run.events);
      return {
        id: run.id,
        goal: run.goal,
        mode: run.mode,
        createdAt: run.createdAt,
        status: s.status,
        spentUsd: s.spentUsd,
        budgetUsd: s.budgetUsd,
        tasksDone: s.tasks.filter((t) => t.status === "passed").length,
        tasksTotal: s.tasks.length,
        pendingApprovals: s.approvals.filter((a) => !a.resolved).length,
        turns: s.turnCount,
        tools: s.tools,
        tokens: s.tokens,
        spendByTool: spendByTool(run.events),
      };
    });
  return NextResponse.json(list);
}

/** Spend per provider, from the deltas between cost ticks. */
function spendByTool(events: RunEvent[]) {
  const out: Record<string, number> = {};
  let last = 0;
  for (const e of events) {
    if (e.type !== "cost.tick") continue;
    const delta = e.spentUsd - last;
    last = e.spentUsd;
    if (delta > 0) out[e.tool] = Math.round(((out[e.tool] ?? 0) + delta) * 100) / 100;
  }
  return out;
}

function json(body: RunResponse, status: number) {
  return NextResponse.json(body, { status });
}
