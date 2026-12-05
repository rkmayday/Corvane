import type { Metadata } from "next";
import { RunTheater } from "@/components/theater/run-theater";

export const metadata: Metadata = { title: "Workspace" };

export default async function WorkspacePage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  return <RunTheater runId={projectId} />;
}
