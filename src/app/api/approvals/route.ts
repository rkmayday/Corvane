import { NextResponse } from "next/server";
import { runs } from "@/lib/engine/store";
import { reduceRun } from "@/lib/run-state";

export const dynamic = "force-dynamic";

/** Every pending approval across all runs. */
export async function GET() {
  const pending = [...runs.values()].flatMap((run) =>
    reduceRun(run.events)
      .approvals.filter((a) => !a.resolved)
      .map((a) => ({ runId: run.id, goal: run.goal, ...a })),
  );
  return NextResponse.json(pending);
}
