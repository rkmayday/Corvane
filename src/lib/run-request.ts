import { z } from "zod";

/** Cost/model modes from the blueprint's Command Center. */
export const MODES = [
  { id: "free", label: "Free only", blurb: "Free-tier models and tools only." },
  { id: "hybrid", label: "Hybrid", blurb: "Free first, paid where it clearly earns it." },
  { id: "paid", label: "All paid", blurb: "Best tool for every step: Claude Code, frontier models." },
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

export const RunRequestSchema = z.object({
  goal: z.string().trim().min(GOAL_MIN, "Describe the goal in a bit more detail.").max(GOAL_MAX),
  stack: z.array(z.enum(STACK_OPTIONS)).max(STACK_OPTIONS.length),
  mode: z.enum(["free", "hybrid", "paid"]),
  /** Optional spend ceiling in USD. When set, the run asks before going past it. */
  budgetUsd: z.number().finite().positive().max(10_000).nullable(),
});

export type RunRequest = z.infer<typeof RunRequestSchema>;

export type RunResponse =
  | { status: "accepted"; runId: string }
  | { status: "invalid"; issues: { path: string; message: string }[] };
