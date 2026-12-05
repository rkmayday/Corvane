import { FileSearch } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function AuditPage() {
  return (
    <ComingSoon icon={FileSearch} title="Execution log" phase="W5">
      How the agent coordinated across tools on every run: each prompt, response and routing decision, searchable and exportable.
    </ComingSoon>
  );
}
