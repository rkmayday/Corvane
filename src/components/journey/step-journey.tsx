"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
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
 * you: it's done). Each step's photograph runs on into the square beside it, so the camera only ever crosses the
 * steps' own photos: no extra pictures, no black. The details are plain type: no lines, dots or accent colours.
 */

type Step = { n: string; kicker: string; title: [string, string]; line: string; src: string; pos: [number, number] };

const STEPS: Step[] = [
  { n: "01", kicker: "Step one", title: ["The", "plan"], line: "You write one sentence. Corvane turns it into a full plan before a single line of code is written.", src: "/arctic/cave-figure.jpg", pos: [0, 0] },
  { n: "02", kicker: "Step two", title: ["Route &", "talk"], line: "Each task goes to the AI that does it best. Corvane writes the brief, reads every reply, and sends back anything half done.", src: "/arctic/cave-roof.jpg", pos: [-1, 1] },
  { n: "03", kicker: "Step three", title: ["Then we", "verify"], line: "Every change is built, tested and clicked through in a real browser, round after round, until everything passes.", src: "/arctic/cave-explorer.jpg", pos: [0, 2] },
];

const PLAN = [
  ["The spec", "Every page, flow and edge case, written down before anything is built."],
  ["The data model", "Users, habits, check-ins and streaks, and how they connect."],
  ["The tasks", "Fourteen small jobs, each one small enough to check."],
  ["What done means", "The tests and checks that must pass, agreed up front."],
] as const;

const TALK: { from: string; to: string; text: string }[] = [
  { from: "Corvane", to: "Figma", text: "Design the streaks screen: a calendar, today’s habits and settings. Use our brand tokens." },
  { from: "Figma", to: "Corvane", text: "Three screens and a token file. The calendar has an empty state too." },
  { from: "Corvane", to: "Claude Code", text: "Build the streak counter from the spec, and test what happens at midnight." },
  { from: "Claude Code", to: "Corvane", text: "Done. Six files changed, fourteen tests passing." },
  { from: "Corvane", to: "Gemini", text: "Read the whole change against the spec." },
  { from: "Gemini", to: "Corvane", text: "One gap: streaks break across time zones. A fix is attached." },
];

const CHECKS = [
  ["It builds", "Compiles with no errors or warnings."],
  ["The tests pass", "48 of 48, including the midnight rollover."],
  ["It works in a browser", "Every page opened and clicked through."],
  ["Anyone can use it", "Contrast, labels and keyboard checked."],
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
  const label = "font-mono text-[10px] uppercase tracking-[0.18em] text-[#f3efe6]/55";
  const name = "block text-[16px] font-medium leading-snug text-[#f3efe6] md:text-[17px]";
  const desc = "mt-0.5 block text-[14px] leading-snug text-[#f3efe6]/72 md:text-[15px]";
  const quote = "font-[family-name:var(--font-display)] text-[clamp(1.35rem,2vw,1.75rem)] italic leading-snug text-[#f3efe6]";
  if (index === 0)
    return (
      <div>
        <p data-reveal className={label}>
          The goal
        </p>
        <p data-reveal className={cn(quote, "mt-2")}>
          “A habit tracker with daily streaks.”
        </p>
        <ol className="mt-7 space-y-5">
          {PLAN.map(([k, v]) => (
            <li key={k} data-reveal>
              <span className={name}>{k}</span>
              <span className={desc}>{v}</span>
            </li>
          ))}
        </ol>
      </div>
    );
  if (index === 1)
    return (
      <div>
        <p data-reveal className={label}>
          Between the AIs, not you
        </p>
        <ol className="mt-5 space-y-4">
          {TALK.map((m, i) => (
            <li key={i} data-reveal className={cn(m.from !== "Corvane" && "pl-6 md:pl-10", i > 3 && "max-md:hidden")}>
              <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/50">
                {m.from} to {m.to}
              </span>
              <span className="mt-1 block text-[14px] leading-snug text-[#f3efe6]/90 md:text-[15px]">{m.text}</span>
            </li>
          ))}
        </ol>
        <p data-reveal className={cn(quote, "mt-7")}>
          You stay out of it. Corvane only talks to you when you ask, or when the build is done.
        </p>
      </div>
    );
  return (
    <div>
      <p data-reveal className={label}>
        Checked on every change
      </p>
      <ol className="mt-5 space-y-5">
        {CHECKS.map(([k, v]) => (
          <li key={k} data-reveal>
            <span className={name}>{k}</span>
            <span className={desc}>{v}</span>
          </li>
        ))}
      </ol>
      <div data-reveal className="mt-8">
        <p className={label}>Then, the one message to you</p>
        <p className={cn(quote, "mt-2")}>“Your habit tracker is ready. Everything passes, and the preview is live.”</p>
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
        style={{ background: "radial-gradient(50% 50% at 50% 50%, rgb(3 5 10 / 0.38) 0%, rgb(3 5 10 / 0.18) 60%, transparent 100%)" }}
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
    const imgs = [...world.querySelectorAll<HTMLElement>("[data-img]")];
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
          const delay = (c / COLS) * 720 + ((c + rr) % 2) * 260 + rr * 40;
          return t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, delay, easing: "cubic-bezier(0.33, 0, 0.15, 1)", fill: "forwards" });
        });
      }, 220);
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
      // (A row is two squares wide and centred at x = -0.5.)
      STEPS.forEach((s, i) => {
        const dx = -0.5 - cx;
        const dy = s.pos[1] - cy;
        imgs[i].style.transform = `translate3d(${(-dx * 3).toFixed(2)}%, ${(-dy * 6).toFixed(2)}%, 0) scale(1.12)`;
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
            {STEPS.map((s, i) => (
              // One row per step, two squares wide: the step's photo fills both, so as the camera crosses the empty
              // square it sees the same photograph carry on, never a different picture.
              <div key={s.n} data-row className="absolute h-full w-[200%] overflow-hidden" style={{ left: "-100%", top: `${s.pos[1] * 100}%` }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- transformed every frame */}
                <img data-img src={s.src} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover will-change-transform" style={{ transform: "scale(1.12)" }} />
                <span aria-hidden className="absolute inset-0 bg-[#03050a]/55" />
                <div
                  data-panel
                  className="absolute top-0 h-full w-1/2"
                  style={{ left: s.pos[0] === 0 ? "50%" : "0%" }}
                  aria-label={`${s.n} ${s.kicker}: ${s.title.join(" ")}`}
                >
                  <PanelBody step={s} index={i} />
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
            <li key={s.n} data-nav data-active="false">
              {s.n} {s.title.join(" ")}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
