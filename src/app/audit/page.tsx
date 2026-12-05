import { FileSearch } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function AuditPage() {
  return (
    <ComingSoon icon={FileSearch} title="Audit log" phase="W5">
      Every prompt, response and routing decision the agent makes across every tool, searchable.
    </ComingSoon>
  );
}
