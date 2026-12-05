import { NextResponse } from "next/server";
import { z } from "zod";
import { cancelRun, pauseRun, resumeRun, runs, steerRun } from "@/lib/engine/store";

const ControlSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("pause") }),
  z.object({ action: z.literal("resume") }),
  z.object({ action: z.literal("cancel") }),
  z.object({ action: z.literal("steer"), note: z.string().trim().min(1).max(2000) }),
]);

/** Human-in-the-loop controls: pause, resume, cancel, steer. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = runs.get(id);
  if (!run) return NextResponse.json({ error: "Run not found" }, { status: 404 });
  if (run.finished) return NextResponse.json({ error: "Run has finished" }, { status: 409 });

  const parsed = ControlSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid control action" }, { status: 422 });

  const c = parsed.data;
  if (c.action === "pause") pauseRun(run, "user", "Paused by you");
  else if (c.action === "resume") resumeRun(run);
  else if (c.action === "cancel") cancelRun(run);
  else steerRun(run, c.note);

  return NextResponse.json({ ok: true });
}
