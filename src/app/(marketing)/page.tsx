import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HeroStage } from "@/components/site/hero-stage";
import { RavenJourney } from "@/components/journey/raven-journey";
import { Descent } from "@/components/journey/descent";
import { HowItMoves } from "@/components/journey/how-it-moves";
import { NightSky } from "@/components/backgrounds/night-sky";
import { SmoothScroll } from "@/components/site/smooth-scroll";
import { findTemplate } from "@/lib/templates";

const STEPS = [
  {
    n: "01",
    title: "Plan",
    text: "Your sentence becomes a spec, a data model and a map of small tasks with clear pass criteria.",
  },
  {
    n: "02",
    title: "Route & talk",
    text: "Each task goes to the AI best at it. Corvane briefs it, reads every reply, and sends back anything half-done.",
  },
  {
    n: "03",
    title: "Verify",
    text: "Builds, tests and browser checks run on every change. Failures go straight back to the right AI to fix.",
  },
];

export default async function Home({ searchParams }: { searchParams: Promise<{ template?: string }> }) {
  const { template: templateId } = await searchParams;
  const template = findTemplate(templateId);

  return (
    <>
      <section aria-label="Start a build">
        <HeroStage template={template} />
      </section>

      {/* Pinned: the camera falls through the night clouds while the headlines reveal around the raven. */}
      <Descent />

      {/* Pinned: scrolling slides Plan, Route & talk and Verify past sideways; the raven holds the centre. */}
      <HowItMoves steps={STEPS} />

      <section className="relative mx-auto max-w-6xl px-4 pb-32 pt-40 md:px-6">
        <div className="glass lit overflow-hidden rounded-[28px] p-8 md:p-14">
          <div className="grid items-end gap-10 md:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="eyebrow">The workspace</p>
              <h2 className="mt-4 max-w-lg text-4xl font-medium leading-tight">Every task, every conversation, every change, live.</h2>
            </div>
            <div className="text-muted-foreground">
              <p className="leading-relaxed">
                Three panes: the task tree on the left, the AIs talking in the middle, and the live preview and code
                changes on the right. Pause or steer whenever you like.
              </p>
              <Link href="/templates" className="mt-6 inline-flex items-center gap-1.5 text-sm text-foreground underline-offset-4 hover:underline">
                Start from a template <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
          <WorkspaceSketch />
        </div>
      </section>

      <NightSky />
      <SmoothScroll />
      <RavenJourney />
    </>
  );
}

/** A quiet, static sketch of the three-pane workspace. */
function WorkspaceSketch() {
  const line = (w: string, o = 1) => <span className="block h-2 rounded-full bg-white/[0.08]" style={{ width: w, opacity: o }} />;
  return (
    <div aria-hidden className="mt-12 grid gap-3 md:grid-cols-[1fr_2fr_1.4fr]">
      <div className="space-y-4 rounded-2xl border border-border bg-black/30 p-5">
        {["Plan", "Design", "Scaffold", "Integrations", "Verify"].map((t, i) => (
          <div key={t} className="flex items-center gap-3">
            <span className={`size-2.5 rounded-full ${i < 3 ? "bg-[#eef1f5]" : i === 3 ? "bg-accent" : "bg-white/15"}`} />
            <span className={`text-sm ${i < 4 ? "text-foreground" : "text-muted-foreground"}`}>{t}</span>
          </div>
        ))}
      </div>
      <div className="space-y-3 rounded-2xl border border-border bg-black/30 p-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2 rounded-xl bg-white/[0.04] p-3">{line("90%")}{line("70%")}{line("80%", 0.6)}</div>
          <div className="space-y-2 rounded-xl bg-white/[0.04] p-3">{line("60%")}{line("85%")}</div>
          <div className="space-y-2 rounded-xl bg-white/[0.04] p-3">{line("75%")}{line("50%")}</div>
          <div className="space-y-2 rounded-xl border border-warning/30 bg-warning/[0.06] p-3">{line("65%")}{line("80%")}</div>
        </div>
      </div>
      <div className="space-y-2 rounded-2xl border border-border bg-black/30 p-5 font-mono text-[11px] leading-6">
        <p className="text-muted-foreground">src/lib/billing.ts</p>
        <p className="text-danger/80 line-through">− const price = PLANS[plan]</p>
        <p className="text-success">+ const price = env.PRICE_ID</p>
        <p className="text-muted-foreground">✓ 4 passed</p>
      </div>
    </div>
  );
}
