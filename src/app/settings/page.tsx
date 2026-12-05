import { Settings } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function SettingsPage() {
  return (
    <ComingSoon icon={Settings} title="Settings" phase="W6">
      Zero-retention preferences per provider, default budget and mode, and one-click purge of everything.
    </ComingSoon>
  );
}
