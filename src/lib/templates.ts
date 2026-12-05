import type { ToolId } from "./events";
import type { Mode, STACK_OPTIONS } from "./run-request";

export type Template = {
  id: string;
  title: string;
  category: "SaaS" | "Commerce" | "AI" | "Tools" | "Content";
  blurb: string;
  goal: string;
  stack: (typeof STACK_OPTIONS)[number][];
  mode: Mode;
  /** Pre-configured routing, in order. */
  route: ToolId[];
};

export const TEMPLATES: Template[] = [
  {
    id: "saas-stripe",
    title: "SaaS boilerplate with Stripe",
    category: "SaaS",
    blurb: "Auth, a dashboard, subscription billing and a marketing page.",
    goal: "Build and deploy a SaaS starter: marketing landing page, email + GitHub sign-in, a dashboard with usage stats, and Stripe subscription billing with a customer portal. Dark mode by default.",
    stack: ["Next.js", "TypeScript", "Tailwind", "Supabase", "Stripe", "Vercel"],
    mode: "hybrid",
    route: ["figma", "lovable", "claude-code", "openai"],
  },
  {
    id: "waitlist",
    title: "Launch waitlist",
    category: "SaaS",
    blurb: "A landing page that collects signups, with referrals and an admin view.",
    goal: "Build a product waitlist: hero landing page, email signup with double opt-in, referral links that move people up the list, and an admin page to export signups as CSV.",
    stack: ["Next.js", "Tailwind", "Supabase"],
    mode: "free",
    route: ["figma", "base44", "oss"],
  },
  {
    id: "chrome-extension",
    title: "AI Chrome extension",
    category: "AI",
    blurb: "Summarize any page with an LLM, from a popup and a context menu.",
    goal: "Build a Chrome extension (Manifest V3) that summarizes the current page with an LLM. Popup with summary and key points, right-click 'Summarize selection', settings page for the user's own API key, stored locally.",
    stack: ["TypeScript", "React + Vite", "Tailwind"],
    mode: "hybrid",
    route: ["figma", "claude-code", "openai"],
  },
  {
    id: "storefront",
    title: "E-commerce storefront",
    category: "Commerce",
    blurb: "Product catalog, cart, Stripe checkout and an orders admin.",
    goal: "Build an e-commerce storefront: product catalog with categories and search, product pages, cart, Stripe Checkout, order confirmation emails, and an admin to manage products and orders.",
    stack: ["Next.js", "TypeScript", "Tailwind", "Postgres", "Stripe"],
    mode: "paid",
    route: ["figma", "lovable", "claude-code", "gemini"],
  },
  {
    id: "internal-dashboard",
    title: "Internal metrics dashboard",
    category: "Tools",
    blurb: "Charts over a Postgres database with filters and saved views.",
    goal: "Build an internal analytics dashboard that connects to a Postgres database: KPI cards, time-series charts, filters by date range and segment, saved views, and CSV export. Sign-in restricted to one company domain.",
    stack: ["Next.js", "TypeScript", "Postgres", "Auth"],
    mode: "hybrid",
    route: ["base44", "claude-code", "openai"],
  },
  {
    id: "csv-api",
    title: "CSV-to-JSON API",
    category: "Tools",
    blurb: "Upload CSVs, infer types, get clean JSON back.",
    goal: "Build a FastAPI service that accepts CSV uploads, infers column types, validates rows, and returns clean typed JSON with an error report. Include OpenAPI docs and tests.",
    stack: ["Python / FastAPI"],
    mode: "free",
    route: ["oss", "gemini"],
  },
  {
    id: "blog-cms",
    title: "Blog with a headless CMS",
    category: "Content",
    blurb: "MDX posts, tags, RSS, and an editor for drafts.",
    goal: "Build a fast blog with MDX posts, tags, RSS, Open Graph images generated per post, and a simple authenticated editor for drafts and scheduling.",
    stack: ["Next.js", "TypeScript", "Tailwind", "Supabase", "Vercel"],
    mode: "free",
    route: ["figma", "lovable", "oss"],
  },
  {
    id: "ai-support-bot",
    title: "AI support assistant",
    category: "AI",
    blurb: "Answers questions from your docs, hands off to a human.",
    goal: "Build an AI support assistant that answers questions from uploaded docs with citations, shows a confidence score, and hands the conversation to a human inbox when unsure.",
    stack: ["Next.js", "TypeScript", "Postgres", "Auth"],
    mode: "paid",
    route: ["figma", "claude-code", "openai"],
  },
];

export function findTemplate(id: string | undefined | null) {
  return TEMPLATES.find((t) => t.id === id);
}
