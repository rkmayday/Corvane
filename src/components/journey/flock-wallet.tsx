"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { TOOLS } from "@/lib/tools";
import type { ToolId } from "@/lib/events";
import { cn } from "@/lib/utils";

/**
 * "One core. Nine minds." into "By the numbers", as one pinned scene.
 *
 * The nine AIs are cards in a wallet: stacked, each showing a strip with its name in a calligraphic hand. As you
 * scroll, the front card lifts out of the wallet, shows its face, and flies down into the numbers below, where the
 * "AIs in the flock" counter ticks up as each one lands. When the wallet is empty the other figures count in.
 * Scroll-scrubbed (transform and opacity only) on one rAF; it runs backwards when you scroll back.
 * Reduced motion: the cards lie in a grid and the figures are shown.
 */

const FLOCK: { tool: ToolId; role: string }[] = [
  { tool: "figma", role: "Design system and screens" },
  { tool: "lovable", role: "Full-stack app scaffolds" },
  { tool: "base44", role: "Data-backed internal apps" },
  { tool: "claude-code", role: "Repo-wide changes and tests" },
  { tool: "cursor", role: "Precise in-editor edits" },
  { tool: "windsurf", role: "Agentic refactors" },
  { tool: "openai", role: "Planning and review" },
  { tool: "gemini", role: "Long-context code review" },
  { tool: "oss", role: "Free-tier drafts" },
];

const STATS = [
  { key: "flock", label: "AIs in the flock", note: "From Figma and Lovable to Claude Code, each on what it does best." },
  { key: "stages", label: "Stages per loop", note: "Plan, route, talk, verify, ship. Then again, until it passes." },
  { key: "strikes", label: "Strikes, then it asks", note: "If a step fails three times, Corvane stops and asks you." },
  { key: "markup", label: "Markup on your keys", note: "Bring your own keys and pay the providers directly." },
] as const;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

// Release window in section progress, and each card's share of it.
const R0 = 0.12;
const R1 = 0.8;
const PER = (R1 - R0) / FLOCK.length;

function Card({ tool, role, index, flat }: { tool: ToolId; role: string; index: number; flat?: boolean }) {
  const t = TOOLS[tool];
  return (
    <article
      className={cn(
        "wallet-card overflow-hidden rounded-[18px] border border-white/[0.14] shadow-[0_-10px_30px_-12px_rgb(0_0_0/0.8),0_30px_60px_-30px_rgb(0_0_0/0.9)]",
        flat ? "relative h-[186px] w-full" : "absolute left-0 h-[var(--ch)] w-[var(--cw)] will-change-transform",
      )}
      style={{
        top: flat ? undefined : `calc(${index} * var(--off))`,
        zIndex: index,
        background: `linear-gradient(150deg, color-mix(in srgb, ${t.color} 30%, #0b111b) 0%, #090e17 46%, #06090f 100%)`,
      }}
    >
      {/* The strip that shows while it sits in the wallet: the name, in a calligraphic hand. */}
      <div className="flex h-[var(--off)] items-center justify-between gap-3 px-5" style={flat ? { height: 40 } : undefined}>
        <span className="truncate font-[family-name:var(--font-script)] text-[clamp(1.45rem,2.3vw,2rem)] leading-none text-[#f6f1e7]">{t.label}</span>
        <span className="shrink-0 rounded-[5px] border border-white/20 px-1.5 py-0.5 font-mono text-[9px] tracking-[0.12em] text-[#f3efe6]/70">{t.short}</span>
      </div>
      {/* The face, seen when it lifts out. */}
      <div className="px-5 pt-3">
        <p className="font-mono text-[9px] uppercase tracking-[0.16em]" style={{ color: t.color }}>
          {t.kind}
        </p>
        <p className="mt-2 font-[family-name:var(--font-display)] text-[clamp(1.15rem,1.6vw,1.45rem)] italic leading-tight text-[#f3efe6]/90">{role}</p>
      </div>
      <div className="absolute inset-x-5 bottom-4 flex items-end justify-between">
        <span className="font-mono text-[10px] tracking-[0.14em] text-[#f3efe6]/45">{String(index + 1).padStart(2, "0")} / 09</span>
        <span aria-hidden className="h-6 w-9 rounded-[5px] border border-white/15" style={{ background: `linear-gradient(135deg, ${t.color}55, transparent)` }} />
      </div>
      <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
    </article>
  );
}

