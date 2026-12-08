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
 * Scrolling down into it, the plan page arrives as a checkerboard of its own photograph (tiles dropping in row by row,
 * alternate squares first, scrubbed with the scroll); then its title and details surface. Scrolling on, the camera glides down-left into step two (the AIs talking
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
  hold1: [0, 0.17],
  pan1: [0.17, 0.37],
  hold2: [0.37, 0.5],
  pan2: [0.5, 0.7],
  hold3: [0.7, 0.815],
  // The last screen: "One core. Nine minds." (pulled up a screen, .after-steps) rises over step three as it fades.
  // Starts where that section's top reaches the bottom of the screen: (640 - 200) / (640 - 100) svh.
  out: [0.815, 0.97],
} as const;

/** The checkerboard the plan page arrives through: tiles of its photo that drop in row by row, alternate squares first. */
const COLS = 8;
const ROWS = 5;
/** Shading shared by the page and the checkerboard's tiles, so the hand-over between them is invisible. */
const SHADE = "rgb(3 5 10 / 0.55)";
const PANEL_SHADE = "radial-gradient(50% 50% at 50% 50%, rgb(3 5 10 / 0.38) 0%, rgb(3 5 10 / 0.18) 60%, transparent 100%)";
/** Each step's photo reaches a quarter screen above and below its own square; the next one fades in over the overlap. */
const BLEED = 0.25;
/** A soft ease for fades and arrivals. */
const glide = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t));
/** The camera's travel between pages: mostly steady with the scroll, eased just at the ends, so it neither lags at the
 *  start nor lurches in the middle. */
