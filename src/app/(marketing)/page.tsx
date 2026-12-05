import Link from "next/link";
import { ArrowRight, Bot, GitBranch, Route, ShieldCheck, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GoalComposer } from "@/components/command-center/command-center";
import { RoutingDemo } from "@/components/site/routing-demo";
import { TiltStack } from "@/components/site/tilt-stack";
import { Reveal } from "@/components/site/reveal";
import { findTemplate } from "@/lib/templates";

const STAGES = [
  { icon: Workflow, title: "Planner", text: "Turns one sentence into a PRD, a schema and a graph of subtasks." },
  { icon: Route, title: "Router", text: "Sends each subtask to the AI that does it best, within your mode." },
  { icon: Bot, title: "Talker", text: "Briefs each AI like a senior engineer and pushes back on half-done work." },
  { icon: GitBranch, title: "Context Bridge", text: "Hands one tool's output to the next through a shared git repo." },
  { icon: ShieldCheck, title: "QA Self-Healing", text: "Builds, lints and tests, then routes every failure to a fix." },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  const { template: templateId } = await searchParams;
  const template = findTemplate(templateId);

  return (
    <>
      <section className="relative overflow-hidden">
        <div aria-hidden className="backdrop absolute inset-0" />
        <div aria-hidden className="absolute left-1/2 top-[-12rem] h-[32rem] w-[60rem] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" />
        <div className="relative mx-auto max-w-4xl px-4 pb-20 pt-20 text-center md:pt-28">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
            <span className="size-1.5 rounded-full bg-accent shadow-[0_0_10px_var(--accent)]" />
            Autonomous multi-AI coding agent
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl text-balance text-5xl font-semibold tracking-tight md:text-7xl">
            One goal in.
            <br />
            <span className="bg-gradient-to-r from-accent via-accent to-sheen bg-clip-text text-transparent">Shipped software out.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-balance text-lg text-muted-foreground">
            Corvane plans your project, hands each piece to the best AI for it, talks them through until the work is
            real, and deploys it. You watch every word.
          </p>
          {template && (
            <p className="mt-6 text-sm text-accent">
              Template loaded: <span className="font-medium">{template.title}</span>
            </p>
          )}
          <div className="mt-8">
            <GoalComposer template={template} />
          </div>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-24 md:px-6">
          <Reveal>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">Live routing preview</p>
            <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight md:text-4xl">
              See where your prompt goes before you sign in.
            </h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">
              Pick a sample goal and watch Corvane split it up and route each piece across Figma, Lovable, Base44 and
              Claude Code.
            </p>
          </Reveal>
          <div className="mt-12">
            <RoutingDemo />
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-card/20">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-24 md:px-6 lg:grid-cols-[1fr_1.2fr]">
          <Reveal>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">Agent-to-Agent Theater</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight md:text-4xl">Watch the AIs work it out.</h2>
            <p className="mt-3 text-muted-foreground">
              Every prompt Corvane sends and every reply it gets back streams live, side by side. When a tool leaves a
              placeholder or a test fails, you see the correction go out in real time.
            </p>
            <Button asChild variant="secondary" className="mt-6">
              <Link href="/how-it-works">
                How it works <ArrowRight />
              </Link>
            </Button>
          </Reveal>
          <TiltStack />
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-24 md:px-6">
          <Reveal>
            <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Five stages, one loop, until it passes.</h2>
          </Reveal>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {STAGES.map((s, i) => (
              <li key={s.title}>
                <Reveal delay={i * 0.06} className="h-full rounded-xl border border-border bg-card/50 p-5">
                  <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                  <s.icon className="mt-3 size-5 text-accent" />
                  <h3 className="mt-3 font-medium">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto max-w-4xl px-4 py-24 text-center md:px-6">
          <h2 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">Start from a template, or from a sentence.</h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/templates">
                Browse templates <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/pricing">See pricing</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
