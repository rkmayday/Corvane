"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { TOOLS } from "@/lib/tools";
import { cn } from "@/lib/utils";

/**
 * How a build moves, as one camera move across a board of three full-screen photographs:
 *
 *   step one ─┐
 *             │ down and to the left
 *   step two ─┘─┐
 *               │ down and to the right
 *         step three
 *
 * Step one arrives as a framed photo, pins in the middle of the screen and opens out until it fills it, then its
 * details surface. Scrolling on, the camera pulls back a touch and glides down-left into step two (the AIs talking
 * to each other, not to you), then down-right into step three (the checks, and the one message that does come to
 * you: it's done). Everything is scroll-scrubbed (transform and opacity only) on one rAF.
 * Reduced motion: the three steps stack, details shown.
 */

type Step = { n: string; kicker: string; title: [string, string]; line: string; src: string; pos: [number, number] };

const STEPS: Step[] = [
  { n: "01", kicker: "Step one", title: ["The", "plan"], line: "One sentence becomes a spec, a data model and a map of small tasks.", src: "/arctic/cave-figure.jpg", pos: [0, 0] },
  { n: "02", kicker: "Step two", title: ["Route &", "talk"], line: "Each task goes to the AI best at it. Corvane briefs them, reads every reply, and sends back anything half done.", src: "/arctic/cave-roof.jpg", pos: [-1, 1] },
  { n: "03", kicker: "Step three", title: ["Then we", "verify"], line: "Builds, tests and browser checks on every change, until it all passes.", src: "/arctic/cave-explorer.jpg", pos: [0, 2] },
];

/** The empty squares of the board, seen only while the camera travels. */
const FILLERS: { pos: [number, number]; text: string; note: string }[] = [
  { pos: [-1, 0], text: "02", note: "Down to route & talk" },
  { pos: [0, 1], text: "03", note: "On to verify" },
  { pos: [-1, 2], text: "→", note: "Then it ships" },
];

const PLAN = [
  ["Spec", "Pages, flows and the edge cases, written down."],
  ["Data model", "Users, habits, check-ins, streaks."],
  ["Task graph", "14 small tasks, each one checkable."],
  ["Pass criteria", "What “done” means, agreed before any code."],
] as const;

const TALK: { from: string; to: string; tool?: keyof typeof TOOLS; text: string }[] = [
  { from: "Corvane", to: "Figma", text: "Screens for the streaks page: calendar, today, settings. Use the brand tokens." },
  { from: "Figma", to: "Corvane", tool: "figma", text: "Three frames and a token file. The calendar has an empty state." },
  { from: "Corvane", to: "Claude Code", text: "Build the streak counter from the spec. Test the midnight rollover." },
  { from: "Claude Code", to: "Corvane", tool: "claude-code", text: "Done: 6 files, 14 tests passing." },
  { from: "Corvane", to: "Gemini", text: "Review the whole diff against the spec." },
  { from: "Gemini", to: "Corvane", tool: "gemini", text: "One gap: streaks break across time zones. Fix attached." },
];

const CHECKS = [
  ["Build", "Compiles clean"],
  ["Tests", "48 of 48 passing"],
  ["Browser check", "Every page clicked through"],
  ["Accessibility", "Contrast, labels, keyboard"],
] as const;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const span = (q: number, a: number, b: number) => clamp01((q - a) / (b - a));

// The timeline, in section progress (0..1).
const T = { expand: [0, 0.1], hold1: [0.1, 0.3], pan1: [0.3, 0.44], hold2: [0.44, 0.66], pan2: [0.66, 0.8], hold3: [0.8, 1] } as const;

function Title({ step, className }: { step: Step; className?: string }) {
  return (
    <h3 className={cn("text-[clamp(3rem,8vw,7.5rem)] font-semibold uppercase leading-[0.86] tracking-[-0.055em] text-[#f3efe6]", className)}>
      {step.title[0]}
      <span className="block font-[family-name:var(--font-display)] font-normal normal-case italic tracking-[-0.02em]">{step.title[1]}</span>
    </h3>
  );
}

