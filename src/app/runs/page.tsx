import { Activity } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function RunsPage() {
  return (
    <ComingSoon icon={Activity} title="Runs" phase="W3">
      Every run you start, with its status, spend against cap, and a link into the live Run Theater.
    </ComingSoon>
  );
}
