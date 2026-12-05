import { NextResponse } from "next/server";
import { cancelRun, runs } from "@/lib/engine/store";
import { purgeVault } from "@/lib/vault/store";

export const runtime = "nodejs";

/** Purge all data & credentials: every run, log and transcript in memory, and every stored key. */
export async function POST() {
  for (const run of runs.values()) cancelRun(run);
  const count = runs.size;
  runs.clear();
  await purgeVault();
  return NextResponse.json({ ok: true, runsDeleted: count });
}
