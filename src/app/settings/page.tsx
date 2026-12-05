import { Settings } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function SettingsPage() {
  return (
    <ComingSoon icon={Settings} title="Settings" phase="W6">
      Default mode, budget cap and stack preferences, plus routing preferences per tool.
    </ComingSoon>
  );
}
