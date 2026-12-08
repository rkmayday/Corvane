"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { BOAT_LINES, BOAT_SIZE, SNOWPEAK_RIDGE, SNOWPEAK_SIZE } from "./ridge";

/**
 * Three ways to connect.
 *
 * It opens on the title "Three means of connection" with a white Roman numeral III beside the words, over a snowy
 * mountain at night that is still out of focus. Scrolling down, the numeral's caps fall away and its three strokes
 * bend and stretch into the edge of the mountains, each tracing a third of the skyline (traced from the photo, see
 * ./ridge.ts). As the line settles, the mountain comes into focus and the white line gradually disappears: the sharp
 * snowy world is page one, "Sign in once". Then the words go and the mountains fade away while the sky stays where it
 * is (the same photograph with the mountains removed); the line comes back along the vanished ridge, gathers into III
 * again, and then draws a sailboat. A peaceful night on the water fades in, blurred, around that outline, comes into
 * focus as the line fades, and "Your keys" comes up. Page three ("Or ours") rises in as a smooth upward blend.
 * The integrations index (`.after-pinned`) then rises over the last page as it fades.
 *
 * Scroll-scrubbed (it runs backwards going up), transform and opacity only, plus the line's SVG path, in one rAF
 * while on screen. Reduced motion: the pages stack.
 */

type Way = { n: string; kicker: string; title: [string, string]; line: string; src: string; pos?: string; points: [string, string][]; footLabel: string; foot: string };

const WAYS: Way[] = [
  {
    n: "01",
    kicker: "OAuth",
    title: ["Sign in", "once"],
    line: "Connect the accounts you already use. No keys to copy, nothing to configure.",
    src: "/arctic/snowpeak.jpg",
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
    // A lone sailboat under the moon (mirrored, and anchored right so the boat stays clear of the words). It arrives
    // over page one's sky alone (snowpeak-sky.jpg), around the outline the line has drawn.
    src: "/arctic/boat.jpg",
    pos: "100% 50%",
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

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const span = (q: number, a: number, b: number) => clamp01((q - a) / (b - a));
const glide = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t));

// The timeline, in section progress (900svh).
const MOLD = [0.024, 0.104] as const; // III's strokes bend into the skyline, each a little after the one before
const STAGGER = 0.01;
// Only once the line lies along the whole ridge does the mountain begin to sharpen; the line fades as it does.
const FOCUS = [0.132, 0.2] as const;
const LINES_OUT = [0.144, 0.208] as const;
// Page one to two: the words go, the mountains fade to bare sky, the line returns along the ridge, gathers into III,
// then draws the boat; the boat's night fades in blurred around it and comes into focus as the line fades.
const WORDS1_OUT = [0.29, 0.32] as const;
const SKY = [0.3, 0.37] as const;
const LINES_BACK = [0.31, 0.34] as const;
const RETURN = [0.33, 0.4] as const;
const CAPS_BACK = [0.385, 0.41] as const;
const BOAT_IN = [0.41, 0.48] as const;
const SHAPE = [0.43, 0.51] as const;
const BOAT_FOCUS = [0.5, 0.56] as const;
const LINES_OUT2 = [0.51, 0.57] as const;
const WORDS2_IN = [0.55, 0.6] as const;
const BLEND3 = [0.7, 0.8] as const; // page three rises in
const HOLD = [
  [0.21, 0.29],
  [0.58, 0.7],
  [0.8, 0.875],
] as const;
// Starts where the index's top reaches the bottom of the screen: (900 - 200) / (900 - 100) svh.
const FADE = [0.875, 0.98] as const;
/** Points along each stroke of the numeral (and each third of the skyline). */
const K = 56;

const SHADE = "rgb(3 5 10 / 0.42)";
const PANEL_SHADE = "radial-gradient(50% 50% at 50% 50%, rgb(3 5 10 / 0.42) 0%, rgb(3 5 10 / 0.18) 60%, transparent 100%)";
/** An arriving page reaches a little above the screen and is soft at that edge, so it blends in rather than wipes. */
const LEAD = 0.18;