const travel = (t: number) => 0.55 * glide(t) + 0.45 * clamp01(t);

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
        style={{ background: PANEL_SHADE }}
      />
      <div className="relative mx-auto grid h-full max-w-6xl grid-rows-[auto_1fr] gap-6 px-5 pb-20 pt-24 md:grid-cols-[1fr_minmax(0,26rem)] md:grid-rows-1 md:items-center md:gap-12 md:px-6 md:pb-16 md:pt-20">
        <div data-lead>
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
  const stickyRef = React.useRef<HTMLDivElement>(null);
  const navRef = React.useRef<HTMLOListElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const section = sectionRef.current!;
    const sticky = stickyRef.current!;
    const world = worldRef.current!;
    const scaler = scalerRef.current!;
    const panels = [...world.querySelectorAll<HTMLElement>("[data-panel]")];
    const lead = panels[0].querySelector<HTMLElement>("[data-lead]")!;
    const imgs = [...world.querySelectorAll<HTMLElement>("[data-img]")];
    const reveals = panels.map((p) => [...p.querySelectorAll<HTMLElement>("[data-reveal]")]);
    const nav = navRef.current!;
    const navItems = [...nav.querySelectorAll<HTMLElement>("[data-nav]")];
    let raf = 0;
    let visible = false;

    // The checkerboard: a fixed layer on <body> (outside the page's transformed wrapper) of tiles that each show
    // their piece of the plan page's photo, lined up exactly with the page as it will sit once pinned.
    const layer = document.createElement("div");
    layer.setAttribute("aria-hidden", "true");
    layer.style.cssText = "position:fixed;inset:0;z-index:35;pointer-events:none;visibility:hidden";
    const tiles = Array.from({ length: COLS * ROWS }, () => {
      const t = document.createElement("div");
      t.style.cssText = "position:absolute;background-repeat:no-repeat;opacity:0;will-change:opacity,transform";
      layer.appendChild(t);
      return t;
    });
    document.body.appendChild(layer);
    let photo: { w: number; h: number } | null = null;
    const pre = new Image();
    pre.onload = () => {
      photo = { w: pre.naturalWidth, h: pre.naturalHeight };
      layout();
    };
    pre.src = STEPS[0].src;

    const layout = () => {
      const vw = sticky.clientWidth;
      const vh = sticky.clientHeight;
      const tw = Math.ceil(vw / COLS);
      const th = Math.ceil(vh / ROWS);
      // Where step one's photo sits in the pinned page: a box two screens wide and 1 + 2 x BLEED tall, object-cover,
      // scaled 1.12 about its centre and nudged 1.5% of its width (the parallax at the camera's start).
      let L = 0;
      let Tt = 0;
      let W = vw;
      let H = vh;
      if (photo) {
        const bw = 2 * vw;
        const bh = (1 + 2 * BLEED) * vh;
        const x0 = -vw;
        const y0 = -BLEED * vh;
        const cs = Math.max(bw / photo.w, bh / photo.h);
        const w = photo.w * cs;
        const h = photo.h * cs;
        const cx = x0 + bw / 2;
        const cy = y0 + bh / 2;
        W = w * 1.12;
        H = h * 1.12;
        L = cx - (cx - (x0 + (bw - w) / 2)) * 1.12 + 0.015 * bw;
        Tt = cy - (cy - (y0 + (bh - h) / 2)) * 1.12;
      }
      tiles.forEach((t, i) => {
        const x = (i % COLS) * tw;
        const y = Math.floor(i / COLS) * th;
        t.style.left = `${x}px`;
        t.style.top = `${y}px`;
        t.style.width = `${tw + 1}px`;
        t.style.height = `${th + 1}px`;
        t.style.backgroundImage = `${PANEL_SHADE}, linear-gradient(${SHADE}, ${SHADE}), url(${STEPS[0].src})`;
        t.style.backgroundSize = `${vw}px ${vh}px, 100% 100%, ${W.toFixed(1)}px ${H.toFixed(1)}px`;
        t.style.backgroundPosition = `${-x}px ${-y}px, 0 0, ${(L - x).toFixed(1)}px ${(Tt - y).toFixed(1)}px`;
      });
    };
    layout();

    const frame = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const target = clamp01(-r.top / Math.max(1, r.height - vh));
      // Smooth the scroll position, so every move eases in and out however the wheel is spun.
      // Tied straight to the scroll (which Lenis already smooths): no second layer of smoothing, so the pages move
      // with your hand and stop when it stops.
      const q = target;

      // Coming down into the steps: the plan page arrives as a checkerboard of its own photo, row by row from the
      // top, alternate squares first, scrubbed with the scroll (it runs backwards going up). Once the section is
      // pinned the real page takes over, identical underneath.
      const e = clamp01(1 - r.top / vh);
      const arriving = e > 0 && e < 1;
      layer.style.visibility = arriving ? "visible" : "hidden";
      // The fade-out follows the real scroll (not the smoothed one), so it keeps pace with the next section rising.
      const out = glide(span(target, T.out[0], T.out[1]));
      scaler.style.opacity = e >= 1 ? (1 - out).toFixed(3) : "0";
      nav.style.opacity = (1 - out).toFixed(3);
      if (arriving) {
        tiles.forEach((t, i) => {
          const c = i % COLS;
          const rr = Math.floor(i / COLS);
          const start = (rr / ROWS) * 0.55 + ((c + rr) % 2) * 0.2;
          const p = glide((e - start) / 0.24);
          t.style.opacity = p.toFixed(3);
          t.style.transform = `translate3d(0, ${(-(1 - p) * 18).toFixed(1)}px, 0)`;
        });
      }

      // The camera: hold, glide down-left, hold, glide down-right, hold.
      let cx = 0;
      let cy = 0;
      if (q >= T.pan1[0] && q < T.pan2[0]) {
        const u = span(q, T.pan1[0], T.pan1[1]);
        cx = -travel(u);
        cy = travel(u);
      } else if (q >= T.pan2[0]) {
        const u = span(q, T.pan2[0], T.pan2[1]);
        cx = -1 + travel(u);
        cy = 1 + travel(u);
      }
      world.style.transform = `translate3d(${(-cx * 100).toFixed(3)}%, ${(-cy * 100).toFixed(3)}%, 0)`;

      // Each photograph drifts against the camera, so the frames have depth as they pass.
      // (A photo is two squares wide and centred at x = -0.5.)
      STEPS.forEach((s, i) => {
        const dx = -0.5 - cx;
        const dy = s.pos[1] - cy;
        imgs[i].style.transform = `translate3d(${(-dx * 3).toFixed(2)}%, ${(-dy * 6).toFixed(2)}%, 0) scale(1.12)`;
      });

      // Step one's title fades in just after the checkerboard lands; then the details surface one by one.
      const l = glide(span(q, 0, 0.04));
      lead.style.opacity = l.toFixed(3);
      lead.style.transform = `translate3d(0, ${((1 - l) * 18).toFixed(1)}px, 0)`;
      // Each page's details begin to surface as the camera settles on it, not after a dead stretch.
      const holds = [
        [0.02, T.hold1[1] - 0.02],
        [T.pan1[1] - 0.04, T.hold2[1] - 0.03],
        [T.pan2[1] - 0.04, T.hold3[1] - 0.025],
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

      if (visible) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onResize = () => {
      layout();
      kick();
    };
    const io = new IntersectionObserver(
      ([en]) => {
        visible = en.isIntersecting;
        kick();
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(section);
    frame();
    window.addEventListener("resize", onResize);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      layer.remove();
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
      <div ref={stickyRef} className="sticky top-0 h-[100svh] overflow-hidden">
        <div ref={scalerRef} className="absolute inset-0" style={{ opacity: 0 }}>
          <div ref={worldRef} className="absolute inset-0 will-change-transform">
            {/* The photographs. Each is two squares wide and reaches a quarter screen past its own square above and
                below; each later one fades in over the one before across that overlap, so the backgrounds blend
                into each other as the camera moves down, with no hard edge. */}
            {STEPS.map((s, i) => {
              const fade = i === 0 ? undefined : `linear-gradient(to bottom, transparent 0%, #000 ${((2 * BLEED) / (1 + 2 * BLEED)) * 100}%)`;
              return (
                <div
                  key={s.n}
                  aria-hidden
                  className="absolute w-[200%] overflow-hidden"
                  style={{ left: "-100%", top: `${(s.pos[1] - BLEED) * 100}%`, height: `${(1 + 2 * BLEED) * 100}%`, maskImage: fade, WebkitMaskImage: fade }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- transformed every frame */}
                  <img data-img src={s.src} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover will-change-transform" style={{ transform: "scale(1.12)" }} />
                  <span className="absolute inset-0" style={{ background: SHADE }} />
                </div>
              );
            })}
            {/* The pages: words over the photographs, one screen each. */}
            {STEPS.map((s, i) => (
              <div
                key={s.n}
                data-panel
                className="absolute h-full w-full"
                style={{ left: `${s.pos[0] * 100}%`, top: `${s.pos[1] * 100}%` }}
                aria-label={`${s.n} ${s.kicker}: ${s.title.join(" ")}`}
              >
                <PanelBody step={s} index={i} />
              </div>
            ))}
          </div>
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
