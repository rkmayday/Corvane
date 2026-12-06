import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/site/page-header";
import { PhotoGallery } from "@/components/motion/photo-gallery";
import { RiseIn } from "@/components/motion/scroll";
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
    cta: { label: "Start free", href: "/" },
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
      <PageHeader eyebrow="Pricing" title="Transparent compute. No markup on your own keys.">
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

      <section className="mx-auto grid max-w-6xl gap-5 px-4 py-16 md:px-6 lg:grid-cols-3">
        {PLANS.map((p, i) => (
          <RiseIn key={p.name} index={i} className="h-full">
            <div
              className={cn(
                "flex h-full flex-col rounded-2xl border p-6",
                p.featured ? "border-accent/60 bg-accent-soft shadow-[0_30px_80px_-40px_var(--accent)]" : "glass",
              )}
            >
              <div className="flex items-center justify-between">
                <h2 className="font-medium">{p.name}</h2>
                {p.featured && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-foreground">Most capable</span>}
              </div>
              <p className="mt-4 text-3xl font-medium tracking-[-0.035em]">{p.price}</p>
              <p className="text-sm text-muted-foreground">{p.cadence || " "}</p>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{p.blurb}</p>
              <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-accent" />
                    {f}
                  </li>
                ))}
              </ul>
              <Button asChild variant={p.featured ? "primary" : "secondary"} className="mt-8">
                <Link href={p.cta.href}>{p.cta.label}</Link>
              </Button>
            </div>
          </RiseIn>
        ))}
      </section>

      <section className="border-t border-border">
        <div className="mx-auto max-w-3xl px-4 py-16 md:px-6">
          <h2 className="text-2xl font-medium tracking-[-0.03em]">Questions</h2>
          <dl className="mt-6 divide-y divide-border">
            {FAQ.map((f, i) => (
              <RiseIn key={f.q} index={i} from={24} className="py-5">
                <dt className="font-medium">{f.q}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.a}</dd>
              </RiseIn>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}