function Details({ index }: { index: number }) {
  const row = "flex gap-4 border-t border-white/[0.12] py-3 md:py-3.5";
  if (index === 0)
    return (
      <div>
        <p data-reveal className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/55">
          Goal · “A habit tracker with daily streaks”
        </p>
        <ol className="mt-4">
          {PLAN.map(([k, v], i) => (
            <li key={k} data-reveal className={row}>
              <span className="w-6 shrink-0 font-mono text-[11px] text-[#f3efe6]/40">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="block text-[15px] font-medium text-[#f3efe6] md:text-base">{k}</span>
                <span className="block text-[13px] leading-snug text-[#f3efe6]/65 md:text-sm">{v}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    );
  if (index === 1)
    return (
      <div>
        <p data-reveal className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/55">
          Live between the AIs
        </p>
        <ol className="mt-4 space-y-2.5">
          {TALK.map((m, i) => {
            const fromTool = !!m.tool;
            return (
              <li key={i} data-reveal className={cn("flex", fromTool ? "justify-end" : "justify-start", i > 3 && "max-md:hidden")}>
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl border px-3.5 py-2.5 backdrop-blur-md",
                    fromTool ? "rounded-br-md border-white/10 bg-white/[0.06]" : "rounded-bl-md border-accent/25 bg-accent/[0.08]",
                  )}
                >
                  <p className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[#f3efe6]/55">
                    <span className="size-1.5 rounded-full" style={{ background: m.tool ? TOOLS[m.tool].color : "var(--accent)" }} />
                    {m.from} → {m.to}
                  </p>
                  <p className="mt-1 text-[13px] leading-snug text-[#f3efe6]/90 md:text-sm">{m.text}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <p data-reveal className="mt-5 border-l-2 border-accent/70 pl-3 text-[13px] leading-snug text-[#f3efe6]/85 md:text-sm">
          You&apos;re not in this conversation. Corvane talks to the AIs for you, and only talks to you when you ask, or
          when the build is finished.
        </p>
      </div>
    );
  return (
    <div>
      <p data-reveal className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/55">
        Every change, every time
      </p>
      <ol className="mt-4">
        {CHECKS.map(([k, v]) => (
          <li key={k} data-reveal className={row}>
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
              <Check className="size-3.5" />
            </span>
            <span>
              <span className="block text-[15px] font-medium text-[#f3efe6] md:text-base">{k}</span>
              <span className="block text-[13px] leading-snug text-[#f3efe6]/65 md:text-sm">{v}</span>
            </span>
          </li>
        ))}
      </ol>
      <div data-reveal className="mt-5 rounded-2xl rounded-bl-md border border-[#f3efe6]/25 bg-[#f3efe6]/[0.08] px-4 py-3 backdrop-blur-md">
        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-accent">Corvane → you · the only message you get</p>
        <p className="mt-1.5 text-sm leading-snug text-[#f3efe6] md:text-[15px]">Your habit tracker is ready. 48 tests passing, and the preview is live.</p>
      </div>
    </div>
  );
}

function PanelBody({ step, index }: { step: Step; index: number }) {
  return (
    <>
      <span
        aria-hidden
        className="absolute inset-0"
        style={{ background: "linear-gradient(90deg, rgb(3 5 10 / 0.82) 0%, rgb(3 5 10 / 0.45) 45%, rgb(3 5 10 / 0.7) 100%), linear-gradient(180deg, transparent 50%, rgb(3 5 10 / 0.6) 100%)" }}
      />
      <div className="relative mx-auto grid h-full max-w-6xl grid-rows-[auto_1fr] gap-6 px-5 pb-20 pt-24 md:grid-cols-[1fr_minmax(0,26rem)] md:grid-rows-1 md:items-center md:gap-12 md:px-6 md:pb-16 md:pt-20">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#f3efe6]/65">
            {step.n} · {step.kicker}
          </p>
          <Title step={step} className="mt-4" />
          <p className="mt-5 max-w-md text-[clamp(1.05rem,1.5vw,1.3rem)] leading-snug text-[#f3efe6]/85">{step.line}</p>
        </div>
        <div data-details className="self-start md:self-center">
          <Details index={index} />
        </div>
      </div>
    </>
  );
}

export function StepJourney() {
  const reduce = useReducedMotion();
  const sectionRef = React.useRef<HTMLElement>(null);
  const scalerRef = React.useRef<HTMLDivElement>(null);
  const worldRef = React.useRef<HTMLDivElement>(null);
  const firstRef = React.useRef<HTMLDivElement>(null);
  const leadRef = React.useRef<HTMLDivElement>(null);
  const navRef = React.useRef<HTMLOListElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const section = sectionRef.current!;
    const scaler = scalerRef.current!;
    const world = worldRef.current!;
    const first = firstRef.current!;
    const lead = leadRef.current!;
    const panels = [...world.querySelectorAll<HTMLElement>("[data-panel]")];
    const imgs = panels.map((p) => p.querySelector<HTMLElement>("[data-img]")!);
    const reveals = panels.map((p) => [...p.querySelectorAll<HTMLElement>("[data-reveal]")]);
    const navItems = [...navRef.current!.querySelectorAll<HTMLElement>("[data-nav]")];
    let raf = 0;

    const sync = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const q = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));

      // Step one opens out from a framed photo to full screen.
      const e = ease(span(q, T.expand[0], T.expand[1]));
      first.style.transform = `scale(${(0.56 + 0.44 * e).toFixed(4)})`;
      lead.style.opacity = (1 - span(q, 0.02, 0.08)).toFixed(3);

      // The camera: hold, glide down-left, hold, glide down-right, hold. A slight pull-back mid-glide.
      let cx = 0;
      let cy = 0;
      let pull = 0;
      if (q >= T.pan1[0] && q < T.pan2[0]) {
        const t = ease(span(q, T.pan1[0], T.pan1[1]));
        cx = -t;
        cy = t;
        pull = Math.sin(Math.PI * span(q, T.pan1[0], T.pan1[1]));
      } else if (q >= T.pan2[0]) {
        const t = ease(span(q, T.pan2[0], T.pan2[1]));
        cx = -1 + t;
        cy = 1 + t;
        pull = Math.sin(Math.PI * span(q, T.pan2[0], T.pan2[1]));
      }
      scaler.style.transform = `scale(${(1 - 0.16 * pull).toFixed(4)})`;
      world.style.transform = `translate3d(${(-cx * 100).toFixed(3)}%, ${(-cy * 100).toFixed(3)}%, 0)`;

      // Each photograph drifts against the camera, so the frames have depth as they pass.
      STEPS.forEach((s, i) => {
        const dx = s.pos[0] - cx;
        const dy = s.pos[1] - cy;
        imgs[i].style.transform = `translate3d(${(-dx * 7).toFixed(2)}%, ${(-dy * 7).toFixed(2)}%, 0) scale(1.18)`;
      });

      // Details surface one by one during each hold.
      const holds = [
        [T.hold1[0], T.hold1[1] - 0.04],
        [T.hold2[0] + 0.01, T.hold2[1] - 0.03],
        [T.hold3[0] + 0.01, T.hold3[1] - 0.06],
      ];
      reveals.forEach((items, i) => {
        const rr = span(q, holds[i][0], holds[i][1]);
        items.forEach((el, j) => {
          const t = clamp01((rr - (j / items.length) * 0.85) / 0.15);
          el.style.opacity = t.toFixed(3);
          el.style.transform = `translate3d(0, ${((1 - t) * 14).toFixed(1)}px, 0)`;
        });
      });

      const active = q < T.pan1[0] + 0.07 ? 0 : q < T.pan2[0] + 0.07 ? 1 : 2;
      navItems.forEach((n, i) => (n.dataset.active = String(i === active)));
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
      <section aria-label="How a build moves">
        {STEPS.map((s, i) => (
          <div key={s.n} className="relative min-h-[100svh] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- static fallback */}
            <img src={s.src} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <PanelBody step={s} index={i} />
          </div>
        ))}
      </section>
    );
  }

  return (
    <section ref={sectionRef} aria-label="How a build moves" data-cursor="Scroll" style={{ height: "640svh" }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden bg-[#03050a]">
        <div ref={scalerRef} className="absolute inset-0 will-change-transform">
          <div ref={worldRef} className="absolute inset-0 will-change-transform">
            {FILLERS.map((f) => (
              <div key={f.text} aria-hidden className="absolute flex h-full w-full flex-col items-center justify-center" style={{ left: `${f.pos[0] * 100}%`, top: `${f.pos[1] * 100}%` }}>
                <span className="text-[clamp(10rem,30vw,26rem)] font-semibold leading-none tracking-[-0.06em]" style={{ color: "transparent", WebkitTextStroke: "1px rgb(243 239 230 / 0.16)" }}>
                  {f.text}
                </span>
                <span className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[#f3efe6]/35">{f.note}</span>
              </div>
            ))}
            {STEPS.map((s, i) => (
              <div
                key={s.n}
                data-panel
                className="absolute h-full w-full"
                style={{ left: `${s.pos[0] * 100}%`, top: `${s.pos[1] * 100}%` }}
                aria-label={`${s.n} ${s.kicker}: ${s.title.join(" ")}`}
              >
                {/* Step one's frame is a little larger than the screen with rounded corners, so once it has opened
                    out the corners sit off screen and the photo is full bleed. */}
                <div
                  ref={i === 0 ? firstRef : undefined}
                  className={cn("absolute overflow-hidden", i === 0 ? "-inset-6 rounded-[24px] will-change-transform" : "inset-0")}
                  style={i === 0 ? { transform: "scale(0.56)" } : undefined}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- transformed every frame */}
                  <img data-img src={s.src} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover will-change-transform" style={{ transform: "scale(1.18)" }} />
                  <div className={cn("absolute", i === 0 ? "inset-6" : "inset-0")}>
                    <PanelBody step={s} index={i} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div ref={leadRef} className="pointer-events-none absolute inset-x-0 top-20 mx-auto max-w-6xl px-5 md:top-24 md:px-6">
          <p className="eyebrow">How a build moves</p>
        </div>

        <ol ref={navRef} aria-hidden className="step-nav pointer-events-none absolute inset-x-0 bottom-6 mx-auto max-md:hidden flex max-w-6xl items-center gap-5 px-5 font-mono text-[10px] uppercase tracking-[0.16em] md:px-6">
          {STEPS.map((s) => (
            <li key={s.n} data-nav data-active="false" className="flex items-center gap-2">
              <span className="step-nav-bar h-px w-8 origin-left bg-[#f3efe6]" />
              {s.n} {s.title.join(" ")}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
