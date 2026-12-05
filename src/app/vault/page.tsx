import { KeyRound } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function VaultPage() {
  return (
    <ComingSoon icon={KeyRound} title="Vault" phase="W6">
      Your API keys and connected accounts, encrypted at rest and only ever shown as their last four characters.
    </ComingSoon>
  );
}
