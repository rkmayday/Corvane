"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";

/**
 * Three ways to connect, as a staircase.
 *
 * It opens on a formal title, "Three means of connection", beside a large Roman numeral III drawn in a colour taken
 * from the photo (Kirkjufell, Iceland). Scrolling down, III's serif caps fall away and its three bars break in half;
 * the six halves fly into place as the staircase's six connected pieces, _|_|_| (lower halves lie down as treads,
 * upper halves stand as risers), and a small framed card of each page steps onto its tread. Scrolling down, the
 * camera goes to the first step and moves into its card until the card fills the screen and becomes the page
 * ("Sign in once"); its details surface. Scrolling on, the camera comes back out, the background changes and the
 * staircase takes on the next page's colour, and it goes in to the second step ("Your keys"); then the same for the
 * third ("Or ours"). After that the integrations index (`.after-pinned`) rises over the last page as it fades.
 *
 * Scroll-scrubbed (it runs backwards going up), transform and opacity only, plus the staircase's SVG fill
 * attributes, written in one rAF that runs while the section is on screen. Reduced motion: the pages stack.
 */

type Way = { n: string; kicker: string; title: [string, string]; line: string; src: string; points: [string, string][]; footLabel: string; foot: string };

const WAYS: Way[] = [
  {
    n: "01",
    kicker: "OAuth",
    title: ["Sign in", "once"],
    line: "Connect the accounts you already use. No keys to copy, nothing to configure.",
    src: "/arctic/greenland.jpg",
    points: [
      ["One click", "Sign in with the account you already have."],
      ["Only what a build needs", "Corvane asks for the access a build uses, nothing more."],
      ["Revoke any time", "Disconnect in the Vault and the access ends at once."],
    ],
    footLabel: "Works with",
    foot: "Figma, Lovable, Base44 and GitHub",
  },
  {
    n: "02",
    kicker: "Bring your own keys",
    title: ["Your", "keys"],
    line: "Use your Anthropic, OpenAI and Google keys, and pay the providers directly at their prices.",
    src: "/arctic/wickersham.jpg",
    points: [
      ["Encrypted at rest", "Keys are stored sealed and never reach the browser."],
      ["Only the last four shown", "Enough to recognise a key, never enough to use it."],
      ["A cap for each provider", "Set a limit per key; Corvane asks before it goes over."],
    ],
    footLabel: "The point",
    foot: "Corvane adds nothing on top of your keys",
  },
  {
    n: "03",
    kicker: "Platform credits",
    title: ["Or", "ours"],
    line: "No accounts to wire up. Run on Corvane’s compute and pay for what you use.",
    src: "/arctic/cabin.jpg",
    points: [
      ["No setup", "Start a build without connecting anything."],
      ["Pay as you go", "Every run’s spend shows on Billing as it happens."],
      ["Priority workers", "Faster sandboxes and browser checks for long builds."],
    ],
    footLabel: "Any time",
    foot: "Switch to your own keys whenever you like",
  },
];

/** The scene behind the staircase while you climb towards each step, and the staircase's colour there (RGB). */
const SCENES: { src: string; rgb: [number, number, number] }[] = [
  { src: "/arctic/kirkjufell.jpg", rgb: [118, 214, 186] }, // teal from the aurora over Kirkjufell
  { src: "/arctic/wickersham.jpg", rgb: [124, 222, 132] }, // the green of Your keys
  { src: "/arctic/cabin.jpg", rgb: [236, 170, 104] }, // the warm cabin light of Or ours
];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const span = (q: number, a: number, b: number) => clamp01((q - a) / (b - a));
const glide = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t));

/** Per page: go in, stay (details surface), come back out. The last page fades instead as the index rises. */
const PAGES = [
  { inn: [0.15, 0.25], hold: [0.25, 0.34], out: [0.34, 0.41] },
  { inn: [0.41, 0.51], hold: [0.51, 0.6], out: [0.6, 0.67] },
  { inn: [0.67, 0.77], hold: [0.77, 0.839], out: [2, 3] },
] as const;
// Starts where the index's top reaches the bottom of the screen: (720 - 200) / (720 - 100) svh.
const FADE = [0.839, 0.97] as const;
/** The opening: III's caps fall away and its bars break in half, then the six halves become the staircase, then the
 *  cards step onto it. */
