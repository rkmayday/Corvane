import { Activity, FileSearch, Inbox, KeyRound, Settings, Sparkles, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; phase?: string };

export const NAV: NavItem[] = [
  { href: "/", label: "Command Center", icon: Sparkles },
  { href: "/runs", label: "Runs", icon: Activity },
  { href: "/approvals", label: "Approvals", icon: Inbox },
  { href: "/audit", label: "Execution log", icon: FileSearch, phase: "W5" },
  { href: "/vault", label: "Vault", icon: KeyRound, phase: "W6" },
  { href: "/settings", label: "Settings", icon: Settings, phase: "W6" },
];
