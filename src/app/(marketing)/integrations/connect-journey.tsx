"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Three ways to connect, as one camera move over three full-screen photographs:
 *
 *   or ours ─┐
 *            │ blend up
 *   your keys ◀── glide left ── sign in once  ◀── arrives from the right and opens out
 *
 * "Sign in once" arrives as a framed photo beside the title, slides to the centre and opens out to full screen.
 * The camera then glides left into "Your keys", and blends up into "Or ours". The integrations index (after this
 * section, `.after-pinned`) then rises over the last page as it fades. Each photo reaches a quarter screen into its
 * neighbour and fades over it, so the backgrounds blend. Scroll-scrubbed with a smoothed progress, transform and
 * opacity only (plus static CSS masks). Details are plain type: no lines, dots or accent colours.
 * Reduced motion: the three pages stack.
 */

type Way = { n: string; kicker: string; title: [string, string]; line: string; src: string; pos: [number, number]; points: [string, string][]; foot: string };

const WAYS: Way[] = [
  {
    n: "01",
    kicker: "OAuth",
    title: ["Sign in", "once"],
    line: "Connect the accounts you already use. No keys to copy, nothing to configure.",
    src: "/arctic/greenland.jpg",
    pos: [0, 0],
    points: [
      ["One click", "Sign in with the account you already have."],
      ["Only what a build needs", "Corvane asks for the access a build uses, nothing more."],
      ["Revoke any time", "Disconnect in the Vault and the access ends at once."],
    ],
    foot: "Figma, Lovable, Base44 and GitHub",
  },
  {
    n: "02",
    kicker: "Bring your own keys",
    title: ["Your", "keys"],
    line: "Use your Anthropic, OpenAI and Google keys, and pay the providers directly at their prices.",
    src: "/arctic/wickersham.jpg",
    pos: [-1, 0],
    points: [
      ["Encrypted at rest", "Keys are stored sealed and never reach the browser."],
      ["Only the last four shown", "Enough to recognise a key, never enough to use it."],
      ["A cap for each provider", "Set a limit per key; Corvane asks before it goes over."],
    ],
    foot: "Corvane adds nothing on top of your keys",
  },
  {
    n: "03",
    kicker: "Platform credits",
    title: ["Or", "ours"],
    line: "No accounts to wire up. Run on Corvane’s compute and pay for what you use.",
    src: "/arctic/cabin.jpg",
    pos: [-1, -1],
    points: [
      ["No setup", "Start a build without connecting anything."],
      ["Pay as you go", "Every run’s spend shows on Billing as it happens."],
      ["Priority workers", "Faster sandboxes and browser checks for long builds."],
    ],
    foot: "Switch to your own keys whenever you like",
  },
];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const span = (q: number, a: number, b: number) => clamp01((q - a) / (b - a));
const glide = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t));
/** The camera's travel between pages: mostly steady with the scroll, eased just at the ends. */
const travel = (t: number) => 0.55 * glide(t) + 0.45 * clamp01(t);

const T = {
  slide: [0, 0.1],
  expand: [0.06, 0.2],
  swap: [0.18, 0.21],
  hold1: [0.21, 0.3],
  left: [0.3, 0.47],
  hold2: [0.47, 0.56],
  up: [0.56, 0.72],
  hold3: [0.72, 0.815],
  // Starts where the index's top reaches the bottom of the screen: (640 - 200) / (640 - 100) svh.
  out: [0.815, 0.97],
} as const;

const SHADE = "rgb(3 5 10 / 0.5)";
const PANEL_SHADE = "radial-gradient(50% 50% at 50% 50%, rgb(3 5 10 / 0.4) 0%, rgb(3 5 10 / 0.18) 60%, transparent 100%)";
const BLEED = 0.25;