function Page({ way, title = true }: { way: Way; title?: boolean }) {
  return (
    <>
      <span aria-hidden className="absolute inset-0" style={{ background: PANEL_SHADE }} />
      <div className="relative mx-auto grid h-full max-w-6xl grid-rows-[auto_1fr] gap-6 px-5 pb-20 pt-24 md:grid-cols-[1fr_minmax(0,26rem)] md:grid-rows-1 md:items-center md:gap-12 md:px-6 md:pb-16 md:pt-20">
        <div data-title style={title ? undefined : { opacity: 0 }}>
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
  const blurRef = React.useRef<HTMLImageElement>(null);
  const leadRef = React.useRef<HTMLDivElement>(null);
  const numeralRef = React.useRef<HTMLDivElement>(null);
  const svgRef = React.useRef<SVGSVGElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const section = sectionRef.current!;
    const stage = stageRef.current!;
    const blur = blurRef.current!;
    const lead = leadRef.current!;
    const numeral = numeralRef.current!;
    const svg = svgRef.current!;
    const strokes = [...svg.querySelectorAll<SVGPathElement>("[data-stroke]")];
    const caps = [...svg.querySelectorAll<SVGPathElement>("[data-cap]")];
    const pages = [...stage.querySelectorAll<HTMLElement>("[data-page]")];
    const page1Title = pages[0].querySelector<HTMLElement>("[data-title]")!;
    const boat = stage.querySelector<HTMLElement>("[data-boat]")!;
    const boatBlur = stage.querySelector<HTMLElement>("[data-boatblur]")!;
    const reveals = pages.map((p) => [...p.querySelectorAll<HTMLElement>("[data-reveal]")]);
    let raf = 0;
    let visible = false;

    type Pt = [number, number];
    let geo = { bars: [] as Pt[][], ridge: [] as Pt[][], boat: [] as Pt[][], barW: 20, caps: [] as [Pt, Pt][], capW: 10 };

    const layout = () => {
      const vw = stage.clientWidth;
      const vh = stage.clientHeight;
      svg.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
      const sr = stage.getBoundingClientRect();
      const rel = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height };
      };
      // The numeral's strokes, measured from the (invisible) layout copy beside the title.
      const barEls = [...numeral.querySelectorAll("[data-bar]")].map(rel);
      const capEls = [...numeral.querySelectorAll("[data-capbox]")].map(rel);
      const bars = barEls.map((b) => Array.from({ length: K }, (_, i) => [b.x + b.w / 2, b.y + (b.h * i) / (K - 1)] as Pt));
      // The skyline on screen: the photo is object-cover, so map its fractions through the same crop.
      const cs = Math.max(vw / SNOWPEAK_SIZE.w, vh / SNOWPEAK_SIZE.h);
      const W = SNOWPEAK_SIZE.w * cs;
      const H = SNOWPEAK_SIZE.h * cs;
      const L = (vw - W) / 2;
      const T = (vh - H) / 2;
      const line: Pt[] = SNOWPEAK_RIDGE.map(([x, y]) => [L + x * W, T + y * H]);
      // Keep only the part of the skyline that is on screen, then cut it into three joined thirds.
      const onScreen = line.filter(([x]) => x >= -2 && x <= vw + 2);
      const n = onScreen.length;
      const at = (t: number): Pt => {
        const f = t * (n - 1);
        const i = Math.min(n - 2, Math.floor(f));
        const u = f - i;
        return [onScreen[i][0] + (onScreen[i + 1][0] - onScreen[i][0]) * u, onScreen[i][1] + (onScreen[i + 1][1] - onScreen[i][1]) * u];
      };
      const ridge = [0, 1, 2].map((k) => Array.from({ length: K }, (_, i) => at((k + i / (K - 1)) / 3)));
      // The boat's three lines, through the boat photo's crop (cover, anchored right), each resampled to K points.
      const bs = Math.max(vw / BOAT_SIZE.w, vh / BOAT_SIZE.h);
      const BW = BOAT_SIZE.w * bs;
      const BH = BOAT_SIZE.h * bs;
      const BL = vw - BW;
      const BT = (vh - BH) / 2;
      const boat = BOAT_LINES.map((ln) => {
        const pts: Pt[] = ln.map(([x, y]) => [BL + x * BW, BT + y * BH]);
        const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
        const total = seg.reduce((s, v) => s + v, 0) || 1;
        return Array.from({ length: K }, (_, i) => {
          let d = (total * i) / (K - 1);
          let j = 0;
          while (j < seg.length - 1 && d > seg[j]) d -= seg[j++];
          const u = seg[j] ? Math.min(1, d / seg[j]) : 0;
          return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * u, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * u] as Pt;
        });
      });
      geo = {
        bars,
        ridge,
        boat,
        barW: barEls[0]?.w ?? 20,
        caps: capEls.map((c) => [[c.x, c.y + c.h / 2], [c.x + c.w, c.y + c.h / 2]] as [Pt, Pt]),
        capW: capEls[0]?.h ?? 10,
      };
      kick();
    };

    const path = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

    const frame = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const q = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));

      // III molds into the edge of the mountains: each stroke bends into its third of the skyline, thinning as it goes.
      // Later it comes back off the ridge into III, then bends again into the boat.
      const mix = (a: Pt[], b: Pt[], t: number): Pt[] => a.map(([x, y], i) => [x + (b[i][0] - x) * t, y + (b[i][1] - y) * t]);
      strokes.forEach((el, k) => {
        const bar = geo.bars[k];
        const ridge = geo.ridge[k];
        const boatLine = geo.boat[k];
        if (!bar || !ridge || !boatLine) return;
        const d = k * STAGGER;
        const t = glide(span(q, MOLD[0] + d, MOLD[1] + d));
        const back = glide(span(q, RETURN[0] + d, RETURN[1] + d));
        const shape = glide(span(q, SHAPE[0] + d, SHAPE[1] + d));
        el.setAttribute("d", path(mix(mix(mix(bar, ridge, t), bar, back), boatLine, shape)));
        const thin = t * (1 - back) + shape;
        el.setAttribute("stroke-width", (geo.barW + (2.2 - geo.barW) * thin).toFixed(2));
      });
      const capOff = Math.max(glide(span(q, MOLD[0], MOLD[0] + 0.03)) * (1 - glide(span(q, CAPS_BACK[0], CAPS_BACK[1]))), glide(span(q, SHAPE[0], SHAPE[0] + 0.025)));
      caps.forEach((el, i) => {
        const c = geo.caps[i];
        if (!c) return;
        el.setAttribute("d", path(c));
        el.setAttribute("stroke-width", geo.capW.toFixed(2));
        el.setAttribute("opacity", (1 - capOff).toFixed(3));
      });
      // The mountain comes into focus; the white line gradually disappears as it does, and returns for the boat.
      blur.style.opacity = (1 - glide(span(q, FOCUS[0], FOCUS[1]))).toFixed(3);
      const lineOn = Math.max(1 - glide(span(q, LINES_OUT[0], LINES_OUT[1])), glide(span(q, LINES_BACK[0], LINES_BACK[1])));
      svg.style.opacity = (lineOn * (1 - glide(span(q, LINES_OUT2[0], LINES_OUT2[1])))).toFixed(3);
      // The title steps aside as the numeral leaves it.
      const tl = glide(span(q, MOLD[0] + 0.01, MOLD[0] + 0.07));
      lead.style.opacity = (1 - tl).toFixed(3);
      lead.style.transform = `translate3d(0, ${(-tl * 30).toFixed(1)}px, 0)`;

      // Page one is the focused world itself: only its words come in.
      const t1 = glide(span(q, LINES_OUT[0] + 0.04, HOLD[0][0] + 0.02));
      page1Title.style.opacity = t1.toFixed(3);
      page1Title.style.transform = `translate3d(0, ${((1 - t1) * 24).toFixed(1)}px, 0)`;

      // Page two: the sky alone fades in over page one exactly in place (so only the mountains go), then the boat's
      // night fades in around the outline, blurred, and sharpens as the line fades. Page three rises in from below.
      const sky = glide(span(q, SKY[0], SKY[1]));
      pages[1].style.opacity = sky.toFixed(3);
      pages[1].style.visibility = sky > 0 ? "visible" : "hidden";
      boat.style.opacity = glide(span(q, BOAT_IN[0], BOAT_IN[1])).toFixed(3);
      boatBlur.style.opacity = (1 - glide(span(q, BOAT_FOCUS[0], BOAT_FOCUS[1]))).toFixed(3);
      const a3 = glide(span(q, BLEND3[0], BLEND3[1]));
      pages[2].style.opacity = a3.toFixed(3);
      pages[2].style.visibility = a3 > 0 ? "visible" : "hidden";
      pages[2].style.transform = `translate3d(0, ${((1 - a3) * 16).toFixed(2)}svh, 0)`;
      // The words hand over in turn, so two titles never sit on top of each other.
      pages.forEach((p, k) => {
        const inn = k === 0 ? 1 : k === 1 ? span(q, WORDS2_IN[0], WORDS2_IN[1]) : span(a3, 0.45, 1);
        const out = k === 0 ? span(q, WORDS1_OUT[0], WORDS1_OUT[1]) : k === 1 ? span(a3, 0, 0.5) : 0;
        const content = p.querySelector<HTMLElement>("[data-content]")!;
        content.style.opacity = (inn * (1 - out)).toFixed(3);
        const pop = k === 1 ? 1 - Math.pow(1 - inn, 3) : 1;
        content.style.transform =
          k === 1 && inn < 1
            ? `translate3d(0, ${((1 - pop) * 4 - out * 8).toFixed(2)}svh, 0) scale(${(0.94 + 0.06 * pop).toFixed(4)})`
            : `translate3d(0, ${(-out * 8).toFixed(2)}svh, 0)`;
      });

      // Each page's details surface while it holds.
      reveals.forEach((items, k) => {
        const rr = span(q, HOLD[k][0] - 0.02, HOLD[k][1] - 0.03);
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
    const io = new IntersectionObserver(
      ([en]) => {
        visible = en.isIntersecting;
        kick();
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(section);
    layout();
    // The numeral sits beside the heading, so measure again once the fonts are in.
    void document.fonts?.ready.then(layout);
    window.addEventListener("resize", layout);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", layout);
    };
  }, [reduce]);

  if (reduce) {
    return (
      <section aria-label="Three ways to connect">
        {WAYS.map((w) => (
          <div key={w.n} className="relative min-h-[100svh] overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element -- static fallback */}
            <img src={w.src} alt="" className="absolute inset-0 h-full w-full object-cover" style={w.pos ? { objectPosition: w.pos } : undefined} />
            <span aria-hidden className="absolute inset-0" style={{ background: SHADE }} />
            <Page way={w} />
          </div>
        ))}
      </section>
    );
  }

  const leadMask = `linear-gradient(to bottom, transparent 0%, #000 ${((LEAD / (1 + LEAD)) * 100).toFixed(1)}%)`;

  return (
    <section ref={sectionRef} aria-label="Three ways to connect" style={{ height: "900svh" }}>
      <div ref={stageRef} className="sticky top-0 h-[100svh] overflow-hidden">
        {/* Page one's world: the snowy mountain, sharp underneath and blurred on top until it comes into focus. */}
        <div data-page className="absolute inset-0" aria-label={`${WAYS[0].n} ${WAYS[0].kicker}: ${WAYS[0].title.join(" ")}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- static, the world itself */}
          <img src={WAYS[0].src} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
          {/* eslint-disable-next-line @next/next/no-img-element -- faded out as the mountain comes into focus */}
          <img ref={blurRef} src="/arctic/snowpeak-blur.jpg" alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full scale-[1.04] object-cover" />
          <span aria-hidden className="absolute inset-0" style={{ background: SHADE }} />
          <div data-content className="absolute inset-0">
            <Page way={WAYS[0]} title={false} />
          </div>
        </div>

        {/* Page two (the same sky, no mountains, then the boat's night) fades in in place; page three reaches a little above the screen, soft
            at that edge, and rises into place. */}
        {WAYS.slice(1).map((w, i) => (
          <div key={w.n} data-page className="absolute inset-0 will-change-transform" style={{ opacity: 0, visibility: "hidden" }} aria-label={`${w.n} ${w.kicker}: ${w.title.join(" ")}`}>
            <div
              className="absolute inset-x-0 bottom-0"
              style={i === 0 ? { top: 0 } : { top: `${-LEAD * 100}%`, maskImage: leadMask, WebkitMaskImage: leadMask }}
            >
              {i === 0 ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- page one's sky alone, held while the boat arrives */}
                  <img src="/arctic/snowpeak-sky.jpg" alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                  <div data-boat className="absolute inset-0" style={{ opacity: 0 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- the boat's night, sharp underneath */}
                    <img src={w.src} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: w.pos }} />
                    {/* eslint-disable-next-line @next/next/no-img-element -- blurred on top until it comes into focus */}
                    <img data-boatblur src="/arctic/boat-blur.jpg" alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full scale-[1.04] object-cover" style={{ objectPosition: w.pos }} />
                  </div>
                </>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- moved with its page
                <img src={w.src} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
              )}
              <span aria-hidden className="absolute inset-0" style={{ background: SHADE }} />
            </div>
            <div data-content className="absolute inset-0">
              <Page way={w} />
            </div>
          </div>
        ))}

        {/* The white line: III's caps and strokes, which mold into the skyline and later into the boat. */}
        <svg ref={svgRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" preserveAspectRatio="none">
          {[0, 1].map((k) => (
            <path key={`c${k}`} data-cap fill="none" stroke="#f3efe6" strokeLinecap="butt" />
          ))}
          {[0, 1, 2].map((k) => (
            <path key={`s${k}`} data-stroke fill="none" stroke="#f3efe6" strokeLinecap="butt" strokeLinejoin="round" />
          ))}
        </svg>

        {/* The title, and III beside the words (an invisible layout copy: the white strokes above are drawn on it). */}
        <div className="pointer-events-none absolute inset-0 flex items-center">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-[clamp(1.5rem,4vw,4rem)] gap-y-8 px-5 md:px-6">
            <div ref={leadRef}>
              <p className="eyebrow">Of connecting Corvane</p>
              <h2 className="mt-4 max-w-[11ch] font-[family-name:var(--font-display)] text-[clamp(3rem,6.5vw,6.4rem)] leading-[0.92] text-[#f3efe6]">
                Three means <em>of connection</em>
              </h2>
              <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-[#f3efe6]/60">Scroll ↓</p>
            </div>
            <div ref={numeralRef} aria-label="III" role="img" className="invisible flex h-[clamp(9rem,22vw,17rem)] flex-col items-center">
              <span data-capbox className="h-[clamp(8px,0.9vw,14px)] w-full" />
              <span className="flex flex-1 gap-[clamp(12px,1.8vw,28px)] px-[clamp(8px,1vw,16px)]">
                {[0, 1, 2].map((k) => (
                  <span key={k} data-bar className="block h-full w-[clamp(14px,1.6vw,26px)]" />
                ))}
              </span>
              <span data-capbox className="h-[clamp(8px,0.9vw,14px)] w-full" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
