import {
  Activity,
  CreditCard,
  FileSearch,
  Inbox,
  KeyRound,
  Plus,
  Settings,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

/** App (signed-in) navigation. */
export const NAV: NavItem[] = [
  { href: "/", label: "New build", icon: Plus },
  { href: "/projects", label: "Projects", icon: Activity },
  { href: "/approvals", label: "Approvals", icon: Inbox },
  { href: "/logs", label: "Execution log", icon: FileSearch },
  { href: "/vault", label: "Vault", icon: KeyRound },
  { href: "/billing", label: "Billing", icon: CreditCard },
  { href: "/settings", label: "Settings", icon: Settings },
];

/** Public site navigation. */
export const SITE_NAV = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/integrations", label: "Integrations" },
  { href: "/templates", label: "Templates" },
  { href: "/pricing", label: "Pricing" },
];

export const LEGAL_PAGES = [
  { href: "/legal/terms", label: "Terms of Service", blurb: "Who owns the code, acceptable use, and AI output disclaimers." },
  { href: "/legal/privacy", label: "Privacy Policy", blurb: "Encryption, data isolation, retention and your purge rights." },
  { href: "/legal/acceptable-use", label: "Acceptable Use", blurb: "What Corvane will not build or do." },
  { href: "/legal/ai-ethics", label: "AI Ethics Charter", blurb: "How the agent is kept safe, transparent and under your control." },
  { href: "/legal/third-party-tos", label: "Third-Party Compliance", blurb: "How Corvane works with Anthropic, OpenAI, Lovable and others." },
  { href: "/legal/security", label: "Security", blurb: "Sandboxing, secret scanning, encryption and disclosure." },
  { href: "/legal/cookies", label: "Cookies", blurb: "Essential cookies and opt-in telemetry." },
];
