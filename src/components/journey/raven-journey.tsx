"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";

/**
 * The home page scroll journey. The still logo mark in the hero twists edge-on and comes round as a real raven
 * (photographs, see public/raven/CREDITS.md), which then swoops down the page from perch to perch
 * (`data-raven-stop`, in document order) as you scroll, and at the bottom flies to the footer logo
 * (`data-raven-home`), shrinks, and twists back into the mark.
 *
 * Fully scroll-linked: the bird's place is a pure function of scrollY, so scrolling back up plays it in reverse.
 * Layout is measured only on load/resize; each frame writes transform and opacity, nothing else.
 */

const POSES = {
  perch: { src: "/raven/perch.webp", aspect: 0.9779, span: 1 },
  flap: { src: "/raven/flap.webp", aspect: 0.6507, span: 1.02 },
  glide: { src: "/raven/glide.webp", aspect: 3.6145, span: 2.2 },
} as const;
/** How far down the perched photo its feet are (the tail hangs below them). Feet go on the perch's bottom edge. */
const FEET = 0.74;
/** Width the perched photo is laid out at. Everything else is a scale of this. */
const BASE = 240;

/** Where the perched raven stands, in document coordinates: centre and width. */
type Box = { x: number; y: number; w: number; face: 1 | -1 };
type Plan = { boxes: Box[]; keys: number[] };

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const bez = (a: number, b: number, c: number, d: number, t: number) => {
  const m = 1 - t;
  return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d;
};
const bezD = (a: number, b: number, c: number, d: number, t: number) => {
  const m = 1 - t;
  return 3 * m * m * (b - a) + 6 * m * t * (c - b) + 3 * t * t * (d - c);
};

