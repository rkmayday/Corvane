import { NextResponse } from "next/server";
import { z } from "zod";
import { PROVIDER_IDS } from "@/lib/vault/providers";
import { listEntries, putSecret } from "@/lib/vault/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Masked list: provider, last 4 characters, when added. Never the secret. */
export async function GET() {
  return NextResponse.json(await listEntries());
}

const PutSchema = z.object({ provider: z.enum(PROVIDER_IDS), secret: z.string().trim().min(8).max(4096) });

export async function POST(req: Request) {
  const parsed = PutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Paste the full key (at least 8 characters)." }, { status: 422 });
  await putSecret(parsed.data.provider, parsed.data.secret);
  return NextResponse.json({ ok: true });
}
