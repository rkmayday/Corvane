"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { pointer } from "@/design/pointer";
import { GLIDE, PERCHED, clamp01, flapPose, lerpPose, smooth, type Pose } from "@/components/raven/pose";
import type { RavenLike } from "@/components/raven/model";

/**
 * The home page raven, after the drone in Atlas Motion's site: it holds the centre of the screen while the page
 * and the world move past it.
 *
 * - Top of the page: the hero's logo mark. On the first scroll it turns edge-on and the raven turns into view in
 *   its place, then rises to the centre of the screen.
 * - All the way down: centred, flying. Wingbeats follow scroll speed (stop and it keeps lazy beats to hold its
 *   place), it banks and pitches with the scroll, faces the way you're scrolling, turns slowly to show its form as
 *   the page progresses, and leans toward the cursor.
 * - Bottom: it flies down to the footer logo, lands, and turns back into the mark.
 *
 * Uses a professional glTF raven if one is configured (raven/model.ts), else the procedural one (raven3d.ts).
 * One fixed WebGL canvas between the sky and the page (it flies behind text and glass), pointer-events: none.
 * Off with reduced motion.
 */

const cyc = (u: number) => u * u * (3 - 2 * u);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function RavenJourney() {
  const reduce = useReducedMotion();
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const canvas = canvasRef.current;
    const origin = document.querySelector<HTMLElement>("[data-raven-origin]");
    const home = document.querySelector<HTMLElement>("[data-raven-home]");
    if (!canvas || !origin || !home) return;
    let disposed = false;
    let cleanup = () => {};

    void Promise.all([import("@/components/raven/stage"), import("@/components/raven/raven3d"), import("@/components/raven/model")]).then(
      async ([{ createStage }, { Raven3D }, { loadModelRaven }]) => {
        if (disposed) return;
        const stage = createStage(canvas);
        const bird: RavenLike = (await loadModelRaven()) ?? new Raven3D();
        if (disposed) {
          bird.dispose();
          stage.dispose();
          return;
        }
        stage.scene.add(bird.root);
        const resize = () => stage.resize(window.innerWidth, window.innerHeight);
        resize();

        // Perched footprint at scale 1 (facing right): to sit the bird exactly on the logo marks.
        bird.setPose(PERCHED);
        bird.root.scale.setScalar(1);
        bird.yaw.rotation.y = 0;
        const m = bird.measure();
        const M = { w: Math.abs(m.bill.x - m.tail.x), feetY: m.feet.y, mid: (m.bill.x + m.tail.x) / 2 };

        const markRoot = (el: HTMLElement) => {
          const r = (el.querySelector("svg") ?? el).getBoundingClientRect();
          const s = r.width / M.w;
          return { x: r.left + r.width / 2 - s * M.mid, y: r.bottom + s * M.feetY, s };
        };

        let raf = 0;
        let last = performance.now();
        let lastY = window.scrollY;
        let vel = 0;
        let phase = 0;
        let amp = 0.6;
        let yaw = 0;
        let face = 1;
        let lean = 0;
        let clock = 0;
        let blinkAt = 2;
        let shown = false;

        function idle(base: Pose): Pose {
          if (clock > blinkAt + 0.16) blinkAt = clock + 2.5 + Math.random() * 3;
          const blink = clock > blinkAt ? Math.sin(Math.PI * Math.min(1, (clock - blinkAt) / 0.16)) : 0;
          return { ...base, breathe: Math.sin(clock * 1.7), blink };
        }

        const frame = (now: number) => {
          raf = requestAnimationFrame(frame);
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          clock += dt;
          const y = window.scrollY;
          const vh = window.innerHeight;
          const vw = window.innerWidth;
          const max = Math.max(1, document.documentElement.scrollHeight - vh);
          vel += ((y - lastY) / Math.max(dt, 1 / 240) - vel) * Math.min(1, dt * 8);
          lastY = y;
          const speed = clamp01(Math.abs(vel) / 1500);

          // Scroll windows: twist in, rise to centre, centre, descend to the footer, twist out.
          const tIn: [number, number] = [0, 70];
          const rise: [number, number] = [70, Math.min(420, max * 0.2)];
          const land: [number, number] = [Math.max(rise[1] + 100, max - 520), max - 100];
          const tOut: [number, number] = [max - 90, max - 4];
          const midIn = (tIn[0] + tIn[1]) / 2;
          const midOut = (tOut[0] + tOut[1]) / 2;

          origin.style.opacity = y < midIn ? "1" : "0";
          origin.style.transform = y > tIn[0] && y < midIn ? `perspective(700px) rotateY(${(90 * smooth(tIn[0], midIn, y)).toFixed(1)}deg)` : "";
          home.style.opacity = y > midOut ? "1" : "0";
          home.style.transform = y > midOut && y < tOut[1] ? `perspective(200px) rotateY(${(-90 * (1 - smooth(midOut, tOut[1], y))).toFixed(1)}deg)` : "";
          if (y < midIn || y > midOut) {
            if (shown) {
              stage.renderer.clear();
              shown = false;
            }
            return;
          }
          shown = true;

          // The centre position: the middle of the screen, drifting a little, leaning toward the cursor.
          const centreScale = ((vw < 700 ? 0.7 : 0.5) * Math.min(vw, vh * 1.25)) / 470;
          if (pointer.active) lean += ((pointer.x - vw / 2) / vw - lean) * Math.min(1, dt * 2.5);
          const centre = {
            x: vw / 2 + Math.sin(clock * 0.37) * 14 + lean * 60,
            y: vh * 0.56 + Math.cos(clock * 0.51) * 9 - amp * 4 * Math.sin(phase) * centreScale,
            s: centreScale,
          };

          // Flight: beats follow scroll speed; never quite still in the air.
          const flyingAmp = 0.42 + 0.58 * speed;
          const flyingFreq = 1.25 + 2.9 * speed;

          let pose: Pose;
          let pos: { x: number; y: number; s: number };
          let twist = 0;
          let flying = true;
          const progress = clamp01((y - rise[1]) / Math.max(1, land[0] - rise[1]));
          // Face the way you scroll; slowly turn through three-quarter views as the page goes by, like Atlas's drone.
          if (vel > 40) face = 1;
          else if (vel < -40) face = -1;
          const turn = 0.5 * Math.sin(progress * Math.PI * 3);
          let targetYaw = (face > 0 ? 0 : Math.PI) + turn * face;

          const flight = (u: number, takeoff: number, landing: number): Pose => {
            const base: Pose = {
              ...GLIDE,
              pitch: -0.18 * speed * Math.sign(vel || 1) + 0.3 * takeoff + 0.7 * landing,
              roll: 0.42 + 0.12 * Math.sin(clock * 0.7) - 0.3 * landing - 0.2 * takeoff,
              sweep: 0.3 * landing,
              tailFan: Math.min(1, 0.3 + 0.7 * Math.max(takeoff, landing)),
              tailPitch: 0.05 + 0.35 * landing,
              legs: Math.max(1 - smooth(0.03, 0.2, u) * (1 - landing), 2 * landing * (1 - takeoff)),
            };
            return flapPose(phase, amp, base);
          };

          if (y < rise[1]) {
            // Rise from the hero mark to the centre.
            const u = clamp01((y - midIn) / (rise[1] - midIn));
            const from = markRoot(origin);
            const s = cyc(u);
            pos = {
              x: lerp(from.x, centre.x, s),
              y: lerp(from.y, centre.y, s) - Math.sin(Math.PI * s) * 60,
              s: from.s * Math.pow(centre.s / from.s, s),
            };
            const takeoff = 1 - smooth(0.05, 0.4, u);
            amp += (Math.max(takeoff, flyingAmp) - amp) * Math.min(1, dt * 6);
            phase += dt * Math.PI * 2 * (flyingFreq + 1.2 * takeoff);
            pose = lerpPose(idle(PERCHED), flight(u, takeoff, 0), smooth(0, 0.15, u));
            targetYaw = 0;
            if (y < tIn[1]) twist = (-Math.PI / 2) * (1 - smooth(midIn, tIn[1], y));
          } else if (y < land[0]) {
            pos = centre;
            amp += (flyingAmp - amp) * Math.min(1, dt * 4);
            phase += dt * Math.PI * 2 * flyingFreq;
            pose = flight(0.5, 0, 0);
          } else {
            // Down to the footer logo: glide in, flare, land, fold.
            const to = markRoot(home);
            const u = clamp01((y - land[0]) / (land[1] - land[0]));
            const s = cyc(u);
            const c1 = { x: centre.x, y: centre.y + 80 };
            const c2 = { x: to.x + 160, y: to.y + 120 };
            const bz = (a: number, b1: number, c: number, d: number) => {
              const mm = 1 - s;
              return mm * mm * mm * a + 3 * mm * mm * s * b1 + 3 * mm * s * s * c + s * s * s * d;
            };
            pos = { x: bz(centre.x, c1.x, c2.x, to.x), y: bz(centre.y, c1.y, c2.y, to.y), s: centre.s * Math.pow(to.s / centre.s, s) };
            const landing = smooth(0.7, 0.85, u);
            amp += (Math.max(flyingAmp, landing * 0.85) - amp) * Math.min(1, dt * 6);
            phase += dt * Math.PI * 2 * (flyingFreq + 1.2 * landing);
            pose = lerpPose(flight(u, 0, landing), idle(PERCHED), smooth(0.9, 1, u));
            flying = u < 0.92;
            targetYaw = u > 0.88 ? 0 : Math.PI;
            if (y > tOut[0]) twist = (Math.PI / 2) * smooth(tOut[0], midOut, y);
          }

          let d = targetYaw - yaw;
          while (d > Math.PI) d -= Math.PI * 2;
          while (d < -Math.PI) d += Math.PI * 2;
          yaw += d * Math.min(1, dt * 4);

          bird.setPose(pose);
          bird.animate?.(dt, speed, flying);
          bird.yaw.rotation.y = yaw + twist;
          bird.root.scale.setScalar(pos.s);
          bird.root.position.copy(stage.toWorld(pos.x, pos.y));
          stage.render();
        };

        const onResize = () => resize();
        window.addEventListener("resize", onResize);
        raf = requestAnimationFrame(frame);
        cleanup = () => {
          cancelAnimationFrame(raf);
          window.removeEventListener("resize", onResize);
          bird.dispose();
          stage.dispose();
          for (const el of [origin, home]) {
            el.style.opacity = "";
            el.style.transform = "";
          }
        };
      },
    );
    return () => {
      disposed = true;
      cleanup();
    };
  }, [reduce]);

  if (reduce) return null;
  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-screen w-screen" />;
}
