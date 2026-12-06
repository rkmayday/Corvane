"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type Panel = {
  src: string;
  /** Small uppercase label above the title. */
  kicker: string;
  /** Display-serif title; words wrapped in *asterisks* are set in italic. */
  title: string;
  /** One short line, not a paragraph. */
  line: string;
  /** Feature tags, set as small outlined chips. */
  tags: string[];
};

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function Title({ text, className }: { text: string; className?: string }) {
  return (
    <span className={className}>
      {text.split(/(\*[^*]+\*)/).map((part, i) =>
        part.startsWith("*") ? (
          <em key={i} className="italic">
            {part.slice(1, -1)}
          </em>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </span>
  );
}

/**
 * A pinned sideways gallery, after atlasmotion.com: scrolling down holds the page while the panels slide past to
 * the side. Each panel is a large photograph with its own inner parallax (the image drifts against the frame), a
 * display-serif title, a number, one line, and feature chips. An opening card states the theme in big type.
 * A progress rule fills as you go. Reduced motion: the panels lay out as a plain grid.
 */
export function PhotoGallery({ eyebrow, heading, panels, id }: { eyebrow: string; heading: string; panels: Panel[]; id?: string }) {
  const reduce = useReducedMotion();
  const sectionRef = React.useRef<HTMLElement>(null);
  const trackRef = React.useRef<HTMLDivElement>(null);
  const barRef = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const section = sectionRef.current!;
    const track = trackRef.current!;
    const bar = barRef.current!;
    const imgs = [...track.querySelectorAll<HTMLElement>("[data-pimg]")];
    const cards = [...track.querySelectorAll<HTMLElement>("[data-card]")];
    let raf = 0;
    const sync = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const q = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
      const travel = track.scrollWidth - window.innerWidth;
      const x = -q * travel;
      track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      bar.style.transform = `scaleX(${q.toFixed(4)})`;
      const vw = window.innerWidth;
      cards.forEach((card, i) => {
        const cr = card.getBoundingClientRect();
        // -1 (entering from the right) .. 0 (centred) .. 1 (leaving left)
        const k = (cr.left + cr.width / 2 - vw / 2) / vw;
        imgs[i].style.transform = `translate3d(${(k * -8).toFixed(2)}%, 0, 0) scale(1.18)`;
        card.style.opacity = (1 - clamp01(Math.abs(k) - 0.45) * 1.4).toFixed(3);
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
  }, [reduce, panels.length]);

  const card = (p: Panel, i: number) => (
    <article data-card key={p.src} className="relative flex h-[68svh] w-[78vw] shrink-0 flex-col justify-end overflow-hidden rounded-[22px] md:w-[46vw]">
      {/* eslint-disable-next-line @next/next/no-img-element -- transformed every frame */}
      <img data-pimg src={p.src} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover will-change-transform" style={{ transform: "scale(1.18)" }} />
      <span aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgb(3 5 10 / 0.05) 30%, rgb(3 5 10 / 0.85) 100%)" }} />
      <span aria-hidden className="absolute right-5 top-4 font-mono text-[11px] tracking-[0.14em] text-[#f3efe6]/70">{String(i + 1).padStart(2, "0")}</span>
      <div className="relative p-6 md:p-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#f3efe6]/70">{p.kicker}</p>
        <h3 className="mt-3 font-[family-name:var(--font-display)] text-[clamp(2.2rem,4.2vw,4rem)] leading-[0.95] text-[#f3efe6]">
          <Title text={p.title} />
        </h3>
        <p className="mt-3 max-w-sm text-[15px] leading-snug text-[#f3efe6]/80">{p.line}</p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {p.tags.map((t) => (
            <li key={t} className="rounded-full border border-[#f3efe6]/25 px-3 py-1 text-[11px] uppercase tracking-[0.1em] text-[#f3efe6]/85 backdrop-blur-sm">
              {t}
            </li>
          ))}
        </ul>
      </div>
    </article>
  );

  if (reduce) {
    return (
      <section id={id} className="mx-auto max-w-6xl px-4 py-24 md:px-6">
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-4 font-[family-name:var(--font-display)] text-5xl text-[#f3efe6]">
          <Title text={heading} />
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2">{panels.map(card)}</div>
      </section>
    );
  }

  return (
    <section id={id} ref={sectionRef} data-cursor="Scroll" aria-label={heading.replace(/\*/g, "")} style={{ height: `${100 + panels.length * 85}svh` }}>
      <div className="atlas-grid sticky top-0 flex h-[100svh] flex-col justify-center overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 top-20 z-10 mx-auto flex max-w-6xl items-center gap-4 px-4 md:top-24 md:px-6">
          <p className="eyebrow">{eyebrow}</p>
          <span className="relative h-px flex-1 overflow-hidden bg-white/[0.1]">
            <span ref={barRef} className="absolute inset-0 origin-left bg-white/50" style={{ transform: "scaleX(0)" }} />
          </span>
          <span className="font-mono text-xs text-muted-foreground">{String(panels.length).padStart(2, "0")}</span>
        </div>
        <div ref={trackRef} className="flex w-max items-center gap-6 pl-[8vw] pr-[10vw] will-change-transform md:gap-10">
          <div className="flex w-[70vw] shrink-0 flex-col justify-center md:w-[34vw]">
            <h2 className={cn("font-[family-name:var(--font-display)] text-[clamp(3rem,6.5vw,6.4rem)] leading-[0.92] text-[#f3efe6]")}>
              <Title text={heading} />
            </h2>
            <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-[#f3efe6]/60">Keep scrolling →</p>
          </div>
          {panels.map(card)}
        </div>
      </div>
    </section>
  );
}
