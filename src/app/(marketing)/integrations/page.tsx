import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { ConnectJourney } from "./connect-journey";
import { IntegrationsGrid } from "./integrations-grid";
import { Marquee } from "@/components/motion/scroll";
import { SmoothScroll } from "@/components/site/smooth-scroll";

export const metadata: Metadata = { title: "Integrations" };

export default function IntegrationsPage() {
  return (
    <>
      <PageHeader eyebrow="Integrations" title="Every AI that's best at something, *in one loop.*">
        What each tool is good at, how you connect it, and whether it has a free tier. Connect your own accounts with
        OAuth, bring your own API keys, or use platform credits.
      </PageHeader>

      <ConnectJourney />
      <section className="after-pinned relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-40 md:px-6">
        <p className="eyebrow">The index</p>
        <h2 className="mt-5 text-[clamp(2.6rem,6vw,5.4rem)] font-semibold uppercase leading-[0.9] tracking-[-0.05em] text-[#f3efe6]">
          Every
          <span className="block font-[family-name:var(--font-display)] font-normal normal-case italic tracking-[-0.02em]">integration.</span>
        </h2>
        <p className="mb-12 mt-6 max-w-lg text-[clamp(1.05rem,1.5vw,1.25rem)] leading-snug text-[#f3efe6]/80 md:ml-[38%]">
          What each tool is best at, how it connects, and whether it has a free tier. Filter by kind or by how you connect.
        </p>
        <IntegrationsGrid />
        <p className="mt-10 text-xs text-muted-foreground">
          Corvane only talks to these tools through official APIs or accounts you connect yourself. Product names are
          trademarks of their owners and are used to describe compatibility.
        </p>
      </section>
      <div aria-hidden className="py-10">
        <Marquee text="Claude Code · Lovable · Base44 · Figma · ChatGPT · Gemini · Cursor · Windsurf ·" speed={0.5} outline className="text-[clamp(3rem,8vw,7rem)]" />
      </div>
      <SmoothScroll />
    </>
  );
}
