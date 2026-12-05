/**
 * Legal & Trust Center content. DRAFTS: written as a starting point, not reviewed by a lawyer.
 * Bracketed values like [COMPANY LEGAL NAME] must be filled in before publishing.
 * "status" marks commitments as in place today or planned, so the pages never claim more than the product does.
 */

export type Status = "In place" | "Planned";
export type LegalSection = { heading: string; paragraphs?: string[]; items?: string[]; status?: Status };
export type LegalDoc = { slug: string; title: string; summary: string; updated: string; sections: LegalSection[] };

const UPDATED = "December 5, 2026";

export const LEGAL_DOCS: LegalDoc[] = [
  {
    slug: "terms",
    title: "Terms of Service",
    summary: "You own what Corvane builds. Use it lawfully. AI output can be wrong, so review it before you rely on it.",
    updated: UPDATED,
    sections: [
      {
        heading: "Who we are",
        paragraphs: [
          "Corvane is operated by [COMPANY LEGAL NAME] (\"Corvane\", \"we\"). These terms govern your use of the Corvane website and app. By using Corvane you agree to them.",
        ],
      },
      {
        heading: "You own your code",
        paragraphs: [
          "Everything Corvane generates for you, including source code, designs, documents and deployment configuration, belongs to you: 100% of the intellectual property, with no license back to us beyond what we need to run the service for you.",
          "Third-party libraries and templates that end up in your project stay under their own licenses.",
        ],
      },
      {
        heading: "Acceptable use",
        paragraphs: ["You agree to follow the Acceptable Use Policy. We may stop a build, or suspend an account, that breaks it."],
      },
      {
        heading: "Third-party AI services",
        paragraphs: [
          "Corvane coordinates tools run by other companies (for example Anthropic, OpenAI, Google, Lovable, Base44 and Figma). Their uptime, pricing, limits and terms are outside our control, and your use of them through Corvane is also governed by their terms.",
        ],
      },
      {
        heading: "AI output disclaimer",
        paragraphs: [
          "AI-generated code can contain bugs, security flaws or licensing issues even after Corvane's automated checks. Review and test it before you deploy it or rely on it. The service is provided \"as is\" without warranties of any kind, to the extent the law allows.",
        ],
      },
      {
        heading: "Spend and billing",
        paragraphs: [
          "On your own API keys, providers bill you directly and Corvane adds no markup. Budget caps limit what a build may spend, but you remain responsible for charges from providers you connect.",
        ],
      },
      {
        heading: "Liability",
        paragraphs: ["To the extent the law allows, our total liability is limited to [LIABILITY CAP]. Nothing here limits liability that cannot be limited by law."],
      },
      { heading: "Governing law", paragraphs: ["These terms are governed by the laws of [JURISDICTION]."] },
      { heading: "Contact", paragraphs: ["Questions about these terms: [LEGAL CONTACT EMAIL]."] },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy Policy & Data Isolation",
    summary: "Your keys are encrypted, your projects are kept apart, your prompts aren't used to train public models, and you can delete everything.",
    updated: UPDATED,
    sections: [
      {
        heading: "What we collect",
        items: [
          "Account details: name, email, and the accounts you choose to connect.",
          "Your goals, generated code, and the execution log of each build.",
          "API keys and access tokens you add to the Vault.",
          "Essential technical data such as session cookies (see the Cookie Disclosure).",
        ],
      },
      {
        heading: "Encryption of keys and tokens",
        status: "In place",
        paragraphs: [
          "Keys and tokens are encrypted at rest with AES-256-GCM, a fresh random IV per secret. They are decrypted only on the server when a build needs them and are never sent back to your browser; the app shows only the last four characters.",
        ],
      },
      {
        heading: "Managed key service (KMS)",
        status: "Planned",
        paragraphs: ["Today the encryption key lives on the machine running Corvane. A hosted version will hold it in a managed key service."],
      },
      {
        heading: "Isolation between users",
        status: "Planned",
        paragraphs: ["Corvane currently runs as a single-user app. Before accounts open, every user's projects, logs and credentials will be isolated from every other user's."],
      },
      {
        heading: "No training on your work",
        paragraphs: [
          "We do not use your prompts, plans or code to train models, and we don't sell your data. Where a provider offers a zero-data-retention option, Corvane lets you request it per provider in Settings.",
        ],
      },
      {
        heading: "Your rights: access, export, deletion",
        status: "In place",
        paragraphs: [
          "Settings has a one-click Purge All Data & Credentials control that permanently deletes every project, execution log, transcript, saved setting and stored key. Depending on where you live (for example under the GDPR or CCPA) you also have rights to access, correct and export your data: contact [PRIVACY CONTACT EMAIL].",
        ],
      },
      { heading: "Contact", paragraphs: ["Privacy questions: [PRIVACY CONTACT EMAIL]."] },
    ],
  },
  {
    slug: "acceptable-use",
    title: "Acceptable Use & Anti-Abuse Policy",
    summary: "What Corvane will not build, and how it must never be used.",
    updated: UPDATED,
    sections: [
      {
        heading: "Software you may not build with Corvane",
        items: [
          "Malware, ransomware, keyloggers, credential stealers, botnets, or denial-of-service tools.",
          "Phishing kits, cloned login pages, impersonation of real people or organizations, or fraudulent payment flows.",
          "Tools that bypass paywalls, CAPTCHAs, rate limits or authentication without authorization.",
          "Non-consensual surveillance, harassment, or automated decisions about credit, housing or hiring without human review.",
        ],
      },
      {
        heading: "Ways you may not use Corvane",
        items: [
          "Creating fake or disposable accounts to farm free tiers of any service.",
          "Spoofing browser fingerprints or disguising automation as human traffic.",
          "Splitting a harmful request across several AIs, or otherwise trying to get around any AI provider's safety filters.",
        ],
      },
      {
        heading: "Security research",
        paragraphs: ["Legitimate security testing of systems you own or are authorized to test is allowed, inside isolated sandboxes and never against external targets you don't control."],
      },
      { heading: "Enforcement", paragraphs: ["We may stop builds, remove content, or suspend accounts that break this policy. Report abuse to [ABUSE CONTACT EMAIL]."] },
    ],
  },
  {
    slug: "ai-ethics",
    title: "AI Ethics, Safety & Governance Charter",
    summary: "How Corvane keeps an autonomous agent transparent, bounded and under your control. Each commitment is marked in place or planned.",
    updated: UPDATED,
    sections: [
      {
        heading: "Our principles",
        items: [
          "Human agency: autonomy is a convenience, never a loss of control. You keep final say over deployments and spend.",
          "Transparency: every prompt, reply and routing decision is visible to you as it happens.",
          "Respect for platforms: Corvane works with other AI services only through legitimate, authorized access.",
          "Privacy: your prompts, code and keys stay yours.",
        ],
      },
      {
        heading: "Full execution log",
        status: "In place",
        paragraphs: ["Every prompt Corvane sends, every reply it receives and every routing decision is streamed live in the workspace and kept in a searchable, downloadable execution log."],
      },
      {
        heading: "Human-in-the-loop controls",
        status: "In place",
        paragraphs: [
          "You can pause any build, steer it mid-run, and cancel it. Spending past a budget cap needs your approval, and publishing to a public URL needs a deliberate slide-to-deploy action.",
        ],
      },
      {
        heading: "Loop termination",
        status: "In place",
        paragraphs: [
          "Turn limits and loop detection stop repeated attempts, so a build never loops forever or floods another service with requests.",
        ],
      },
      {
        heading: "Three-strike circuit breaker",
        status: "In place",
        paragraphs: ["If the same failure survives three automated fixes, the build pauses, explains the problem in plain English with what each fix tried and what the next attempt would cost, and waits for your decision before spending more."],
      },
      {
        heading: "Pre-execution safety classifier",
        status: "Planned",
        paragraphs: ["Before planning, every goal will be screened against the Acceptable Use Policy, and prohibited goals refused with a clear reason."],
      },
      {
        heading: "Approval before live payments",
        status: "In place",
        paragraphs: ["Payments stay in test mode until you approve switching to live keys. Keeping test mode is always one click."],
      },
      {
        heading: "Approval for outbound messages",
        status: "Planned",
        paragraphs: ["Letting a build send real emails or webhooks will need your one-click approval."],
      },
      {
        heading: "AI_BUILD_MANIFEST.md attribution",
        status: "Planned",
        paragraphs: ["Every exported project will include a manifest listing which AI tools contributed which parts of the code."],
      },
      { heading: "Contact", paragraphs: ["Questions or concerns about how Corvane's agent behaves: [ETHICS CONTACT EMAIL]."] },
    ],
  },
  {
    slug: "third-party-tos",
    title: "Third-Party Platform & API Compliance",
    summary: "Corvane uses other AI services only through your own authorized accounts and keys, within their limits.",
    updated: UPDATED,
    sections: [
      {
        heading: "Authorized access only",
        paragraphs: [
          "Corvane connects to Anthropic, OpenAI, Google, Lovable, Base44, Figma and other providers only through official APIs, OAuth connections you approve, or API keys you supply. It does not create accounts on your behalf.",
        ],
      },
      {
        heading: "Respecting limits",
        items: [
          "Provider rate limits and fair-use rules are respected; Corvane backs off rather than working around them.",
          "Turn limits and loop detection stop repetitive requests from flooding any service.",
          "No fingerprint spoofing, proxy rotation or disguised automation.",
        ],
      },
      {
        heading: "Your agreements with providers",
        paragraphs: ["When Corvane uses a provider on your behalf, that provider's terms apply to you as well as ours. Product names are trademarks of their owners and are used here only to describe compatibility."],
      },
    ],
  },
  {
    slug: "security",
    title: "Security & Responsible Disclosure",
    summary: "How Corvane protects your code and credentials, what's in place today, and how to report a vulnerability.",
    updated: UPDATED,
    sections: [
      {
        heading: "Credential encryption",
        status: "In place",
        paragraphs: ["API keys and tokens are encrypted at rest with AES-256-GCM and never returned to the browser."],
      },
      {
        heading: "Pre-deploy secret scan",
        status: "Planned",
        paragraphs: ["Before a public deploy, the repository will be scanned with Gitleaks for hard-coded keys, tokens and .env secrets. The current build shows this step with simulated results."],
      },
      {
        heading: "Isolated sandboxes",
        status: "Planned",
        paragraphs: ["Generated code, builds and tests will run in isolated containers (for example E2B or Docker), separate from Corvane itself and from other users."],
      },
      {
        heading: "Certifications",
        paragraphs: ["Corvane does not currently hold SOC 2 or similar certifications. This page will be updated if that changes."],
      },
      {
        heading: "Reporting a vulnerability",
        paragraphs: [
          "Email [SECURITY CONTACT EMAIL] with steps to reproduce. Please give us reasonable time to fix the issue before disclosing it publicly, and don't access other people's data while testing. We will acknowledge reports within [RESPONSE TIME].",
        ],
      },
    ],
  },
  {
    slug: "cookies",
    title: "Cookie & Telemetry Disclosure",
    summary: "Essential storage only, unless you opt in to anything more.",
    updated: UPDATED,
    sections: [
      {
        heading: "Essential",
        items: [
          "Theme preference (light or dark).",
          "Your Corvane settings and fallback routing order, kept in your browser's local storage.",
          "A session cookie, once accounts are switched on.",
        ],
      },
      {
        heading: "Analytics",
        paragraphs: ["Corvane does not run analytics or advertising trackers. If optional analytics are ever added, they will be off until you opt in."],
      },
      { heading: "Clearing it", paragraphs: ["Purge All Data & Credentials in Settings removes everything Corvane stores, including in your browser."] },
    ],
  },
];

export function findLegalDoc(slug: string) {
  return LEGAL_DOCS.find((d) => d.slug === slug);
}
