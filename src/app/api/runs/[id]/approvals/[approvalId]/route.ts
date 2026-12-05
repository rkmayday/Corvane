import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveApproval, runs } from "@/lib/engine/store";

const AnswerSchema = z.object({ approved: z.boolean(), note: z.string().trim().max(2000).optional() });

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string; approvalId: string }> },
) {
  const { id, approvalId } = await params;
  const run = runs.get(id);
  if (!run) return NextResponse.json({ error: "Run not found" }, { status: 404 });

  const parsed = AnswerSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid answer" }, { status: 422 });

  const ok = resolveApproval(run, approvalId, parsed.data.approved, parsed.data.note || undefined);
  if (!ok) return NextResponse.json({ error: "Approval not pending" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
