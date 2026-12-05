"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { PERCHED_SIZE, paintRaven } from "@/components/raven/rig";
import { RavenFlight, type Stop } from "@/components/raven/flight";

/**
 * The home page raven. On the first scroll the still logo mark in the hero twists edge-on and comes round as a
 * real-looking raven (drawn in code: src/components/raven), which then flies from perch to perch
 * (`data-raven-stop`, in document order) as you read down the page, and at the bottom flies to the footer logo
 * (`data-raven-home`), lands and twists back into the mark. Scroll back up and it flies back.
 *
 * Scroll picks where the bird should be; the bird gets there by itself, in real time, with real flight
 * (src/components/raven/flight.ts), so it never hangs frozen mid-air when you stop scrolling.
 * Each frame writes one transform/opacity on the container and redraws one canvas.
 */

/** Canvas size in CSS px: big enough for a full wingspan at the largest scale. */
const BOX = 720;

export function RavenJourney() {
  const reduce = useReducedMotion();
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const origin = document.querySelector<HTMLElement>("[data-raven-origin]");
    const home = document.querySelector<HTMLElement>("[data-raven-home]");
    if (!wrap || !canvas || !origin || !home) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = BOX * dpr;
    canvas.height = BOX * dpr;

    const flight = new RavenFlight();
    let triggers: number[] = [];
    let started = false;
    let raf = 0;
    let last = performance.now();

    function target() {
      const y = window.scrollY;
      let i = 0;
      for (let k = 1; k < triggers.length; k++) if (y >= triggers[k]) i = k;
      return i;
    }

    function measure() {
      origin!.style.transform = "";
      home!.style.transform = "";
      const sx = window.scrollX;
      const sy = window.scrollY;
      const vh = window.innerHeight;
      const maxScroll = Math.max(0, document.documentElement.scrollHeight - vh);
      const mark = (el: HTMLElement): Stop => {
        const r = (el.querySelector("svg") ?? el).getBoundingClientRect();
        // Same footprint as the logo: as wide as the mark, feet on its bottom edge.
        return { x: r.left + sx + r.width / 2, y: r.bottom + sy, scale: r.width / PERCHED_SIZE.width, face: 1, mark: true };
      };
      const perches = [...document.querySelectorAll<HTMLElement>("[data-raven-stop]")]
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && r.height > 0)
        .map(
          ({ el, r }): Stop => ({
            x: r.left + sx + r.width / 2,
            y: r.bottom + sy,
            scale: Math.min((r.width * 0.95) / PERCHED_SIZE.width, (r.height * 0.95) / PERCHED_SIZE.height),
            face: el.dataset.ravenFace === "left" ? -1 : 1,
            mark: false,
          }),
        );
      const stops = [mark(origin!), ...perches, mark(home!)];
      flight.stops = stops;
      // Each perch becomes the bird's goal once it is well into view; home once the footer is on screen.
      triggers = stops.map((s, i) =>
        i === 0 ? 0 : i === 1 ? 30 : i === stops.length - 1 ? Math.min(maxScroll - 4, s.y - vh * 0.85) : s.y - vh * 0.7,
      );
      for (let i = 2; i < triggers.length; i++) triggers[i] = Math.max(triggers[i], triggers[i - 1] + 1);
      if (!started) {
        flight.start(target());
        started = true;
      } else flight.relayout();
    }

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      const dt = (now - last) / 1000;
      last = now;
      const f = flight.update(dt, target());

      const homeIdx = flight.stops.length - 1;
      origin!.style.opacity = f.markAt === 0 ? "1" : "0";
      origin!.style.transform = f.markAt === 0 && f.markRy ? `perspective(700px) rotateY(${f.markRy.toFixed(1)}deg)` : "";
      home!.style.opacity = f.markAt === homeIdx ? "1" : "0";
      home!.style.transform = f.markAt === homeIdx && f.markRy ? `perspective(200px) rotateY(${f.markRy.toFixed(1)}deg)` : "";

      if (!f.birdVisible) {
        wrap!.style.opacity = "0";
        return;
      }
      wrap!.style.opacity = "1";
      wrap!.style.transform = `translate3d(${(f.x - window.scrollX - BOX / 2).toFixed(1)}px, ${(f.y - window.scrollY - BOX / 2).toFixed(1)}px, 0) perspective(900px) rotateY(${f.ry.toFixed(1)}deg)`;
      ctx!.setTransform(1, 0, 0, 1, 0, 0);
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      paintRaven(ctx!, f.pose, { x: BOX / 2, y: BOX / 2, scale: f.scale, face: f.face, dpr });
    }

    measure();
    void document.fonts?.ready.then(measure);
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    window.addEventListener("resize", measure);
    raf = requestAnimationFrame((now) => {
      last = now;
      frame(now);
    });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", measure);
      for (const el of [origin, home]) {
        el.style.opacity = "";
        el.style.transform = "";
      }
    };
  }, [reduce]);

  if (reduce) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      <div
        ref={wrapRef}
        className="absolute left-0 top-0 opacity-0"
        style={{ width: BOX, height: BOX, willChange: "transform, opacity" }}
      >
        <canvas ref={canvasRef} style={{ width: BOX, height: BOX }} />
      </div>
    </div>
  );
}