export function FlockWallet() {
  const reduce = useReducedMotion();
  const sectionRef = React.useRef<HTMLElement>(null);
  const walletRef = React.useRef<HTMLDivElement>(null);
  const targetRef = React.useRef<HTMLSpanElement>(null);
  const emptyRef = React.useRef<HTMLParagraphElement>(null);
  const statRefs = React.useRef<Record<string, HTMLSpanElement | null>>({});
  const numbersRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const section = sectionRef.current!;
    const wallet = walletRef.current!;
    const target = targetRef.current!;
    const cards = [...wallet.querySelectorAll<HTMLElement>(".wallet-card")];
    let raf = 0;
    let shown = -1;

    const sync = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const q = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
      const w = wallet.getBoundingClientRect();
      const tr = target.getBoundingClientRect();
      const tx = tr.left + tr.width / 2;
      const ty = tr.top + tr.height / 2;
      let landed = 0;

      // Front card (last) first.
      cards.forEach((card, i) => {
        const k = cards.length - 1 - i;
        const t = clamp01((q - R0 - k * PER * 0.92) / (PER * 1.55));
        if (t <= 0) {
          card.style.transform = "";
          card.style.opacity = "1";
          return;
        }
        const cx = w.left + card.offsetLeft + card.offsetWidth / 2;
        const cy = w.top + card.offsetTop + card.offsetHeight / 2;
        // Lift out of the wallet and show the face.
        const lift = easeOut(t / 0.3);
        let x = 0;
        let y = -38 * lift;
        let s = 1 + 0.04 * lift;
        let rot = -2.5 * lift;
        let o = 1;
        // Then fly down into the counter, curving outward a little, shrinking as it goes.
        if (t > 0.3) {
          const u = easeIO((t - 0.3) / 0.7);
          x = (tx - cx) * u - Math.sin(Math.PI * u) * 70;
          y = -38 + (ty - cy + 38) * Math.pow(u, 1.35);
          s = 1.04 - 0.96 * u;
          rot = -2.5 + 14 * u;
          o = 1 - clamp01((u - 0.82) / 0.18);
        }
        if (t >= 0.985) landed++;
        card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg) scale(${s.toFixed(4)})`;
        card.style.opacity = o.toFixed(3);
      });

      if (landed !== shown) {
        if (landed > shown && shown >= 0) target.animate([{ transform: "scale(1.14)" }, { transform: "scale(1)" }], { duration: 380, easing: "cubic-bezier(0.2,0.7,0.1,1)" });
        shown = landed;
        target.textContent = String(landed).padStart(2, "0");
      }
      if (emptyRef.current) emptyRef.current.style.opacity = clamp01((q - R1 + 0.02) / 0.06).toFixed(3);

      // The rest of the numbers count in once the wallet is empty.
      const c = easeOut((q - 0.8) / 0.14);
      const st = statRefs.current;
      if (st.stages) st.stages.textContent = String(Math.round(5 * c)).padStart(2, "0");
      if (st.strikes) st.strikes.textContent = String(Math.round(3 * c)).padStart(2, "0");
      if (st.markup) st.markup.textContent = `${Math.round(30 * (1 - c))}%`;
      if (numbersRef.current) numbersRef.current.style.opacity = (0.55 + 0.45 * clamp01((q - 0.05) / 0.1)).toFixed(3);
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

  const heading = (
    <div>
      <p className="eyebrow">The flock</p>
      <h2 className="mt-5 text-[clamp(2.3rem,6vw,5.6rem)] font-semibold uppercase leading-[0.9] tracking-[-0.05em] text-[#f3efe6]">
        One core.
        <span className="block pl-[clamp(1.5rem,8vw,7rem)]">Nine minds.</span>
      </h2>
      <p className="mt-6 hidden max-w-md text-[clamp(1.1rem,1.6vw,1.35rem)] leading-snug text-[#f3efe6]/85 md:block">
        Corvane is the core. Each AI plugs into it, and Corvane decides who builds what, briefs them, and keeps them
        talking until it ships.
      </p>
    </div>
  );

  const numbers = (live: boolean) => (
    <div>
      <p className="eyebrow">By the numbers</p>
      <dl className="mt-3 grid grid-cols-4 border-t border-white/[0.12]">
        {STATS.map((s, i) => (
          <div key={s.key} className={cn("py-3 pr-2 md:py-5 md:pr-4", i > 0 && "border-l border-white/[0.12] pl-2.5 md:pl-6")}>
            <dt className="sr-only">{s.label}</dt>
            <dd>
              <span
                ref={
                  live
                    ? (el) => {
                        if (s.key === "flock") targetRef.current = el;
                        else statRefs.current[s.key] = el;
                      }
                    : undefined
                }
                className="inline-block text-[clamp(1.7rem,5.4vw,4.8rem)] font-semibold leading-none tabular-nums tracking-[-0.06em] text-[#f3efe6]"
              >
                {live ? (s.key === "markup" ? "30%" : "00") : { flock: "09", stages: "05", strikes: "03", markup: "0%" }[s.key]}
              </span>
              <span className="mt-1.5 block font-[family-name:var(--font-display)] text-[clamp(0.85rem,1.6vw,1.4rem)] italic leading-tight text-[#f3efe6] md:mt-2">{s.label}</span>
              <span className="mt-1 hidden max-w-[17rem] text-[14px] leading-snug text-[#f3efe6]/70 md:block">{s.note}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );

  if (reduce) {
    return (
      <section aria-label="The flock, and Corvane by the numbers" className="mx-auto max-w-6xl space-y-16 px-4 py-28 md:px-6">
        {heading}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FLOCK.map((f, i) => (
            <Card key={f.tool} tool={f.tool} role={f.role} index={i} flat />
          ))}
        </div>
        {numbers(false)}
      </section>
    );
  }

  return (
    <section ref={sectionRef} aria-label="The flock, and Corvane by the numbers" style={{ height: "440svh" }}>
      <div className="sticky top-0 flex h-[100svh] flex-col overflow-hidden">
        <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-6 px-4 pt-20 md:grid-cols-[1fr_auto] md:gap-12 md:px-6 md:pt-24">
          {heading}
          <div
            ref={walletRef}
            aria-label="The nine AIs, as cards in a wallet"
            role="list"
            className="relative mx-auto [--ch:176px] [--cw:min(86vw,290px)] [--off:23px] md:mx-0 md:[--ch:232px] md:[--cw:380px] md:[--off:36px]"
            style={{ width: "var(--cw)", height: "calc(var(--ch) + 8 * var(--off))" }}
          >
            {/* The wallet's empty slot, seen once every card has gone to work. */}
            <div aria-hidden className="absolute inset-0 grid place-items-center rounded-[20px] border border-dashed border-white/[0.14]">
              <p ref={emptyRef} className="font-[family-name:var(--font-display)] text-xl italic text-[#f3efe6]/60" style={{ opacity: 0 }}>
                All nine, at work.
              </p>
            </div>
            {FLOCK.map((f, i) => (
              <div key={f.tool} role="listitem" className="contents">
                <Card tool={f.tool} role={f.role} index={i} />
              </div>
            ))}
          </div>
        </div>
        <div ref={numbersRef} className="mx-auto w-full max-w-6xl px-4 pb-20 md:px-6 md:pb-8" style={{ opacity: 0.55 }}>
          {numbers(true)}
        </div>
      </div>
    </section>
  );
}