export function RavenJourney() {
  const reduce = useReducedMotion();
  const birdRef = React.useRef<HTMLDivElement>(null);
  const perchRef = React.useRef<HTMLDivElement>(null);
  const flightRef = React.useRef<HTMLDivElement>(null);
  const flapRef = React.useRef<HTMLImageElement>(null);
  const glideRef = React.useRef<HTMLImageElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const bird = birdRef.current;
    const perch = perchRef.current;
    const flight = flightRef.current;
    const flap = flapRef.current;
    const glide = glideRef.current;
    const origin = document.querySelector<HTMLElement>("[data-raven-origin]");
    const home = document.querySelector<HTMLElement>("[data-raven-home]");
    if (!bird || !perch || !flight || !flap || !glide || !origin || !home) return;

    let plan: Plan | null = null;
    let raf = 0;

    function measure() {
      origin!.style.transform = "";
      home!.style.transform = "";
      const sx = window.scrollX;
      const sy = window.scrollY;
      const vh = window.innerHeight;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
      // Stand the perched photo inside a box: as wide as fits, feet on the bottom edge (marks: bird centred).
      const fit = (r: DOMRect, face: 1 | -1, onFeet = true): Box => {
        const w = Math.min(r.width, (r.height * POSES.perch.aspect) / (onFeet ? FEET : 1));
        const h = w / POSES.perch.aspect;
        const y = onFeet ? r.bottom - h * (FEET - 0.5) : r.top + r.height / 2;
        return { x: r.left + sx + r.width / 2, y: y + sy, w, face };
      };
      const mark = (el: HTMLElement) => (el.querySelector("svg") ?? el).getBoundingClientRect();
      const stops = [...document.querySelectorAll<HTMLElement>("[data-raven-stop]")]
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && r.height > 0);
      if (stops.length === 0) {
        plan = null;
        return;
      }
      const boxes: Box[] = [
        fit(mark(origin!), 1, false),
        ...stops.map(({ el, r }) => fit(r, el.dataset.ravenFace === "left" ? -1 : 1)),
        fit(mark(home!), 1, false),
      ];
      // Each perch is reached when it sits mid-screen; home is reached at the very bottom of the page.
      const keys = boxes.map((b, i) => (i === 0 ? 0 : i === boxes.length - 1 ? maxScroll : Math.min(maxScroll, Math.max(0, b.y - vh / 2))));
      for (let i = 1; i < keys.length; i++) keys[i] = Math.max(keys[i], keys[i - 1] + 1);
      plan = { boxes, keys };
    }

    function frame() {
      raf = 0;
      if (!plan) {
        bird!.style.opacity = "0";
        origin!.style.opacity = "";
        home!.style.opacity = "";
        return;
      }
      const { boxes, keys } = plan;
      const y = window.scrollY;
      const segs = boxes.length - 1;
      let i = 0;
      while (i < segs - 1 && y >= keys[i + 1]) i++;
      const u = clamp01((y - keys[i]) / Math.max(1, keys[i + 1] - keys[i]));
      const first = i === 0;
      const last = i === segs - 1;

      // Phases of this segment, in u: [twist out of the mark] perched, flight, perched [twist into the mark].
      // The hero twist is timed in pixels: it has to finish within the first scroll, while the mark is on screen.
      const len = Math.max(1, keys[i + 1] - keys[i]);
      const twistMid = Math.min(0.1, 50 / len);
      const twistEnd = Math.min(0.2, 100 / len);
      const f0 = first ? Math.min(0.3, 115 / len) : 0.12;
      const f1 = last ? 0.8 : 0.88;
      const p = clamp01((u - f0) / (f1 - f0));
      const t = easeInOut(p);

      const A = boxes[i];
      const B = boxes[i + 1];
      const dx = B.x - A.x;
      const dy = B.y - A.y;
      const dist = Math.hypot(dx, dy) || 1;
      // A swoop: drop off the perch, glide low, pull up into the landing.
      const dip = last ? 0.1 : 0.2;
      const c1x = A.x + dx * 0.3;
      const c1y = A.y + dy * 0.15 + dist * dip;
      const c2x = B.x - dx * 0.25;
      const c2y = B.y + dist * dip * 0.8;
      const x = bez(A.x, c1x, c2x, B.x, t);
      const yy = bez(A.y, c1y, c2y, B.y, t);
      const vx = bezD(A.x, c1x, c2x, B.x, t);
      const vy = bezD(A.y, c1y, c2y, B.y, t);

      // Size: a little closer to the camera mid-swoop; into the logo it shrinks evenly (log scale).
      const w = last ? A.w * Math.pow(B.w / A.w, t) : (A.w + (B.w - A.w) * t) * (1 + 0.14 * Math.sin(Math.PI * t));

      // Poses: perched at both ends, wings beating on take-off and landing, a glide in between.
      const perchW = 1 - smooth(0, 0.07, p) + smooth(0.93, 1, p);
      const flapShare = 1 - smooth(0.16, 0.26, p) + smooth(0.74, 0.84, p);
      const dir = Math.abs(dx) < 24 ? A.face : dx > 0 ? 1 : -1;
      const face = p < 0.5 ? A.face : B.face;
      let bank = dir === 1 ? Math.atan2(vy, vx) : Math.atan2(-vy, -vx);
      bank = Math.max(-0.5, Math.min(0.5, bank)) * 0.75;

      // The twists, logo <-> raven, edge-on at 90 degrees so the swap is never seen.
      let ry = 0;
      let birdOpacity = 1;
      let originRy = 0;
      let originOpacity = 0;
      let homeRy = -90;
      let homeOpacity = 0;
      if (first) {
        originOpacity = u < twistMid ? 1 : 0;
        originRy = 90 * smooth(0, twistMid, u);
        if (u < twistMid) birdOpacity = 0;
        else ry = -90 * (1 - smooth(twistMid, twistEnd, u));
      }
      if (last && u >= 0.8) {
        if (u < 0.88) ry = 90 * smooth(0.8, 0.88, u);
        else {
          birdOpacity = 0;
          homeOpacity = 1;
          homeRy = -90 * (1 - smooth(0.88, 0.97, u));
        }
      }

      bird!.style.opacity = String(birdOpacity);
      bird!.style.transform = `translate3d(${(x - window.scrollX).toFixed(1)}px, ${(yy - y).toFixed(1)}px, 0) perspective(700px) rotateY(${ry.toFixed(1)}deg) scale(${(w / BASE).toFixed(4)})`;
      perch!.style.opacity = perchW.toFixed(3);
      perch!.style.transform = `scaleX(${face})`;
      flight!.style.opacity = (1 - perchW).toFixed(3);
      flight!.style.transform = `rotate(${bank.toFixed(3)}rad) scaleX(${dir})`;
      flap!.style.opacity = flapShare.toFixed(3);
      glide!.style.opacity = (1 - flapShare).toFixed(3);
      origin!.style.opacity = String(originOpacity);
      origin!.style.transform = originRy ? `perspective(700px) rotateY(${originRy.toFixed(1)}deg)` : "";
      home!.style.opacity = String(homeOpacity);
      home!.style.transform = homeRy ? `perspective(300px) rotateY(${homeRy.toFixed(1)}deg)` : "";
    }

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const remeasure = () => {
      measure();
      schedule();
    };

    remeasure();
    void document.fonts?.ready.then(remeasure);
    const ro = new ResizeObserver(remeasure);
    ro.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", remeasure);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", remeasure);
      for (const el of [origin, home]) {
        el.style.opacity = "";
        el.style.transform = "";
      }
    };
  }, [reduce]);

  if (reduce) return null;

  const img = (pose: keyof typeof POSES, ref?: React.Ref<HTMLImageElement>) => {
    const w = BASE * POSES[pose].span;
    const h = w / POSES[pose].aspect;
    return (
      // eslint-disable-next-line @next/next/no-img-element -- transformed every frame; next/image adds nothing here
      <img
        ref={ref}
        src={POSES[pose].src}
        alt=""
        draggable={false}
        decoding="async"
        width={Math.round(w)}
        height={Math.round(h)}
        className="absolute max-w-none select-none"
        style={{ left: -w / 2, top: -h / 2, width: w, height: h }}
      />
    );
  };

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      <div ref={birdRef} className="absolute left-0 top-0 opacity-0" style={{ willChange: "transform, opacity" }}>
        <div ref={perchRef} className="absolute left-0 top-0">
          {img("perch")}
        </div>
        <div ref={flightRef} className="absolute left-0 top-0 opacity-0">
          {img("flap", flapRef)}
          {img("glide", glideRef)}
        </div>
      </div>
    </div>
  );
}
