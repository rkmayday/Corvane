"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { RavenPerch } from "./raven-perch";

export type Step = { n: string; title: string; text: string };

/** Share of the pinned scroll each panel holds still for (the rest is spent sliding to the next panel). */
export const HOLD = 0.14;

/** Slide windows in pinned progress q (0..1): slide k moves panel k out and panel k + 1 in. */
export function slideWindows(n: number): [number, number][] {
  const slide = (1 - n * HOLD) / Math.max(1, n - 1);
  return Array.from({ length: n - 1 }, (_, k) => {
    const start = HOLD * (k + 1) + slide * k;
    return [start, start + slide];
  });
}

/** Panel offset (0..n-1, continuous) for pinned progress q: holds on each panel, eased slides between. */
export function trackShift(q: number, n: number) {
  for (const [k, [a, b]] of slideWindows(n).entries()) {
    if (q < a) return k;
    if (q <= b) {
      const t = (q - a) / (b - a);
      return k + t * t * (3 - 2 * t);
    }
  }
  return n - 1;
}

/** Layout syncers: the raven calls these at the start of its frame so it reads perches where they really are. */
const syncers = new Set<() => void>();
export function syncScrollLayout() {
  for (const s of syncers) s();
}

/**
 * "How a build moves": pinned while you scroll, the panels slide left one by one (Plan, Route & talk, Verify).
 * The raven perches on each panel's ledge and flies to the next as it slides in. With reduced motion the steps
 * simply stack.
 */
export function HowItMoves({ steps }: { steps: Step[] }) {
  const reduce = useReducedMotion();
  const sectionRef = React.useRef<HTMLElement>(null);
  const trackRef = React.useRef<HTMLOListElement>(null);
  const barRef = React.useRef<HTMLSpanElement>(null);
  const n = steps.length;

  React.useEffect(() => {
    if (reduce) return;
    const section = sectionRef.current!;
    const track = trackRef.current!;
    const bar = barRef.current!;
    const sync = () => {
      const r = section.getBoundingClientRect();
      const span = Math.max(1, r.height - window.innerHeight);
      const q = Math.min(1, Math.max(0, -r.top / span));
      const shift = trackShift(q, n);
      track.style.transform = `translate3d(${(-shift * 100) / n}%, 0, 0)`;
      bar.style.transform = `scaleX(${(shift + 1) / n})`;
    };
    let raf = 0;
    const onScroll = () => {
      if (!raf)
        raf = requestAnimationFrame(() => {
          raf = 0;
          sync();
        });
    };
    syncers.add(sync);
    sync();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      syncers.delete(sync);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [reduce, n]);

  if (reduce) {
    return (
      <section className="mx-auto max-w-6xl px-4 pt-24 md:px-6">
        <p className="eyebrow">How a build moves</p>
        <ol className="mt-4">
          {steps.map((s, i) => (
            <li key={s.n} className="grid items-center gap-8 py-12 md:grid-cols-2 md:gap-16">
              <StepText step={s} />
              <RavenPerch face="left" className={cn("justify-self-center", i % 2 === 1 && "md:order-first")} />
            </li>
          ))}
        </ol>
      </section>
    );
  }

  return (
    <section ref={sectionRef} data-hscroll aria-label="How a build moves" style={{ height: `${100 + (n - 1) * 120}svh` }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-20 z-10 mx-auto flex max-w-6xl items-center gap-4 px-4 md:top-24 md:px-6">
          <p className="eyebrow">How a build moves</p>
          <span className="relative h-px flex-1 overflow-hidden bg-white/[0.08]">
            <span ref={barRef} className="absolute inset-0 origin-left bg-white/40" style={{ transform: `scaleX(${1 / n})` }} />
          </span>
          <span className="font-mono text-xs text-muted-foreground">0{n}</span>
        </div>
        <ol ref={trackRef} className="flex h-full will-change-transform" style={{ width: `${n * 100}%` }}>
          {steps.map((s) => (
            <li key={s.n} className="flex h-full items-center" style={{ width: `${100 / n}%` }}>
              <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 md:grid-cols-[1.1fr_1fr] md:gap-16 md:px-6">
                <StepText step={s} big />
                <RavenPerch face="left" className="justify-self-center" />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function StepText({ step, big = false }: { step: Step; big?: boolean }) {
  return (
    <div className="border-t border-border pt-6">
      <span className="font-mono text-xs text-muted-foreground">{step.n}</span>
      <h2 className={cn("mt-4 font-medium tracking-[-0.035em]", big ? "text-4xl md:text-6xl" : "text-3xl md:text-4xl")}>{step.title}</h2>
      <p className={cn("mt-4 max-w-md leading-relaxed text-muted-foreground", big && "md:text-lg")}>{step.text}</p>
    </div>
  );
}
