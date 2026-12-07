"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";

/**
 * Three ways to connect, built from blocks.
 *
 * It opens on the title "Three means of connection" with a Roman numeral III beside the words, over Kirkjufell.
 * Scrolling down, the III breaks up into small square blocks that fly out across the screen; each carries its own
 * piece of a photograph, and as they land they assemble a whole world (Jökulsárlón at night): page one, "Sign in
 * once". From there each page arrives the same way, in blocks, as a transition that sweeps upwards as you scroll
 * down: page two ("Your keys"), then page three ("Or ours"). The integrations index (`.after-pinned`) then rises
 * over the last page as it fades.
 *
 * Scroll-scrubbed (it runs backwards going up), transform and opacity only, in one rAF while on screen. The blocks
 * show exactly the slice of the photo the page will show, so when the last one lands the page takes over with no
 * jump. Reduced motion: the pages stack.
 */

type Way = { n: string; kicker: string; title: [string, string]; line: string; src: string; points: [string, string][]; footLabel: string; foot: string };

const WAYS: Way[] = [
  {
    n: "01",
    kicker: "OAuth",
    title: ["Sign in", "once"],
    line: "Connect the accounts you already use. No keys to copy, nothing to configure.",
    src: "/arctic/lagoon.jpg",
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

const INTRO_BG = "/arctic/kirkjufell.jpg";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const span = (q: number, a: number, b: number) => clamp01((q - a) / (b - a));
const glide = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t));
/** A steady pseudo-random number per block, so the scatter is the same every visit. */
const rand = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// The timeline (section progress). The arrival of page k+1 is a block transition; between them each page holds.
const FORM = [0.04, 0.2] as const; // III breaks into blocks that build page one
const ARRIVE = [FORM, [0.36, 0.48], [0.62, 0.74]] as const;
const HOLD = [
  [0.2, 0.36],
  [0.48, 0.62],
  [0.74, 0.839],
] as const;
// Starts where the index's top reaches the bottom of the screen: (720 - 200) / (720 - 100) svh.
const FADE = [0.839, 0.97] as const;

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
  const leadRef = React.useRef<HTMLDivElement>(null);
  const numeralRef = React.useRef<HTMLDivElement>(null);
  const poolRefs = React.useRef<(HTMLDivElement | null)[]>([]);

  React.useEffect(() => {
    if (reduce) return;
    const section = sectionRef.current!;
    const stage = stageRef.current!;
    const lead = leadRef.current!;
    const numeral = numeralRef.current!;
    const bars = [...numeral.querySelectorAll<HTMLElement>("[data-bar]")];
    const pools = poolRefs.current.filter(Boolean) as HTMLDivElement[];
    const pages = [...stage.querySelectorAll<HTMLElement>("[data-page]")];
    const reveals = pages.map((p) => [...p.querySelectorAll<HTMLElement>("[data-reveal]")]);
    let raf = 0;
    let visible = false;

    // The photographs' own sizes, for lining each block's slice up with the page underneath.
    const sizes: ({ w: number; h: number } | null)[] = WAYS.map(() => null);
    WAYS.forEach((w, k) => {
      const im = new Image();
      im.onload = () => {
        sizes[k] = { w: im.naturalWidth, h: im.naturalHeight };
        layout();
      };
      im.src = w.src;
    });

    type Tile = { el: HTMLDivElement; c: number; r: number; x: number; y: number; sx: number; sy: number; ox: number; oy: number; delay: number };
    let grid = { cols: 10, rows: 6, tw: 1, th: 1 };
    let tiles: Tile[][] = [[], [], []];

    const layout = () => {
      const vw = stage.clientWidth;
      const vh = stage.clientHeight;
      const cols = vw >= vh ? 10 : 6;
      const rows = vw >= vh ? 6 : 10;
      const tw = Math.ceil(vw / cols);
      const th = Math.ceil(vh / rows);
      grid = { cols, rows, tw, th };
      const sr = stage.getBoundingClientRect();
      const barRects = bars.map((b) => {
        const r = b.getBoundingClientRect();
        return { x: r.left - sr.left, y: r.top - sr.top, w: r.width, h: r.height };
      });
      tiles = pools.map((pool, k) => {
        pool.replaceChildren();
        const sz = sizes[k];
        // object-cover geometry of this page's photo on the stage.
        let W = vw;
        let H = vh;
        if (sz) {
          const cs = Math.max(vw / sz.w, vh / sz.h);
          W = sz.w * cs;
          H = sz.h * cs;
        }
        const L = (vw - W) / 2;
        const T = (vh - H) / 2;
        const out: Tile[] = [];
        for (let i = 0; i < cols * rows; i++) {
          const c = i % cols;
          const r = Math.floor(i / cols);
          const x = c * tw;
          const y = r * th;
          const el = document.createElement("div");
          el.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${tw + 1}px;height:${th + 1}px;transform-origin:0 0;opacity:0;will-change:transform,opacity;background-repeat:no-repeat`;
          el.style.backgroundImage = `${PANEL_SHADE}, linear-gradient(${SHADE}, ${SHADE}), url(${WAYS[k].src})`;
          el.style.backgroundSize = `${vw}px ${vh}px, 100% 100%, ${W.toFixed(1)}px ${H.toFixed(1)}px`;
          el.style.backgroundPosition = `${-x}px ${-y}px, 0 0, ${(L - x).toFixed(1)}px ${(T - y).toFixed(1)}px`;
          pool.appendChild(el);
          // Page one's blocks start as small squares inside the bars of III.
          let sx = 1;
          let sy = 1;
          let ox = 0;
          let oy = 0;
          if (k === 0 && barRects.length) {
            const b = barRects[i % barRects.length];
            const sq = Math.max(6, b.w * 0.9);
            const px = b.x + (b.w - sq) * rand(i, 1);
            const py = b.y + (b.h - sq) * rand(i, 2);
            sx = sq / tw;
            sy = sq / th;
            ox = px - x;
            oy = py - y;
          }
          out.push({ el, c, r, x, y, sx, sy, ox, oy, delay: rand(i, 3) });
        }
        return out;
      });
      kick();
    };

    const frame = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const q = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
      const { cols, rows } = grid;

      // III and the title, before the world.
      const br = glide(span(q, FORM[0], FORM[0] + 0.035));
      numeral.style.opacity = (1 - br).toFixed(3);
      numeral.style.transform = `scale(${(1 + br * 0.06).toFixed(4)})`;
      const tl = glide(span(q, FORM[0] + 0.02, FORM[0] + 0.08));
      lead.style.opacity = (1 - tl).toFixed(3);
      lead.style.transform = `translate3d(0, ${(-tl * 30).toFixed(1)}px, 0)`;

      // Page one: III's blocks fly out from the numeral and land in place, assembling the world.
      const f = span(q, FORM[0], FORM[1]);
      const formOn = f > 0 && f < 1;
      pools[0].style.visibility = formOn ? "visible" : "hidden";
      if (formOn) {
        tiles[0].forEach((t) => {
          const p = glide((f - t.delay * 0.5) / 0.5);
          const sx = t.sx + (1 - t.sx) * p;
          const sy = t.sy + (1 - t.sy) * p;
          t.el.style.opacity = clamp01(p * 5).toFixed(3);
          t.el.style.transform = `translate3d(${(t.ox * (1 - p)).toFixed(1)}px, ${(t.oy * (1 - p)).toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
        });
      }

      // Pages two and three: blocks of the next page sweep up from the bottom of the screen, row by row, alternate
      // squares first.
      [1, 2].forEach((k) => {
        const [a, b] = ARRIVE[k];
        const e = span(q, a, b);
        const on = e > 0 && e < 1;
        pools[k].style.visibility = on ? "visible" : "hidden";
        if (!on) return;
        tiles[k].forEach((t) => {
          const start = ((rows - 1 - t.r) / rows) * 0.55 + ((t.c + t.r) % 2) * 0.2;
          const p = glide((e - start) / 0.24);
          t.el.style.opacity = p.toFixed(3);
          t.el.style.transform = `translate3d(0, ${((1 - p) * 26).toFixed(1)}px, 0)`;
        });
      });
      void cols;

      // Each page takes over once its last block lands (the blocks showed exactly the same picture).
      pages.forEach((p, k) => {
        const end = ARRIVE[k][1];
        const o = span(q, end - 0.004, end);
        p.style.opacity = o.toFixed(3);
        p.style.visibility = o > 0 ? "visible" : "hidden";
      });

      // Each page's details surface while it holds.
      reveals.forEach((items, k) => {
        const rr = span(q, HOLD[k][0], HOLD[k][1] - 0.03);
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
    // The numeral's position depends on the heading's font; measure again once the fonts are in.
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
        {/* The opening scene. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- static backdrop */}
        <img src={INTRO_BG} alt="" aria-hidden loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
        <span aria-hidden className="absolute inset-0" style={{ background: "rgb(3 5 10 / 0.45)" }} />

        {/* The pages, full screen; each takes over once its blocks have landed. */}
        {WAYS.map((w) => (
          <div key={w.n} data-page className="absolute inset-0" style={{ opacity: 0, visibility: "hidden" }} aria-label={`${w.n} ${w.kicker}: ${w.title.join(" ")}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- static under its page */}
            <img src={w.src} alt="" loading="eager" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
            <span aria-hidden className="absolute inset-0" style={{ background: SHADE }} />
            <Page way={w} />
          </div>
        ))}

        {/* The blocks: one set per page (page one's start inside the numeral). */}
        {WAYS.map((w, k) => (
          <div
            key={w.n}
            ref={(el) => {
              poolRefs.current[k] = el;
            }}
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{ visibility: "hidden" }}
          />
        ))}

        {/* The title, and III beside the words. */}
        <div className="pointer-events-none absolute inset-0 flex items-center">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-[clamp(1.5rem,4vw,4rem)] gap-y-8 px-5 md:px-6">
            <div ref={leadRef}>
              <p className="eyebrow">Of connecting Corvane</p>
              <h2 className="mt-4 max-w-[11ch] font-[family-name:var(--font-display)] text-[clamp(3rem,6.5vw,6.4rem)] leading-[0.92] text-[#f3efe6]">
                Three means <em>of connection</em>
              </h2>
              <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-[#f3efe6]/60">Scroll ↓</p>
            </div>
            <div ref={numeralRef} aria-label="III" role="img" className="flex h-[clamp(9rem,22vw,17rem)] flex-col items-center will-change-transform">
              <span className="h-[clamp(8px,0.9vw,14px)] w-full bg-[#f3efe6]" />
              <span className="flex flex-1 gap-[clamp(12px,1.8vw,28px)] px-[clamp(8px,1vw,16px)]">
                {[0, 1, 2].map((k) => (
                  <span key={k} data-bar className="block h-full w-[clamp(14px,1.6vw,26px)] bg-[#f3efe6]" />
                ))}
              </span>
              <span className="h-[clamp(8px,0.9vw,14px)] w-full bg-[#f3efe6]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