function Page({ way }: { way: Way }) {
  const label = "font-mono text-[10px] uppercase tracking-[0.18em] text-[#f3efe6]/55";
  return (
    <>
      <span aria-hidden className="absolute inset-0" style={{ background: PANEL_SHADE }} />
      <div className="relative mx-auto grid h-full max-w-6xl grid-rows-[auto_1fr] gap-6 px-5 pb-20 pt-24 md:grid-cols-[1fr_minmax(0,26rem)] md:grid-rows-1 md:items-center md:gap-12 md:px-6 md:pb-16 md:pt-20">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#f3efe6]/65">
            {way.n} · {way.kicker}
          </p>
          <h3 className="mt-4 text-[clamp(3rem,8vw,7.5rem)] font-semibold uppercase leading-[0.86] tracking-[-0.055em] text-[#f3efe6]">
            {way.title[0]}
            <span className="block font-[family-name:var(--font-display)] font-normal normal-case italic tracking-[-0.02em]">{way.title[1]}</span>
          </h3>
          <p className="mt-5 max-w-md text-[clamp(1.05rem,1.5vw,1.3rem)] leading-snug text-[#f3efe6]/85">{way.line}</p>
        </div>
        <div className="self-start md:self-center">
          <ol className="space-y-5">
            {way.points.map(([k, v]) => (
              <li key={k} data-reveal>
                <span className="block text-[16px] font-medium leading-snug text-[#f3efe6] md:text-[17px]">{k}</span>
                <span className="mt-0.5 block text-[14px] leading-snug text-[#f3efe6]/72 md:text-[15px]">{v}</span>
              </li>
            ))}
          </ol>
          <p data-reveal className="mt-8">
            <span className={label}>{way.n === "01" ? "Works with" : way.n === "02" ? "The point" : "Any time"}</span>
            <span className="mt-2 block font-[family-name:var(--font-display)] text-[clamp(1.35rem,2vw,1.75rem)] italic leading-snug text-[#f3efe6]">{way.foot}</span>
          </p>
        </div>
      </div>
    </>
  );
}

