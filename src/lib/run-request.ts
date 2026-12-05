import { z } from "zod";

/** Cost/model modes from the blueprint. Free is the default; anything above needs explicit opt-in (policy §4). */
export const MODES = [
  {
    id: "free",
    label: "Free only",
    blurb: "Free-tier models and tools. No paid credits, ever.",
  },
  {
    id: "hybrid",
    label: "Hybrid",
    blurb: "Free first. Paid models only where they clearly earn it.",
  },
  {
    id: "paid",
    label: "All paid",
    blurb: "Best tool for every step: Claude Code, frontier models, paid builder credits.",
  },
] as const;

export type Mode = (typeof MODES)[number]["id"];

export const STACK_OPTIONS = [
  "Next.js",
  "React + Vite",
  "Tailwind",
  "TypeScript",
  "Python / FastAPI",
  "Supabase",
  "Postgres",
  "Stripe",
  "Auth",
  "Vercel",
] as const;

export const GOAL_MIN = 12;
export const GOAL_MAX = 4000;
export const BUDGET_MAX = 1000;

export const RunRequestSchema = z
  .object({
    goal: z.string().trim().min(GOAL_MIN, "Describe the goal in a bit more detail.").max(GOAL_MAX),
    stack: z.array(z.enum(STACK_OPTIONS)).max(STACK_OPTIONS.length),
    mode: z.enum(["free", "hybrid", "paid"]),
    /** Hard cap in USD. Required for every run (policy §4). */
    budgetUsd: z.number().finite().min(0).max(BUDGET_MAX),
    /** Must be true for hybrid/paid: the user confirmed the paid opt-in dialog. */
    paidOptIn: z.boolean(),
  })
  .superRefine((r, ctx) => {
    if (r.mode !== "free" && !r.paidOptIn) {
      ctx.addIssue({ code: "custom", path: ["paidOptIn"], message: "Paid modes need your explicit opt-in." });
    }
    if (r.mode !== "free" && r.budgetUsd <= 0) {
      ctx.addIssue({ code: "custom", path: ["budgetUsd"], message: "Paid modes need a budget cap above $0." });
    }
  });

export type RunRequest = z.infer<typeof RunRequestSchema>;

export type RunResponse =
  | { status: "accepted"; runId: string; sandboxOnly: boolean }
  | { status: "refused"; category: string; reason: string }
  | { status: "invalid"; issues: { path: string; message: string }[] };
