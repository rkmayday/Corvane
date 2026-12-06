"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { TOOLS } from "@/lib/tools";

/**
 * The exploded view, after atlasmotion.com's motor: pinned while the Corvane core (CoreObject) comes apart into the
 * nine AIs it routes to, each labelled beside its module. The headline's letters resolve one by one as the section
 * starts, like Atlas's "The right motor for the mission". Reduced motion: a plain list.
 */
const LINES = ["One core.", "Nine minds."];
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function Exploded() {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const section = ref.current!;
    const letters = [...section.querySelectorAll<HTMLElement>("[data-letter]")];
    const copy = section.querySelector<HTMLElement>("[data-copy]")!;
    let raf = 0;
    const sync = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const q = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
      const enter = clamp01((window.innerHeight - r.top) / window.innerHeight);
      letters.forEach((el, i) => {
        // Each letter resolves in turn: from faint and lifted to solid and seated.
        const t = clamp01(enter * 1.6 - (i / letters.length) * 0.8);
        el.style.opacity = (0.08 + 0.92 * t).toFixed(3);
        el.style.transform = `translate3d(0, ${((1 - t) * 0.35).toFixed(3)}em, 0)`;
      });
      copy.style.opacity = clamp01((q - 0.45) / 0.2).toFixed(3);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(sync);
    };
    sync();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [reduce]);

  if (reduce) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-24 md:px-6">
        <h2 className="text-5xl font-semibold uppercase tracking-[-0.04em]">{LINES.join(" ")}</h2>
        <p className="mt-4 text-muted-foreground">{Object.values(TOOLS).map((t) => t.label).join(" · ")}</p>
      </section>
    );
  }

  return (
    <section ref={ref} data-exploded aria-label="The AIs Corvane routes to" style={{ height: "300svh" }}>
      <div className="atlas-grid sticky top-0 h-[100svh] overflow-hidden">
        <h2 aria-label={LINES.join(" ")} className="absolute left-0 right-0 top-[11%] mx-auto max-w-6xl px-4 text-[clamp(2.4rem,6vw,6rem)] font-semibold uppercase leading-[0.95] tracking-[-0.045em] text-[#f3efe6] md:px-6">
          {LINES.map((line, li) => (
            <span key={line} aria-hidden className="block" style={{ paddingLeft: li === 1 ? "clamp(2rem,22vw,20rem)" : 0 }}>
              {[...line].map((c, i) => (
                <span key={i} data-letter className="inline-block will-change-transform" style={{ opacity: 0.08 }}>
                  {c === " " ? " " : c}
                </span>
              ))}
            </span>
          ))}
        </h2>
        <p data-copy className="absolute bottom-[9%] left-0 right-0 mx-auto max-w-6xl px-4 md:px-6" style={{ opacity: 0 }}>
          <span className="block max-w-sm text-[clamp(1rem,1.4vw,1.2rem)] font-medium leading-snug text-[#f3efe6]">
            Corvane is the core. Figma, Lovable, Base44, Cursor, Claude Code, Windsurf, ChatGPT, Gemini and DeepSeek
            plug into it, and it decides who builds what.
          </span>
        </p>
      </div>
    </section>
  );
}
