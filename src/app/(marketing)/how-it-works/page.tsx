import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bot, GitBranch, Repeat, Route, ShieldCheck, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/site/page-header";
import { Reveal } from "@/components/site/reveal";
import { RiseIn } from "@/components/motion/scroll";
import { PhotoGallery } from "@/components/motion/photo-gallery";
import { RoutingPulse } from "@/components/site/routing-pulse";

export const metadata: Metadata = { title: "How it works" };

const STAGES = [
  {
    icon: Workflow,
    title: "Planner",
    lead: "One sentence becomes a plan.",
    points: [
      "Writes a product requirements document with numbered acceptance criteria.",
      "Designs the data schema.",
      "Builds a dependency graph (DAG) of subtasks, so independent work can run in parallel.",
    ],
  },
  {
    icon: Route,
    title: "Router",
    lead: "Every subtask goes to the tool that does it best.",
    points: [
      "Figma for screens and design tokens; Lovable or Base44 for the first full-stack scaffold.",
      "Claude Code for repo-wide edits, integrations and test runs.",
      "Your mode decides the pool: Free Only never touches a paid model.",
    ],
  },
  {
    icon: Bot,
    title: "Talker",
    lead: "Corvane is the client every AI wishes it had.",
    points: [
      "Translates the spec into each tool's best format: screen hierarchies for builders, file-level diffs for coding agents.",
      "Reads every reply and catches placeholders, TODOs and invented APIs.",
      "Fires a corrective prompt immediately, without waiting for you.",
    ],
  },
  {
    icon: GitBranch,
    title: "Context Bridge",
    lead: "Tools hand off through git, not copy and paste.",
    points: [
      "A scaffold synced to GitHub becomes the next tool's starting repo.",
      "Exported design tokens travel with the code.",
      "Each handoff is a commit you can inspect.",
    ],
  },
  {
    icon: ShieldCheck,
    title: "QA Self-Healing",
    lead: "Nothing ships until it passes.",
    points: [
      "Install, build, lint, typecheck, unit tests and headless browser tests in an isolated sandbox.",
      "Every failure's stack trace is routed back to the right coding AI.",
      "Loop detection: when the same error repeats, Corvane changes strategy instead of retrying forever.",
    ],
  },
];

const PATHS = [
  { mode: "Free Only", route: "Gemini (free) → Figma (free) → Base44 (free tier) → DeepSeek (free)", spend: "$0", note: "Slower, more fix loops" },
  { mode: "Hybrid", route: "Sonnet plan → Figma → Lovable (free tier) → Claude Code for integrations", spend: "≈ $2", note: "Paid only where it earns it" },
  { mode: "Max Paid", route: "Opus plan → Figma Make → Lovable credits → Claude Code on the top model", spend: "≈ $5–6", note: "Fewest loops, fastest" },
];

export default function HowItWorks() {
  return (
    <>
      <PageHeader eyebrow="How it works" title="A five-stage loop that runs until your acceptance criteria pass.">
        You write one goal. Corvane plans it, routes it, talks each AI through its part, bridges the context between
        them, and tests the result, over and over, until it&apos;s done.
      </PageHeader>

      <PhotoGallery
        eyebrow="The loop, stage by stage"
        heading="Five stages, *one loop*"
        panels={[
          { src: "/arctic/ice-ceiling.jpg", kicker: "Stage 01", title: "The *planner*", line: "One sentence becomes a plan.", tags: ["PRD", "Data model", "Task DAG"] },
          { src: "/arctic/cave-vatna.jpg", kicker: "Stage 02", title: "The *router*", line: "Every subtask goes to the tool that does it best.", tags: ["Scoring", "Cost aware", "Free or paid"] },
          { src: "/arctic/igloo.jpg", kicker: "Stage 03", title: "The *talker*", line: "The client every AI wishes it had.", tags: ["Briefs", "Critiques", "Follow-ups"] },
          { src: "/arctic/healy.jpg", kicker: "Stage 04", title: "Context *bridge*", line: "Tools hand off through git, not copy and paste.", tags: ["Git", "Repo sync", "Tokens"] },
          { src: "/arctic/sea-aurora.jpg", kicker: "Stage 05", title: "Self-*healing* QA", line: "Nothing ships until it passes.", tags: ["Lint", "Tests", "Browser", "3-strike stop"] },
        ]}
      />

      <section className="mx-auto grid max-w-6xl gap-16 px-4 py-20 md:px-6 lg:grid-cols-[1fr_auto]">
        <ol className="space-y-6">
          {STAGES.map((s, i) => (
            <li key={s.title} className="sticky" style={{ top: 96 + i * 22 }}>
              <RiseIn index={0} className="glass rounded-2xl bg-[#070a12]/75 p-6 shadow-[0_-20px_60px_-30px_rgb(0_0_0/0.8)] backdrop-blur-xl">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-xl bg-accent-soft text-accent">
                    <s.icon className="size-5" />
                  </span>
                  <div>
                    <p className="font-mono text-xs text-muted-foreground">Stage 0{i + 1}</p>
                    <h2 className="text-lg font-medium">{s.title}</h2>
                  </div>
                </div>
                <p className="mt-4 font-medium">{s.lead}</p>
                <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                  {s.points.map((p) => (
                    <li key={p} className="flex gap-2">
                      <span className="mt-2 size-1 shrink-0 rounded-full bg-accent" />
                      {p}
                    </li>
                  ))}
                </ul>
              </RiseIn>
            </li>
          ))}
        </ol>
        <div className="hidden lg:block">
          <div className="sticky top-28">
            <RoutingPulse auto size={380} />
            <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <Repeat className="size-3.5" /> The loop repeats until QA passes
            </p>
          </div>
        </div>
      </section>

      <section className="border-t border-white/[0.06]">
        <div className="mx-auto max-w-6xl px-4 py-20 md:px-6">
          <Reveal>
            <h2 className="text-3xl font-medium tracking-[-0.035em]">Free vs paid routing paths</h2>
            <p className="mt-2 max-w-2xl text-muted-foreground">
              The same goal (a SaaS waitlist with Stripe billing) routed three ways. Spend figures come from Corvane&apos;s
              simulated demo run and are illustrative, not a benchmark.
            </p>
          </Reveal>
          <div className="glass mt-8 overflow-x-auto rounded-2xl">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Mode</th>
                  <th className="px-4 py-3 font-medium">Routing path</th>
                  <th className="px-4 py-3 font-medium">Spend</th>
                  <th className="px-4 py-3 font-medium">Trade-off</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {PATHS.map((p) => (
                  <tr key={p.mode}>
                    <td className="px-4 py-3 font-medium">{p.mode}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.route}</td>
                    <td className="px-4 py-3 font-mono">{p.spend}</td>
                    <td className="px-4 py-3 text-muted-foreground">{p.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button asChild className="mt-10">
            <Link href="/">
              Try it with your goal <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
