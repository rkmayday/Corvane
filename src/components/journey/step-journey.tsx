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
 * The moment the section reaches the top of the screen the screen flashes black, and step one comes back full screen
 * as the end of a checkerboard transition (tiles clearing in a sweep, alternate squares first); its details surface. Scrolling on, the camera glides down-left into step two (the AIs talking
 * to each other, not to you), then down-right into step three (the checks, and the one message that does come to
 * you: it's done). Every square the camera crosses is a photograph, and the site's film shows around the card at the
 * start, so there is never a black screen. Scroll-scrubbed with a smoothed progress (transform and opacity only) on one rAF that runs only
 * while the section is on screen. The details are plain type: no borders, no boxes.
 * Reduced motion: the three steps stack, details shown.
 */

type Step = { n: string; kicker: string; title: [string, string]; line: string; src: string; pos: [number, number] };

const STEPS: Step[] = [
  { n: "01", kicker: "Step one", title: ["The", "plan"], line: "One sentence becomes a spec, a data model and a map of small tasks.", src: "/arctic/cave-figure.jpg", pos: [0, 0] },
  { n: "02", kicker: "Step two", title: ["Route &", "talk"], line: "Each task goes to the AI best at it. Corvane briefs them, reads every reply, and sends back anything half done.", src: "/arctic/cave-roof.jpg", pos: [-1, 1] },
  { n: "03", kicker: "Step three", title: ["Then we", "verify"], line: "Builds, tests and browser checks on every change, until it all passes.", src: "/arctic/cave-explorer.jpg", pos: [0, 2] },
];

/** The in-between squares of the board, seen while the camera travels: photographs too, so it never crosses black. */
const FILLERS: { pos: [number, number]; text: string; note: string; src: string }[] = [
  { pos: [-1, 0], text: "02", note: "Down to route & talk", src: "/arctic/ice-ceiling.jpg" },
  { pos: [0, 1], text: "03", note: "On to verify", src: "/arctic/igloo.jpg" },
  { pos: [-1, 2], text: "→", note: "Then it ships", src: "/arctic/healy.jpg" },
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
const T = {
  hold1: [0, 0.3],
  pan1: [0.3, 0.5],
  hold2: [0.5, 0.68],
  pan2: [0.68, 0.86],
  hold3: [0.86, 1],
} as const;

/** The checkerboard the flash resolves through: tiles that clear in a sweep, alternate squares first. */
const COLS = 8;
const ROWS = 5;
const TILES = Array.from({ length: COLS * ROWS }, (_, i) => ({ c: i % COLS, r: Math.floor(i / COLS) }));
/** A softer curve than cubic for the long camera moves: slow out, slow in, no lurch in the middle. */
const glide = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t));

function Title({ step, className }: { step: Step; className?: string }) {
  return (
    <h3 className={cn("text-[clamp(3rem,8vw,7.5rem)] font-semibold uppercase leading-[0.86] tracking-[-0.055em] text-[#f3efe6]", className)}>
      {step.title[0]}
      <span className="block font-[family-name:var(--font-display)] font-normal normal-case italic tracking-[-0.02em]">{step.title[1]}</span>
    </h3>
  );
}

