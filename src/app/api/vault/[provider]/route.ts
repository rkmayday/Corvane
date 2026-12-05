import { NextResponse } from "next/server";
import { PROVIDER_IDS, type ProviderId } from "@/lib/vault/providers";
import { deleteSecret } from "@/lib/vault/store";

export const runtime = "nodejs";

export async function DELETE(_req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!(PROVIDER_IDS as readonly string[]).includes(provider)) {
    return NextResponse.json({ error: "Unknown provider" }, { status: 404 });
  }
  await deleteSecret(provider as ProviderId);
  return NextResponse.json({ ok: true });
}
