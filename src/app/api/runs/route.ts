import { NextResponse } from "next/server";
import { RunRequestSchema, type RunResponse } from "@/lib/run-request";
import { CATEGORY_LABELS, screenGoal } from "@/lib/safety/screen";

/**
 * Start a run. Policy gates are enforced here, on the server, not just in the UI:
 * budget cap present, paid opt-in confirmed, safety screen passed.
 */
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

  const verdict = screenGoal(parsed.data.goal);
  if (verdict.decision === "refuse") {
    return json({ status: "refused", category: CATEGORY_LABELS[verdict.category], reason: verdict.reason }, 200);
  }

  // W2 hands this to the mock engine; A1 hands it to the real orchestrator.
  const runId = crypto.randomUUID();
  return json({ status: "accepted", runId, sandboxOnly: verdict.decision === "allow_sandbox_only" }, 201);
}

function json(body: RunResponse, status: number) {
  return NextResponse.json(body, { status });
}
