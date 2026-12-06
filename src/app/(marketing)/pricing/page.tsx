import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/site/page-header";
import { PhotoGallery } from "@/components/motion/photo-gallery";
import { LineWipe, RiseIn, ScrubNumber } from "@/components/motion/scroll";
import { CapDemo } from "./cap-demo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Pricing" };

const PLANS = [
  {
    name: "Free",
    price: "$0",
    cadence: "forever",
    blurb: "Routes strictly through free models and the free tiers of accounts you connect.",
    features: [
      "Free Only mode: no paid model is ever called",
      "Your own Lovable, Base44 and Figma free tiers",
      "Full Agent-to-Agent Theater and execution log",
      "Export to ZIP or GitHub",
    ],
    cta: { label: "Start free", href: "/new" },
    featured: false,
  },
  {
    name: "Pro Orchestrator",
    price: "Coming soon",
    cadence: "",
    blurb: "Platform compute and priority browser workers for long multi-tool builds.",
    features: [
      "Everything in Free",
      "Platform compute credits, no keys needed",
      "Priority sandboxes and browser workers",
      "Parallel task execution across the DAG",
      "Time-travel replay for every project",
    ],
    cta: { label: "Join the waitlist", href: "/signup" },
    featured: true,
  },
  {
    name: "Pay-as-you-go / BYOK",
    price: "Zero markup",
    cadence: "on your own keys",
    blurb: "Bring your Anthropic, OpenAI and Google keys and pay the providers directly.",
    features: [
      "Hybrid and Max Paid modes",
      "Keys encrypted at rest, never sent to the browser",
      "Hard budget caps with approval before overspend",
      "Per-provider spend telemetry",
    ],
    cta: { label: "Add your keys", href: "/vault" },
    featured: false,
  },
];

const FAQ = [
  {
    q: "Can a run surprise me with a bill?",
    a: "Not past your cap. Set a hard budget cap and Corvane stops and asks before any step that would go over it. Free Only mode never calls a paid model.",
  },
  {
    q: "Who pays the AI providers on BYOK?",
    a: "You do, directly, at their prices. Corvane adds nothing on top of your own keys.",
  },
  {
    q: "Who owns the code?",
    a: "You do: 100% of the code Corvane builds for you is yours. See the Terms of Service.",
  },
];

export default function PricingPage() {
  return (
    <>
      <PageHeader eyebrow="Pricing" title="Transparent compute. *No markup on your own keys.*">
        Start free on free models. Bring your own keys when you want more power, and cap every run.
      </PageHeader>

      <PhotoGallery
        eyebrow="Three ways to run"
        heading="Pay for *exactly* what you use"
        panels={[
          { src: "/arctic/frost-b.jpg", kicker: "Free · $0 forever", title: "Start *free*", line: "Free models and the free tiers of the accounts you connect. No paid model is ever called.", tags: ["Free Only mode", "Your own free tiers", "Full theater"] },
          { src: "/arctic/corona.jpg", kicker: "Pro Orchestrator · coming soon", title: "Go *further*", line: "Platform compute and priority workers for long multi-tool builds.", tags: ["No keys needed", "Priority sandboxes", "Parallel tasks"] },
          { src: "/arctic/swirl.jpg", kicker: "Bring your own keys", title: "Zero *markup*", line: "Your Anthropic, OpenAI and Google keys, billed by them at their prices.", tags: ["Hard budget caps", "Approve overspend", "Spend telemetry"] },
        ]}
      />

      <section className="mx-auto max-w-6xl px-4 py-20 md:px-6">
        <LineWipe
          lines={["Three plans,", "one promise."]}
          indent={["0", "clamp(2rem,18vw,16rem)"]}
          className="text-[clamp(2.4rem,6vw,5.6rem)] font-semibold uppercase leading-[0.92] tracking-[-0.045em] text-[#f3efe6]"
        />
        <div className="mt-16 grid border-t border-white/[0.1] lg:grid-cols-3">
          {PLANS.map((p, i) => (
            <RiseIn
              key={p.name}
              index={i}
              className={cn(
                "flex flex-col border-b border-white/[0.1] py-10 lg:border-b-0 lg:px-8 lg:first:pl-0 lg:last:pr-0",
                i > 0 && "lg:border-l",
              )}
            >
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-[11px] text-[#f3efe6]/40">{String(i + 1).padStart(2, "0")}</span>
                {p.featured && <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent">Most capable</span>}
              </div>
              <h3 className="mt-6 font-[family-name:var(--font-display)] text-3xl italic text-[#f3efe6]/85">{p.name}</h3>
              <p className="mt-4 text-[clamp(2.6rem,4.4vw,4rem)] font-semibold leading-none tracking-[-0.05em] text-[#f3efe6]">
                {p.price === "$0" ? <ScrubNumber to={0} prefix="$" /> : p.price}
              </p>
              <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.14em] text-[#f3efe6]/45">{p.cadence || "\u00a0"}</p>
              <p className="mt-6 text-[15px] leading-snug text-[#f3efe6]/70">{p.blurb}</p>
              <ul className="mt-8 flex-1 border-t border-white/[0.08] text-sm text-[#f3efe6]/80">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-3 border-b border-white/[0.08] py-3">
                    <Check className={cn("mt-0.5 size-3.5 shrink-0", p.featured ? "text-accent" : "text-[#f3efe6]/50")} />
                    {f}
                  </li>
                ))}
              </ul>
              <Button asChild variant={p.featured ? "primary" : "secondary"} className="mt-8 self-start">
                <Link href={p.cta.href}>{p.cta.label}</Link>
              </Button>
            </RiseIn>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-24 md:px-6">
        <CapDemo />
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-32 pt-8 md:px-6">
        <p className="eyebrow">Questions</p>
        <div className="mt-8 border-t border-white/[0.1]">
          {FAQ.map((f, i) => (
            <RiseIn key={f.q} index={i} from={24}>
              <details className="faq group border-b border-white/[0.1]">
                <summary className="flex cursor-pointer list-none items-baseline gap-6 py-7 md:gap-10">
                  <span className="font-mono text-[11px] text-[#f3efe6]/40">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex-1 font-[family-name:var(--font-display)] text-[clamp(1.6rem,3vw,2.6rem)] leading-tight text-[#f3efe6] transition-transform duration-500 group-hover:translate-x-2">
                    {f.q}
                  </span>
                  <span aria-hidden className="text-2xl font-light text-[#f3efe6]/60 transition-transform duration-300 group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-2xl pb-8 pl-[calc(1.5rem+2ch)] text-[15px] leading-relaxed text-[#f3efe6]/70 md:pl-[calc(2.5rem+2ch)]">{f.a}</p>
              </details>
            </RiseIn>
          ))}
        </div>
      </section>
    </>
  );
}
