import { Inbox } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function ApprovalsPage() {
  return (
    <ComingSoon icon={Inbox} title="Approvals" phase="W4">
      Anything that needs your say before it happens: public deploys, live payment keys, outbound email or
      webhooks, paid-tier upgrades, and runs paused after three failed fix attempts.
    </ComingSoon>
  );
}
