"use client";

import { useSearchParams } from "next/navigation";
import { RunTheater } from "@/components/theater/run-theater";
import { STATIC_WORKSPACE } from "@/lib/paths";

/** Picks the run: from the path, or from ?id= on the static copy's single workspace page. */
export function WorkspaceView({ projectId }: { projectId: string }) {
  const sp = useSearchParams();
  const runId = projectId === STATIC_WORKSPACE ? (sp.get("id") ?? projectId) : projectId;
  return <RunTheater key={runId} runId={runId} />;
}