function Details({ index }: { index: number }) {
  const label = "font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/55";
  if (index === 0)
    return (
      <div>
        <p data-reveal className={label}>
          Goal · “A habit tracker with daily streaks”
        </p>
        <ol className="mt-5 space-y-4">
          {PLAN.map(([k, v], i) => (
            <li key={k} data-reveal className="flex gap-4">
              <span className="w-6 shrink-0 pt-0.5 font-mono text-[11px] text-[#f3efe6]/40">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="block text-[15px] font-medium text-[#f3efe6] md:text-base">{k}</span>
                <span className="block text-[13px] leading-snug text-[#f3efe6]/70 md:text-sm">{v}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    );
  if (index === 1)
    return (
      <div>
        <p data-reveal className={label}>
          Live between the AIs
        </p>
        <ol className="mt-5 space-y-3.5">
          {TALK.map((m, i) => {
            const fromTool = !!m.tool;
            return (
              <li key={i} data-reveal className={cn("max-w-[88%]", fromTool ? "ml-auto text-right" : "", i > 3 && "max-md:hidden")}>
                <p className={cn("flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[#f3efe6]/55", fromTool && "justify-end")}>
                  <span className="size-1.5 rounded-full" style={{ background: m.tool ? TOOLS[m.tool].color : "var(--accent)" }} />
                  {m.from} → {m.to}
                </p>
                <p className="mt-1 text-[13px] leading-snug text-[#f3efe6]/90 md:text-[15px]">{m.text}</p>
              </li>
            );
          })}
        </ol>
        <p data-reveal className="mt-7 text-[13px] leading-snug text-[#f3efe6] md:text-[15px]">
          <span className="mb-1 block font-mono text-[9px] uppercase tracking-[0.16em] text-accent">And you?</span>
          You&apos;re not in this conversation. Corvane talks to the AIs for you, and only talks to you when you ask, or
          when the build is finished.
        </p>
      </div>
    );
  return (
    <div>
      <p data-reveal className={label}>
        Every change, every time
      </p>
      <ol className="mt-5 space-y-4">
        {CHECKS.map(([k, v]) => (
          <li key={k} data-reveal className="flex gap-4">
            <Check className="mt-0.5 size-4 shrink-0 text-accent" />
            <span>
              <span className="block text-[15px] font-medium text-[#f3efe6] md:text-base">{k}</span>
              <span className="block text-[13px] leading-snug text-[#f3efe6]/70 md:text-sm">{v}</span>
            </span>
          </li>
        ))}
      </ol>
      <div data-reveal className="mt-7">
        <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-accent">Corvane → you · the only message you get</p>
        <p className="mt-1.5 font-[family-name:var(--font-display)] text-[clamp(1.25rem,1.9vw,1.6rem)] italic leading-snug text-[#f3efe6]">
          “Your habit tracker is ready. 48 tests passing, and the preview is live.”
        </p>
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
  const tilesRef = React.useRef<HTMLDivElement>(null);
  const navRef = React.useRef<HTMLOListElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const section = sectionRef.current!;
    const world = worldRef.current!;
    const scaler = scalerRef.current!;
    const tiles = [...tilesRef.current!.children] as HTMLElement[];
    const panels = [...world.querySelectorAll<HTMLElement>("[data-panel]")];
    const imgs = panels.map((p) => p.querySelector<HTMLElement>("[data-img]")!);
    const fillerImgs = [...world.querySelectorAll<HTMLElement>("[data-filler-img]")];
    const reveals = panels.map((p) => [...p.querySelectorAll<HTMLElement>("[data-reveal]")]);
    const navItems = [...navRef.current!.querySelectorAll<HTMLElement>("[data-nav]")];
    let raf = 0;
    let visible = false;
    let qs = -1;
    let played = false;
    let anims: Animation[] = [];
    let timer = 0;

    // Until the flash, the board is hidden and the site's film shows through (never a black block rising up).
    scaler.style.opacity = "0";
    const flash = () => {
      played = true;
      anims.forEach((a) => a.cancel());
      tiles.forEach((t) => (t.style.opacity = "1"));
      scaler.style.opacity = "1";
      window.clearTimeout(timer);
      // Hold the black for a beat, then clear the tiles: a sweep left to right, alternate squares first.
      timer = window.setTimeout(() => {
        anims = tiles.map((t, i) => {
          const c = i % COLS;
          const rr = Math.floor(i / COLS);
          const delay = (c / COLS) * 420 + ((c + rr) % 2) * 190 + rr * 18;
          return t.animate(
            [
              { opacity: 1, transform: "scale(1)" },
              { opacity: 0, transform: "scale(0.86)" },
            ],
            { duration: 340, delay, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" },
          );
        });
      }, 150);
    };
    const unflash = () => {
      played = false;
      window.clearTimeout(timer);
      anims.forEach((a) => a.cancel());
      anims = [];
      tiles.forEach((t) => (t.style.opacity = "0"));
      scaler.style.opacity = "0";
    };

    const frame = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const target = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
      // Smooth the scroll position, so every move eases in and out however the wheel is spun.
      qs = qs < 0 ? target : qs + (target - qs) * 0.085;
      if (Math.abs(target - qs) < 0.0002) qs = target;
      const q = qs;

      // The moment the steps reach the top of the screen: flash black, then cut in through the checkerboard.
      // Scrolled back above them: reset, so it plays again next time.
      if (r.top <= 1 && !played) flash();
      else if (r.top > 2 && played) unflash();

      // The camera: hold, glide down-left, hold, glide down-right, hold. No pull-back: it never sees past the board.
      let cx = 0;
      let cy = 0;
      if (q >= T.pan1[0] && q < T.pan2[0]) {
        const u = span(q, T.pan1[0], T.pan1[1]);
        cx = -glide(u);
        cy = glide(u);
      } else if (q >= T.pan2[0]) {
        const u = span(q, T.pan2[0], T.pan2[1]);
        cx = -1 + glide(u);
        cy = 1 + glide(u);
      }
      world.style.transform = `translate3d(${(-cx * 100).toFixed(3)}%, ${(-cy * 100).toFixed(3)}%, 0)`;

      // Each photograph drifts against the camera, so the frames have depth as they pass.
      STEPS.forEach((s, i) => {
        const dx = s.pos[0] - cx;
        const dy = s.pos[1] - cy;
        imgs[i].style.transform = `translate3d(${(-dx * 7).toFixed(2)}%, ${(-dy * 7).toFixed(2)}%, 0) scale(1.18)`;
      });
      FILLERS.forEach((f, i) => {
        const dx = f.pos[0] - cx;
        const dy = f.pos[1] - cy;
        fillerImgs[i].style.transform = `translate3d(${(-dx * 7).toFixed(2)}%, ${(-dy * 7).toFixed(2)}%, 0) scale(1.18)`;
      });

      // Details surface one by one during each hold, each fading in gently.
      const holds = [
        [T.hold1[0] + 0.03, T.hold1[1] - 0.03],
        [T.hold2[0], T.hold2[1] - 0.02],
        [T.hold3[0], T.hold3[1] - 0.03],
      ];
      reveals.forEach((items, i) => {
        const rr = span(q, holds[i][0], holds[i][1]);
        items.forEach((el, j) => {
          const t = glide(clamp01((rr - (j / items.length) * 0.75) / 0.25));
          el.style.opacity = t.toFixed(3);
          el.style.transform = `translate3d(0, ${((1 - t) * 18).toFixed(1)}px, 0)`;
        });
      });

      const active = q < T.pan1[0] + 0.08 ? 0 : q < T.pan2[0] + 0.08 ? 1 : 2;
      navItems.forEach((n, i) => (n.dataset.active = String(i === active)));

      if (visible || qs !== target) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(
      ([en]) => {
        visible = en.isIntersecting;
        kick();
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(section);
    frame();
    window.addEventListener("resize", kick);
    return () => {
      window.clearTimeout(timer);
      anims.forEach((a) => a.cancel());
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", kick);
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
    <section ref={sectionRef} aria-label="How a build moves" data-cursor="Scroll" style={{ height: "680svh" }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div ref={scalerRef} className="absolute inset-0 will-change-transform">
          <div ref={worldRef} className="absolute inset-0 will-change-transform">
            {FILLERS.map((f) => (
              <div key={f.text} aria-hidden className="absolute h-full w-full overflow-hidden" style={{ left: `${f.pos[0] * 100}%`, top: `${f.pos[1] * 100}%` }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- transformed every frame */}
                <img data-filler-img src={f.src} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover will-change-transform" style={{ transform: "scale(1.18)" }} />
                <span className="absolute inset-0 bg-[#03050a]/55" />
                <div className="relative flex h-full flex-col items-center justify-center">
                  <span className="text-[clamp(10rem,30vw,26rem)] font-semibold leading-none tracking-[-0.06em] text-[#f3efe6]/[0.12]">{f.text}</span>
                  <span className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-[#f3efe6]/60">{f.note}</span>
                </div>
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
                  className="absolute inset-0 overflow-hidden"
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

        {/* The flash: black tiles over the board that clear in a checkerboard sweep onto step one. */}
        <div ref={tilesRef} aria-hidden className="pointer-events-none absolute inset-0 z-20 grid" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)`, gridTemplateRows: `repeat(${ROWS}, 1fr)` }}>
          {TILES.map((t) => (
            <span key={`${t.c}-${t.r}`} className="-m-px bg-black" style={{ opacity: 0 }} />
          ))}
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