export function ConnectJourney() {
  const reduce = useReducedMotion();
  const sectionRef = React.useRef<HTMLElement>(null);
  const boardRef = React.useRef<HTMLDivElement>(null);
  const worldRef = React.useRef<HTMLDivElement>(null);
  const cardRef = React.useRef<HTMLDivElement>(null);
  const leadRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const section = sectionRef.current!;
    const board = boardRef.current!;
    const world = worldRef.current!;
    const card = cardRef.current!;
    const lead = leadRef.current!;
    const imgs = [...world.querySelectorAll<HTMLElement>("[data-img]")];
    const pages = [...world.querySelectorAll<HTMLElement>("[data-page]")];
    const reveals = pages.map((p) => [...p.querySelectorAll<HTMLElement>("[data-reveal]")]);
    const cardReveals = [...card.querySelectorAll<HTMLElement>("[data-reveal]")];
    cardReveals.forEach((el) => (el.style.opacity = "0"));
    let raf = 0;
    let visible = false;

    const frame = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const target = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
      // Tied straight to the scroll (which Lenis already smooths): no second layer of smoothing, so the pages move
      // with your hand and stop when it stops.
      const q = target;
      const vw = window.innerWidth;

      // The arrival: the title on the left, "Sign in once" framed on the right; it slides to the centre and opens out.
      const sl = glide(span(q, T.slide[0], T.slide[1]));
      const ex = glide(span(q, T.expand[0], T.expand[1]));
      card.style.transform = `translate3d(${((1 - sl) * vw * 0.26).toFixed(1)}px, 0, 0) scale(${(0.5 + 0.5 * ex).toFixed(4)})`;
      lead.style.transform = `translate3d(${(-sl * vw * 0.45).toFixed(1)}px, 0, 0)`;
      lead.style.opacity = (1 - glide(span(q, 0.02, 0.09))).toFixed(3);
      // Once it fills the screen, the board (identical underneath) takes over.
      const sw = glide(span(q, T.swap[0], T.swap[1]));
      // The fade-out follows the real scroll (not the smoothed one), so it keeps pace with the index rising over it.
      const out = glide(span(target, T.out[0], T.out[1]));
      card.style.opacity = (1 - sw).toFixed(3);
      board.style.opacity = (sw * (1 - out)).toFixed(3);

      // The camera: hold on "Sign in once", glide left to "Your keys", hold, blend up to "Or ours", hold.
      let cx = 0;
      let cy = 0;
      if (q >= T.left[0]) cx = -travel(span(q, T.left[0], T.left[1]));
      if (q >= T.up[0]) cy = -travel(span(q, T.up[0], T.up[1]));
      world.style.transform = `translate3d(${(-cx * 100).toFixed(3)}%, ${(-cy * 100).toFixed(3)}%, 0)`;
      WAYS.forEach((w, i) => {
        const dx = w.pos[0] - cx;
        const dy = w.pos[1] - cy;
        imgs[i].style.transform = `translate3d(${(-dx * 5).toFixed(2)}%, ${(-dy * 5).toFixed(2)}%, 0) scale(1.12)`;
      });

      // Each page's details begin to surface as the camera settles on it, not after a dead stretch.
      const holds = [
        [T.swap[0], T.hold1[1] - 0.01],
        [T.left[1] - 0.04, T.hold2[1] - 0.01],
        [T.up[1] - 0.04, T.hold3[1] - 0.02],
      ];
      reveals.forEach((items, i) => {
        const rr = span(q, holds[i][0], holds[i][1]);
        items.forEach((el, j) => {
          const t = glide(clamp01((rr - (j / items.length) * 0.75) / 0.25));
          el.style.opacity = t.toFixed(3);
          el.style.transform = `translate3d(0, ${((1 - t) * 18).toFixed(1)}px, 0)`;
        });
      });

      if (visible) raf = requestAnimationFrame(frame);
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
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", kick);
    };
  }, [reduce]);

  if (reduce) {
    return (
      <section aria-label="Three ways to connect">
        {WAYS.map((w) => (
          <div key={w.n} className="relative min-h-[100svh] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- static fallback */}
            <img src={w.src} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <span aria-hidden className="absolute inset-0" style={{ background: SHADE }} />
            <Page way={w} />
          </div>
        ))}
      </section>
    );
  }

  // Masks: "Your keys" reaches a quarter screen right, into "Sign in once", fading out as it goes; "Or ours" reaches a
  // quarter screen down, into "Your keys", fading out the same way. Later photos sit on top, so each blends over the
  // one before.
  const share = (2 * BLEED) / (1 + BLEED);
  const masks = [
    undefined,
    `linear-gradient(to right, #000 ${((1 - share) * 100).toFixed(2)}%, transparent 100%)`,
    `linear-gradient(to bottom, #000 ${((1 - share) * 100).toFixed(2)}%, transparent 100%)`,
  ];
  const boxes: React.CSSProperties[] = [
    // Sign in once: its own square, reaching a quarter screen left (under Your keys' fade).
    { left: `${-BLEED * 100}%`, top: "0%", width: `${(1 + BLEED) * 100}%`, height: "100%" },
    // Your keys: its square, a quarter right (fading) and a quarter up (under Or ours' fade).
    { left: "-100%", top: `${-BLEED * 100}%`, width: `${(1 + BLEED) * 100}%`, height: `${(1 + BLEED) * 100}%` },
    // Or ours: its square and a quarter down (fading).
    { left: "-100%", top: "-100%", width: "100%", height: `${(1 + BLEED) * 100}%` },
  ];

  return (
    <section ref={sectionRef} aria-label="Three ways to connect" style={{ height: "640svh" }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div ref={boardRef} className="absolute inset-0" style={{ opacity: 0 }}>
          <div ref={worldRef} className="absolute inset-0 will-change-transform">
            {WAYS.map((w, i) => (
              <div key={w.n} aria-hidden className="absolute overflow-hidden" style={{ ...boxes[i], maskImage: masks[i], WebkitMaskImage: masks[i] }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- transformed every frame */}
                <img data-img src={w.src} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover will-change-transform" style={{ transform: "scale(1.12)" }} />
                <span className="absolute inset-0" style={{ background: SHADE }} />
              </div>
            ))}
            {WAYS.map((w) => (
              <div key={w.n} data-page className="absolute h-full w-full" style={{ left: `${w.pos[0] * 100}%`, top: `${w.pos[1] * 100}%` }} aria-label={`${w.n} ${w.kicker}: ${w.title.join(" ")}`}>
                <Page way={w} />
              </div>
            ))}
          </div>
        </div>

        {/* The arrival card: "Sign in once" framed, a little larger than the screen so its rounded corners sit off
            screen once it has opened out. */}
        <div ref={cardRef} aria-hidden className="absolute -inset-6 overflow-hidden rounded-[24px] will-change-transform" style={{ transform: "translate3d(26vw,0,0) scale(0.5)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- transformed every frame */}
          <img src={WAYS[0].src} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{ transform: "scale(1.12)" }} />
          <span className="absolute inset-0" style={{ background: SHADE }} />
          <div className="absolute inset-6">
            <Page way={WAYS[0]} />
          </div>
        </div>

        <div ref={leadRef} className={cn("pointer-events-none absolute inset-y-0 left-0 flex w-full items-center will-change-transform md:w-[42vw]")}>
          <div className="px-5 md:pl-[8vw]">
            <p className="eyebrow">Three ways to connect</p>
            <h2 className="mt-5 font-[family-name:var(--font-display)] text-[clamp(3rem,6.5vw,6.4rem)] leading-[0.92] text-[#f3efe6]">
              Plug in, <em>your way</em>
            </h2>
            <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-[#f3efe6]/60">Keep scrolling →</p>
          </div>
        </div>
      </div>
    </section>
  );
}
