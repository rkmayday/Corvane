import { KeyRound } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export default function VaultPage() {
  return (
    <ComingSoon icon={KeyRound} title="Vault" phase="W6">
      Bring your own keys (Anthropic, OpenAI, Google) and connect GitHub, Lovable, Base44 and Figma. Encrypted at rest.
    </ComingSoon>
  );
}
