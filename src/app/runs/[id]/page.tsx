import { Activity } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <ComingSoon icon={Activity} title={`Run ${id.slice(0, 8)}`} phase="W3">
      Your run was accepted and passed the safety check. The live Run Theater that streams it lands in W3.
    </ComingSoon>
  );
}
