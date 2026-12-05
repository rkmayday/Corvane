"use client";

import * as React from "react";
import { InteractiveBackground } from "@/components/backgrounds/interactive-background";
import type { SceneName } from "@/components/backgrounds/scenes";
import { cn } from "@/lib/utils";

const OPTIONS: { id: SceneName; label: string; note: string }[] = [
  { id: "frost", label: "Frost", note: "Ice dust parts around your cursor. Click for a shockwave." },
  { id: "aurora", label: "Aurora", note: "Slow ribbons of light that lean toward the pointer." },
  { id: "ripple", label: "Ripple", note: "A still obsidian pool. Your cursor leaves rings; click to drop a stone." },
  { id: "feathers", label: "Feathers", note: "Icy raven feathers drift down and scatter as you pass." },
];

/** Design lab for interactive backgrounds. Not linked from the site. */
export default function BackgroundsLab() {
  const [scene, setScene] = React.useState<SceneName>("frost");
  const current = OPTIONS.find((o) => o.id === scene)!;
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 md:px-6">
      <p className="eyebrow">Design lab</p>
      <h1 className="mt-2 text-4xl font-medium">Interactive backgrounds</h1>
      <div role="radiogroup" aria-label="Background" className="mt-8 flex flex-wrap gap-2">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            role="radio"
            aria-checked={scene === o.id}
            onClick={() => setScene(o.id)}
            className={cn("rounded-full px-4 py-2 text-sm transition-colors", scene === o.id ? "glass text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{current.note}</p>

      <div className="relative mt-8 h-[560px] overflow-hidden rounded-[28px] border border-white/[0.06] bg-[#060708]">
        <InteractiveBackground key={scene} scene={scene} />
        <div className="pointer-events-none relative flex h-full flex-col items-center justify-center px-6 text-center">
          <h2 className="text-5xl font-medium tracking-[-0.045em]">Say what to build.</h2>
          <p className="mt-4 max-w-md text-muted-foreground">Text and panels sit on top, so the background has to stay quiet enough to read through.</p>
          <div className="glass mt-8 w-full max-w-md rounded-2xl px-5 py-4 text-left text-sm text-muted-foreground">Describe what to build…</div>
        </div>
      </div>
    </div>
  );
}
