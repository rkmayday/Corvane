import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { IntegrationsGrid } from "./integrations-grid";
import { Marquee } from "@/components/motion/scroll";

export const metadata: Metadata = { title: "Integrations" };

export default function IntegrationsPage() {
  return (
    <>
      <PageHeader eyebrow="Integrations" title="Every AI that's best at something, in one loop.">
        What each tool is good at, how you connect it, and whether it has a free tier. Connect your own accounts with
        OAuth, bring your own API keys, or use platform credits.
      </PageHeader>
      <div aria-hidden className="py-6">
        <Marquee text="Claude Code · Lovable · Base44 · Figma · ChatGPT · Gemini · DeepSeek · Cursor · Windsurf ·" speed={0.5} outline className="text-[clamp(3rem,8vw,7rem)]" />
      </div>
      <section className="mx-auto max-w-6xl px-4 py-16 md:px-6">
        <IntegrationsGrid />
        <p className="mt-10 text-xs text-muted-foreground">
          Corvane only talks to these tools through official APIs or accounts you connect yourself. Product names are
          trademarks of their owners and are used to describe compatibility.
        </p>
      </section>
    </>
  );
}
