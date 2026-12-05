import { RunTheater } from "@/components/theater/run-theater";

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RunTheater runId={id} />;
}