const FORM = { split: [0.02, 0.05], fly: [0.05, 0.12], cards: [0.1, 0.15] } as const;

type Box = { x: number; y: number; w: number; h: number };

/** Card size as a share of the screen (same proportions as the screen, so a filled card is exactly the page). */
const CARD = 0.24;

const SHADE = "rgb(3 5 10 / 0.5)";
const PANEL_SHADE = "radial-gradient(50% 50% at 50% 50%, rgb(3 5 10 / 0.4) 0%, rgb(3 5 10 / 0.18) 60%, transparent 100%)";

function Page({ way }: { way: Way }) {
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
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#f3efe6]/55">{way.footLabel}</span>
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
  const stageRef = React.useRef<HTMLDivElement>(null);
  const worldRef = React.useRef<HTMLDivElement>(null);
  const leadRef = React.useRef<HTMLDivElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);
  const stairRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const section = sectionRef.current!;
    const stage = stageRef.current!;
    const world = worldRef.current!;
    const stair = stairRef.current!;
    const lead = leadRef.current!;
    const svg = svgRef.current!;
    const scenes = [...stage.querySelectorAll<HTMLElement>("[data-scene]")];
    const cards = [...world.querySelectorAll<HTMLElement>("[data-card]")];
    const labels = [...world.querySelectorAll<HTMLElement>("[data-card-label]")];
    const pages = [...stage.querySelectorAll<HTMLElement>("[data-page]")];
    const reveals = pages.map((p) => [...p.querySelectorAll<HTMLElement>("[data-reveal]")]);
    const body = svg.querySelector<SVGPathElement>("[data-stair-body]")!;
    const segs = [...svg.querySelectorAll<SVGRectElement>("[data-seg]")];
    const caps = [...svg.querySelectorAll<SVGRectElement>("[data-cap]")];
    const stops = [...svg.querySelectorAll<SVGStopElement>("stop")];
    let raf = 0;
    let visible = false;
    let geo = { vw: 1, vh: 1, cw: 1, centres: [] as [number, number][], from: [] as Box[], to: [] as Box[], lift: 1 };
    const put = (el: SVGRectElement, b: Box) => {
      el.setAttribute("x", b.x.toFixed(1));
      el.setAttribute("y", b.y.toFixed(1));
      el.setAttribute("width", Math.max(0, b.w).toFixed(1));
      el.setAttribute("height", Math.max(0, b.h).toFixed(1));
    };

    // Lay the staircase out for this screen: three steps rising left to right, a card standing on each.
    const layout = () => {
      const vw = stage.clientWidth;
      const vh = stage.clientHeight;
      const cw = vw * CARD;
      const ch = vh * CARD;
      const stepW = vw * 0.27;
      const x0 = vw * 0.1;
      const centres: [number, number][] = [0, 1, 2].map((k) => [x0 + stepW * (k + 0.5), vh * (0.66 - 0.2 * k)]);
      const tops = centres.map(([, y]) => y + ch / 2 + vh * 0.018);
      const rise = tops[0] - tops[1];
      const th = Math.max(4, Math.min(vw, vh) * 0.011);
      // The staircase as six connected pieces, _|_|_| : each tread, then the riser up from its right end.
      const to: Box[] = [];
      [0, 1, 2].forEach((k) => {
        const left = x0 + stepW * k;
        const right = left + stepW;
        const up = k < 2 ? tops[k + 1] : tops[2] - rise;
        to.push({ x: left, y: tops[k], w: stepW, h: th }); // tread
        to.push({ x: right - th, y: up, w: th, h: tops[k] - up + th }); // riser
      });
      // A faint body under the outline, following the same steps.
      const d = `M${x0} ${vh * 1.6}V${tops[0]}H${x0 + stepW}V${tops[1]}H${x0 + 2 * stepW}V${tops[2]}H${x0 + 3 * stepW}V${tops[2] - rise}H${vw * 1.4}V${vh * 1.6}Z`;
      body.setAttribute("d", d);
      // The numeral III: three bars, each split into a lower and an upper half (lower half -> tread, upper -> riser).
      const portrait = vw < vh;
      const u = Math.min(vw, vh);
      const barH = u * 0.42;
      const barW = u * 0.034;
      const gap = u * 0.07;
      const xc = vw * (portrait ? 0.5 : 0.72);
      const yc = vh * (portrait ? 0.62 : 0.47);
      const from: Box[] = [];
      [0, 1, 2].forEach((k) => {
        const x = xc + (k - 1) * (barW + gap) - barW / 2;
        from.push({ x, y: yc, w: barW, h: barH / 2 }); // lower half
        from.push({ x, y: yc - barH / 2, w: barW, h: barH / 2 }); // upper half
      });
      const capW = 3 * barW + 2 * gap + u * 0.07;
      const capH = barW * 0.55;
      put(caps[0], { x: xc - capW / 2, y: yc - barH / 2 - capH, w: capW, h: capH });
      put(caps[1], { x: xc - capW / 2, y: yc + barH / 2, w: capW, h: capH });
      svg.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
      cards.forEach((c, k) => {
        c.style.width = `${cw}px`;
        c.style.height = `${ch}px`;
        c.style.left = `${centres[k][0] - cw / 2}px`;
        c.style.top = `${centres[k][1] - ch / 2}px`;
      });
      geo = { vw, vh, cw, centres, from, to, lift: u * 0.05 };
    };
    layout();

    const frame = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const q = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
      const { vw, vh, cw, centres } = geo;
      const S = vw / cw; // the zoom at which a card fills the screen

      // Which page the camera is on, and how far in (0 = the whole staircase, 1 = the page fills the screen).
      let focus = 0;
      let z = 0;
      PAGES.forEach((p, k) => {
        if (q >= p.inn[0] && q < p.inn[1]) {
          focus = k;
          z = glide(span(q, p.inn[0], p.inn[1]));
        } else if (q >= p.hold[0] && q < p.hold[1]) {
          focus = k;
          z = 1;
        } else if (q >= p.out[0] && q < p.out[1]) {
          focus = k;
          z = 1 - glide(span(q, p.out[0], p.out[1]));
        }
      });
      if (q >= PAGES[2].hold[0]) {
        focus = 2;
        z = 1;
      }

      // The camera: a dolly into the focused card. Zoom grows evenly to the eye (geometric), and the card's centre
      // travels to the middle of the screen in step with the zoom.
      const s = Math.pow(S, z);
      const f = (s - 1) / (S - 1);
      const [px, py] = centres[focus] ?? [vw / 2, vh / 2];
      const cx = px + (vw / 2 - px) * f;
      const cy = py + (vh / 2 - py) * f;
      const cam = `translate3d(${(cx - s * px).toFixed(2)}px, ${(cy - s * py).toFixed(2)}px, 0) scale(${s.toFixed(5)})`;
      world.style.transform = cam;
      stair.style.transform = cam;

      // The card's small label gives way as you go in, so it never overlaps the page's own title.
      labels.forEach((lb, k) => (lb.style.opacity = (k === focus ? 1 - span(z, 0.2, 0.6) : 1).toFixed(3)));

      // The full-screen page takes over as its card fills the screen (they are the same picture).
      pages.forEach((p, k) => {
        const on = k === focus ? span(z, 0.86, 1) : 0;
        p.style.opacity = on.toFixed(3);
        p.style.visibility = on > 0 ? "visible" : "hidden";
      });

      // The scene behind the staircase changes on the way out of each page, and the staircase changes colour with it.
      const t1 = glide(span(q, PAGES[0].out[0], PAGES[0].out[1]));
      const t2 = glide(span(q, PAGES[1].out[0], PAGES[1].out[1]));
      scenes[1].style.opacity = t1.toFixed(3);
      scenes[2].style.opacity = t2.toFixed(3);
      scenes.forEach((sc) => (sc.style.transform = `scale(${(1.06 + 0.05 * z).toFixed(4)})`));
      const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
      const c = `rgb(${mix(mix(SCENES[0].rgb, SCENES[1].rgb, t1), SCENES[2].rgb, t2).join(" ")})`;
      stops.forEach((st) => st.setAttribute("stop-color", c));
      segs.forEach((t) => t.setAttribute("fill", c));
      caps.forEach((t) => t.setAttribute("fill", c));

      // The opening act. III's serif caps fade as its bars break in half (the halves part a little), then each
      // half flies to its place: lower halves lie down as treads, upper halves stand as risers.
      const sp = glide(span(q, FORM.split[0], FORM.split[1]));
      caps.forEach((cp) => cp.setAttribute("opacity", (1 - sp).toFixed(3)));
      segs.forEach((el, i) => {
        const a = geo.from[i];
        const b = geo.to[i];
        if (!a || !b) return;
        const lower = i % 2 === 0;
        const parted = { ...a, y: a.y + (lower ? 1 : -1) * geo.lift * sp };
        const t = glide(span(q, FORM.fly[0] + Math.floor(i / 2) * 0.008, FORM.fly[1] + Math.floor(i / 2) * 0.008));
        // A tread tips over: it flattens first, then stretches along its step. A riser simply travels and resizes.
        const th = lower ? glide(span(t, 0, 0.55)) : t;
        const tw = lower ? glide(span(t, 0.35, 1)) : t;
        put(el, {
          x: parted.x + (b.x - parted.x) * t,
          y: parted.y + (b.y - parted.y) * t,
          w: parted.w + (b.w - parted.w) * tw,
          h: parted.h + (b.h - parted.h) * th,
        });
      });
      const formed = glide(span(q, FORM.fly[0] + 0.03, FORM.fly[1] + 0.02));
      body.setAttribute("opacity", formed.toFixed(3));
      cards.forEach((cd, k) => {
        const t = glide(span(q, FORM.cards[0] + k * 0.012, FORM.cards[1] + k * 0.012));
        cd.style.opacity = t.toFixed(3);
        cd.style.transform = `translate3d(0, ${((1 - t) * 24).toFixed(1)}px, 0)`;
      });

      // Before the first step: the title, which steps aside as the camera starts to climb.
      const l = glide(span(q, FORM.fly[0], FORM.fly[1]));
      lead.style.opacity = (1 - l).toFixed(3);
      lead.style.transform = `translate3d(0, ${(-l * 30).toFixed(1)}px, 0)`;

      // Each page's details surface while you stand on it.
      reveals.forEach((items, k) => {
        const rr = span(q, PAGES[k].hold[0] - 0.03, PAGES[k].hold[1] - 0.02);
        items.forEach((el, j) => {
          const t = glide(clamp01((rr - (j / items.length) * 0.75) / 0.25));
          el.style.opacity = t.toFixed(3);
          el.style.transform = `translate3d(0, ${((1 - t) * 18).toFixed(1)}px, 0)`;
        });
      });

      // The whole stage fades with the last page as the index rises over it.
      stage.style.opacity = (1 - glide(span(q, FADE[0], FADE[1]))).toFixed(3);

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
      { rootMargin: "200px 0px" },
    );
    io.observe(section);
    frame();
    window.addEventListener("resize", onResize);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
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

  return (
    <section ref={sectionRef} aria-label="Three ways to connect" style={{ height: "720svh" }}>
      <div ref={stageRef} className="sticky top-0 h-[100svh] overflow-hidden">
        {/* The scene behind the staircase. */}
        {SCENES.map((sc, i) => (
          <div key={sc.src} data-scene aria-hidden className="absolute inset-0 will-change-transform" style={{ opacity: i === 0 ? 1 : 0 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- crossfaded by the scroll */}
            <img src={sc.src} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute inset-0" style={{ background: "rgb(3 5 10 / 0.45)" }} />
          </div>
        ))}

        {/* The staircase (and III before it), drawn as light in the scene: its own layer, screen-blended onto the
            photograph so the sky and land show through its colour, with a soft glow, fading into the ground. It moves
            with the cards' layer below, by the same camera transform. */}
        <div ref={stairRef} aria-hidden className="absolute inset-0 origin-top-left will-change-transform" style={{ mixBlendMode: "screen" }}>
          <svg
            ref={svgRef}
            className="absolute inset-0 h-full w-full overflow-visible"
            preserveAspectRatio="none"
            style={{ maskImage: "linear-gradient(to bottom, #000 72%, transparent 100%)", WebkitMaskImage: "linear-gradient(to bottom, #000 72%, transparent 100%)" }}
          >
            <defs>
              <linearGradient id="stair-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="rgb(118 214 186)" stopOpacity="0.22" />
                <stop offset="0.5" stopColor="rgb(118 214 186)" stopOpacity="0" />
              </linearGradient>
              <filter id="stair-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="soft" />
                <feMerge>
                  <feMergeNode in="soft" />
                  <feMergeNode in="soft" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <path data-stair-body fill="url(#stair-fill)" opacity="0" />
            <g filter="url(#stair-glow)">
              {/* Six pieces: tread, riser, tread, riser, tread, riser. They start as the halves of III's bars. */}
              {[0, 1, 2, 3, 4, 5].map((k) => (
                <rect key={k} data-seg fill="rgb(118 214 186)" fillOpacity="0.8" />
              ))}
              {/* III's serif caps, top and bottom. */}
              <rect data-cap fill="rgb(118 214 186)" fillOpacity="0.8" />
              <rect data-cap fill="rgb(118 214 186)" fillOpacity="0.8" />
            </g>
          </svg>
        </div>

        {/* The cards on the steps, moved by the same camera. */}
        <div ref={worldRef} aria-hidden className="absolute inset-0 origin-top-left will-change-transform">
          {WAYS.map((w) => (
            <div key={w.n} data-card className="absolute overflow-hidden rounded-[10px] shadow-[0_30px_60px_-30px_rgb(0_0_0/0.9)]" style={{ opacity: 0 }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- moved with the camera */}
              <img src={w.src} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
              <span className="absolute inset-0" style={{ background: SHADE }} />
              <div data-card-label className="absolute inset-x-[8%] bottom-[9%]">
                <p className="font-mono text-[7px] uppercase tracking-[0.18em] text-[#f3efe6]/70 md:text-[9px]">{w.n}</p>
                <p className="mt-1 text-[11px] font-semibold uppercase leading-[0.9] tracking-[-0.04em] text-[#f3efe6] md:text-[18px]">
                  {w.title[0]} <em className="font-[family-name:var(--font-display)] font-normal normal-case">{w.title[1]}</em>
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* The pages, full screen, each taking over as its card fills the screen. */}
        {WAYS.map((w) => (
          <div key={w.n} data-page className="absolute inset-0" style={{ opacity: 0, visibility: "hidden" }} aria-label={`${w.n} ${w.kicker}: ${w.title.join(" ")}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- static under its page */}
            <img src={w.src} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            <span aria-hidden className="absolute inset-0" style={{ background: SHADE }} />
            <Page way={w} />
          </div>
        ))}

        {/* Before the first step. */}
        <div ref={leadRef} className="pointer-events-none absolute left-0 top-0 px-5 pt-24 md:px-[8vw] md:pt-28">
          <p className="eyebrow">Of connecting Corvane</p>
          <h2 className="mt-4 max-w-[12ch] font-[family-name:var(--font-display)] text-[clamp(2.8rem,6vw,6rem)] leading-[0.92] text-[#f3efe6]">
            Three means <em>of connection</em>
          </h2>
          <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#f3efe6]/60">Scroll to climb ↓</p>
        </div>
      </div>
    </section>
  );
}
