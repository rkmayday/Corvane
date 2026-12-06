import { TOOLS } from "@/lib/tools";
import type { ToolId } from "@/lib/events";
import { LineWipe, Parallax, RiseIn, ScrollWords } from "@/components/motion/scroll";

/**
 * "One core. Nine minds.": the nine AIs Corvane routes to, set like a credits roll. The headline wipes in line by
 * line, the copy brightens word by word, and the three columns of tools rise in a stagger while drifting at
 * different speeds, so the grid shears gently as you scroll (after atlasmotion.com's layered reveals).
 */
const COLUMNS: { tool: ToolId; role: string }[][] = [
  [
    { tool: "figma", role: "Design system and screens" },
    { tool: "lovable", role: "Full-stack app scaffolds" },
    { tool: "base44", role: "Data-backed internal apps" },
  ],
  [
    { tool: "claude-code", role: "Repo-wide changes and tests" },
    { tool: "cursor", role: "Precise in-editor edits" },
    { tool: "windsurf", role: "Agentic refactors" },
  ],
  [
    { tool: "openai", role: "Planning and review" },
    { tool: "gemini", role: "Long-context code review" },
    { tool: "oss", role: "Free-tier drafts" },
  ],
];

export function Exploded() {
  return (
    <section aria-label="The AIs Corvane routes to" className="relative mx-auto max-w-6xl px-4 pb-40 pt-32 md:px-6">
      <p className="eyebrow flex items-center gap-3">
        <span aria-hidden className="h-px w-10 bg-white/30" /> The flock
      </p>
      <LineWipe
        lines={["One core.", "Nine minds."]}
        indent={["0", "clamp(2rem,20vw,18rem)"]}
        className="mt-6 text-[clamp(2.6rem,7vw,6.6rem)] font-semibold uppercase leading-[0.92] tracking-[-0.045em] text-[#f3efe6]"
      />
      <ScrollWords
        text="Corvane is the core. Each AI plugs into it, and Corvane decides who builds what, briefs them, and keeps them talking until it ships."
        className="mt-10 max-w-xl text-[clamp(1.2rem,1.9vw,1.6rem)] font-medium leading-snug text-[#f3efe6] md:ml-[clamp(2rem,20vw,18rem)]"
      />
      <div className="mt-20 grid gap-x-10 gap-y-2 md:grid-cols-3">
        {COLUMNS.map((col, c) => (
          <Parallax key={c} speed={[0.04, -0.06, 0.1][c]}>
            {col.map(({ tool, role }, i) => (
              <RiseIn key={tool} index={i + c}>
                <div className="group border-t border-white/[0.12] py-6 transition-colors hover:border-white/40">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-2xl font-semibold uppercase tracking-[-0.03em] text-[#f3efe6] md:text-3xl">{TOOLS[tool].label}</span>
                    <span className="size-2 shrink-0 rounded-full" style={{ background: TOOLS[tool].color }} />
                  </div>
                  <p className="mt-2 text-[15px] text-[#f3efe6]/75 transition-colors group-hover:text-[#f3efe6]">{role}</p>
                </div>
              </RiseIn>
            ))}
          </Parallax>
        ))}
      </div>
    </section>
  );
}
