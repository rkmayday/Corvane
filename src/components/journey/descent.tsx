"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";

/**
 * The descent: a pinned, full-screen section (after Atlas Motion's "built to ramp with you" beat). Each beat's
 * headline wipes up line by line in the middle of the screen with its copy right beneath it, large and readable from
 * the start, brightening word by word as you scroll. Reduced motion: the beats simply stack.
 */

const BEATS = [
  {
    lines: ["One goal", "in."],
    body: "You say what to build. Corvane turns it into a plan of small, checkable tasks before a single line is written.",
  },
  {
    lines: ["The flock", "builds it."],
    body: "Each task goes to the AI that is best at it, from Figma and Lovable to Claude Code, and Corvane keeps them talking until it is built, tested and ready.",
  },
];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function Descent() {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const section = ref.current!;
    const beats = [...section.querySelectorAll<HTMLElement>("[data-beat]")];
    let raf = 0;
    const sync = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const q = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
      beats.forEach((beat, b) => {
        // Each beat owns half the section: in over its first 45%, holds, out over its last 15%.
        const local = clamp01((q - b * 0.5) / 0.5);
        const fadeOut = b === beats.length - 1 ? 0 : clamp01((local - 0.82) / 0.18);
        beat.style.opacity = String(local <= 0 && b > 0 ? 0 : 1 - fadeOut);
        beat.style.transform = `translate3d(0, ${(-fadeOut * 40).toFixed(1)}px, 0)`;
        beat.querySelectorAll<HTMLElement>("[data-line]").forEach((line, i, all) => {
          const t = clamp01((local - 0.04 - i * 0.1) / 0.22);
          const e = 1 - Math.pow(1 - t, 3);
          line.style.transform = `translate3d(0, ${((1 - e) * 105).toFixed(2)}%, 0)`;
          void all;
        });
        const words = beat.querySelectorAll<HTMLElement>("[data-word]");
        words.forEach((w, i) => {
          const t = clamp01((local - 0.22) / 0.5 - i / words.length + 0.08);
          w.style.opacity = (0.45 + 0.55 * clamp01(t * 3)).toFixed(3);
        });
      });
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
      <section className="mx-auto max-w-6xl space-y-24 px-4 py-24 md:px-6">
        {BEATS.map((b) => (
          <div key={b.lines.join(" ")}>
            <h2 className="text-5xl font-semibold uppercase tracking-[-0.04em] md:text-7xl">{b.lines.join(" ")}</h2>
            <p className="mt-6 max-w-xl text-xl leading-relaxed text-[#f3efe6]/85">{b.body}</p>
          </div>
        ))}
      </section>
    );
  }

  return (
    <section ref={ref} data-descent aria-label="How Corvane works" style={{ height: "320svh" }}>
      <div className="atlas-grid sticky top-0 h-[100svh] overflow-hidden">
        {/* A soft dark backing behind the words so they read over bright aurora frames. */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(70% 60% at 38% 50%, rgb(3 5 10 / 0.6) 0%, rgb(3 5 10 / 0.25) 55%, transparent 80%)" }}
        />
        {BEATS.map((b, bi) => (
          <div key={bi} data-beat className="absolute inset-0 flex items-center" style={{ opacity: bi === 0 ? 1 : 0 }}>
            {/* Headline and its copy together, in the middle of the screen; the copy lines up with the stepped line. */}
            <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
              <h2 className="text-[clamp(2.6rem,6.6vw,6.6rem)] font-semibold uppercase leading-[0.92] tracking-[-0.045em] text-[#f3efe6]">
                {b.lines.map((l, i) => (
                  <span key={l} className="block overflow-hidden pb-[0.06em]" style={{ paddingLeft: i === 1 ? "clamp(2rem, 18vw, 16rem)" : 0 }}>
                    <span data-line className="block will-change-transform" style={{ transform: "translate3d(0,105%,0)" }}>
                      {l}
                    </span>
                  </span>
                ))}
              </h2>
              <p className="mt-8 max-w-[38rem] text-[clamp(1.25rem,2.1vw,1.85rem)] font-medium leading-snug text-[#f3efe6] md:mt-10 md:ml-[clamp(2rem,18vw,16rem)]">
                {b.body.split(" ").map((w, i) => (
                  <span key={i} data-word style={{ opacity: 0.45 }}>
                    {w}{" "}
                  </span>
                ))}
              </p>
            </div>
          </div>
        ))}
        <p className="pointer-events-none absolute bottom-5 right-4 font-mono text-[11px] uppercase tracking-[0.14em] text-[#f3efe6]/70 md:right-8">
          Scroll down to explore
        </p>
      </div>
    </section>
  );
}
