"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { pointer } from "@/design/pointer";
import { GLIDE, PERCHED, clamp01, flapPose, lerpPose, smooth, type Pose } from "@/components/raven/pose";
import { slideWindows, syncScrollLayout } from "./how-it-moves";

/**
 * The home page raven, in real-time 3D (src/components/raven/raven3d.ts).
 *
 * On the first scroll the still logo in the hero turns edge-on and the raven turns into view in its place. From
 * then on its position is tied to the scroll position: it flies down to Plan, rides the sideways slide to Route &
 * talk and Verify (taking off as each panel leaves, landing as the next arrives), drops to the workspace card,
 * and at the bottom lands on the footer logo and turns back into it. Scroll faster and it beats harder and faster;
 * stop and it holds, wings still working; scroll back and it turns round and flies back.
 *
 * Perched, it breathes, blinks, watches the cursor, and flicks its wings if the cursor comes too close.
 * One fixed WebGL canvas over the page (pointer-events: none). Off with reduced motion.
 */

type Seg = { from: number; to: number; a: number; b: number };
type Metrics = { w: number; h: number; feetY: number; mid: number };

const cyc = (u: number) => u * u * (3 - 2 * u);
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
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const canvas = canvasRef.current;
    const origin = document.querySelector<HTMLElement>("[data-raven-origin]");
    const home = document.querySelector<HTMLElement>("[data-raven-home]");
    if (!canvas || !origin || !home) return;
    let disposed = false;
    let cleanup = () => {};

    void Promise.all([import("@/components/raven/stage"), import("@/components/raven/raven3d")]).then(([{ createStage }, { Raven3D }]) => {
      if (disposed) return;
      const stage = createStage(canvas);
      const bird = new Raven3D();
      stage.scene.add(bird.root);
      const resize = () => stage.resize(window.innerWidth, window.innerHeight);
      resize();

      // Perched footprint at scale 1, facing right and facing left.
      const metrics = (face: 1 | -1): Metrics => {
        bird.setPose(PERCHED);
        bird.root.scale.setScalar(1);
        bird.root.position.set(0, 0, 0);
        bird.yaw.rotation.y = face > 0 ? 0 : Math.PI;
        const m = bird.measure();
        return { w: Math.abs(m.bill.x - m.tail.x), h: m.crown.y - m.feet.y, feetY: m.feet.y, mid: (m.bill.x + m.tail.x) / 2 };
      };
      const M = { 1: metrics(1), [-1]: metrics(-1) } as Record<1 | -1, Metrics>;

      const stopEls = () => [
        (origin.querySelector("svg") ?? origin) as Element,
        ...document.querySelectorAll("[data-raven-stop]"),
        (home.querySelector("svg") ?? home) as Element,
      ];
      const faces = (els: Element[]) =>
        els.map((el, i) => (i === 0 || i === els.length - 1 ? 1 : (el as HTMLElement).dataset.ravenFace === "left" ? -1 : 1) as 1 | -1);

      let segs: Seg[] = [];
      let twistIn: [number, number] = [0, 70];
      let twistOut: [number, number] = [1e9, 1e9];

      function measure() {
        const sy = window.scrollY;
        const vh = window.innerHeight;
        const max = Math.max(0, document.documentElement.scrollHeight - vh);
        const els = stopEls();
        const last = els.length - 1;
        const section = document.querySelector<HTMLElement>("[data-hscroll]");
        const out: Seg[] = [];
        let cursor = 90;
        let stop = 0;
        if (section) {
          const r = section.getBoundingClientRect();
          const top = r.top + sy;
          const span = Math.max(1, r.height - vh);
          const panels = section.querySelectorAll("[data-raven-stop]").length;
          out.push({ from: 0, to: 1, a: cursor, b: Math.max(cursor + 200, top - 10) });
          slideWindows(panels).forEach(([qa, qb], k) => out.push({ from: 1 + k, to: 2 + k, a: top + qa * span, b: top + qb * span }));
          stop = panels;
          cursor = top + span + 40;
        }
        // Remaining perches (the workspace card), then home.
        for (let i = stop + 1; i < last; i++) {
          const r = els[i].getBoundingClientRect();
          const key = Math.max(cursor + 220, Math.min(max - 260, r.bottom + sy - vh * 0.62));
          out.push({ from: i - 1, to: i, a: cursor, b: key });
          cursor = key + 60;
        }
        out.push({ from: last - 1, to: last, a: Math.min(cursor, max - 200), b: max - 100 });
        segs = out;
        twistIn = [0, 70];
        twistOut = [max - 90, max - 6];
      }
      measure();
      const ro = new ResizeObserver(() => measure());
      ro.observe(document.body);
      const onResize = () => {
        resize();
        measure();
      };
      window.addEventListener("resize", onResize);

      let raf = 0;
      let last = performance.now();
      let lastY = window.scrollY;
      let vel = 0;
      let phase = 0;
      let amp = 0.6;
      let yaw = 0;
      let lookYaw = 0;
      let lookPitch = 0;
      let flick = 0;
      let blinkAt = 2;
      let clock = 0;
      let shown = false;

      const frame = (now: number) => {
        raf = requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        clock += dt;
        syncScrollLayout();
        const y = window.scrollY;
        vel += ((y - lastY) / Math.max(dt, 1 / 240) - vel) * Math.min(1, dt * 10);
        lastY = y;
        const speed = clamp01(Math.abs(vel) / 1400);

        const els = stopEls();
        const fc = faces(els);
        const live = els.map((el, i) => {
          const r = el.getBoundingClientRect();
          const m = M[fc[i]];
          const isMark = i === 0 || i === els.length - 1;
          const s = isMark ? r.width / m.w : Math.min((r.width * 0.95) / m.w, (r.height * 0.95) / m.h);
          return { x: r.left + r.width / 2, y: r.bottom, s, face: fc[i] };
        });
        const rootAt = (i: number, face: 1 | -1) => {
          const st = live[i];
          const m = M[face];
          return { x: st.x - st.s * m.mid, y: st.y + st.s * m.feetY, s: st.s };
        };

        // Logo marks: visible only before the twist-in and after the twist-out.
        const midIn = (twistIn[0] + twistIn[1]) / 2;
        const midOut = (twistOut[0] + twistOut[1]) / 2;
        origin.style.opacity = y < midIn ? "1" : "0";
        origin.style.transform = y < midIn && y > twistIn[0] ? `perspective(700px) rotateY(${(90 * smooth(twistIn[0], midIn, y)).toFixed(1)}deg)` : "";
        home.style.opacity = y > midOut ? "1" : "0";
        home.style.transform = y > midOut && y < twistOut[1] ? `perspective(200px) rotateY(${(-90 * (1 - smooth(midOut, twistOut[1], y))).toFixed(1)}deg)` : "";
        if (y < midIn || y > midOut) {
          if (shown) {
            stage.renderer.clear();
            shown = false;
          }
          return;
        }
        shown = true;

        // Where are we: in a flight, or perched at a stop?
        const seg = segs.find((s) => y >= s.a && y <= s.b);
        let pose: Pose;
        let pos: { x: number; y: number; s: number };
        let targetYaw: number;
        let twist = 0;

        const idle = (base: Pose): Pose => {
          if (clock > blinkAt + 0.16) blinkAt = clock + 2.5 + Math.random() * 3;
          const blink = clock > blinkAt ? Math.sin(Math.PI * Math.min(1, (clock - blinkAt) / 0.16)) : 0;
          return { ...base, breathe: Math.sin(clock * 1.7), blink, head: base.head + lookPitch, headYaw: lookYaw };
        };

        if (seg) {
          const A = live[seg.from];
          const B = live[seg.to];
          const u = clamp01((y - seg.a) / Math.max(1, seg.b - seg.a));
          const s = cyc(u);
          const dx = B.x - A.x;
          const dir: 1 | -1 = Math.abs(dx) < 20 ? B.face : dx > 0 ? 1 : -1;
          const pa = rootAt(seg.from, A.face);
          const pb = rootAt(seg.to, B.face);
          const dist = Math.hypot(pb.x - pa.x, pb.y - pa.y);
          const c1 = { x: pa.x + dir * Math.min(Math.abs(dx) * 0.3, 160), y: pa.y - (40 + Math.min(120, dist * 0.12)) };
          const c2 = { x: pb.x - dir * Math.min(Math.abs(dx) * 0.3 + 30, 200), y: pb.y + 30 + Math.min(140, dist * 0.14) };
          pos = {
            x: bez(pa.x, c1.x, c2.x, pb.x, s),
            y: bez(pa.y, c1.y, c2.y, pb.y, s),
            s: pa.s * Math.pow(pb.s / pa.s, s),
          };
          const motion = vel < -30 ? -1 : 1;
          const vx = bezD(pa.x, c1.x, c2.x, pb.x, s) * motion;
          const vy = bezD(pa.y, c1.y, c2.y, pb.y, s) * motion;

          // Wingbeat: driven by how fast you scroll, never fully still in the air.
          const take = 1 - smooth(0.05, 0.24, u);
          const land = smooth(0.72, 0.84, u);
          const aT = Math.max(take, land * 0.85, 0.35 + 0.65 * speed);
          amp += (aT - amp) * Math.min(1, dt * 6);
          phase += dt * Math.PI * 2 * (1.5 + 2.6 * speed + 1.2 * Math.max(take, land));

          const pathPitch = Math.max(-0.5, Math.min(0.45, -Math.atan2(vy, Math.abs(vx) + 1) * 0.7));
          const base: Pose = {
            ...GLIDE,
            pitch: pathPitch + 0.3 * take + 0.7 * smooth(0.76, 1, u),
            roll: 0.42 - 0.28 * land - 0.2 * take,
            sweep: 0.3 * smooth(0.74, 1, u),
            tailFan: Math.min(1, 0.3 + 0.7 * Math.max(take, smooth(0.7, 1, u))),
            tailPitch: 0.05 + 0.35 * smooth(0.72, 1, u),
            legs: u < 0.5 ? 1 - smooth(0.03, 0.2, u) : 2 * smooth(0.74, 0.92, u),
          };
          let p = flapPose(phase, amp, base);
          p = lerpPose(idle(PERCHED), p, smooth(0, 0.1, u));
          p = lerpPose(p, idle(PERCHED), smooth(0.9, 1, u));
          pose = p;
          pos.y -= amp * 3 * pos.s * Math.sin(phase) * smooth(0, 0.1, u) * (1 - smooth(0.9, 1, u));
          const flyFace = dir * motion;
          targetYaw = u < 0.08 ? (A.face > 0 ? 0 : Math.PI) : u > 0.93 ? (B.face > 0 ? 0 : Math.PI) : flyFace > 0 ? 0 : Math.PI;
          flick = 0;
        } else {
          // Perched at the last stop passed.
          let at = 0;
          for (const s of segs) if (y > s.b) at = s.to;
          const st = live[at];
          pos = rootAt(at, st.face);
          targetYaw = st.face > 0 ? 0 : Math.PI;
          // Watch the cursor: look up or down toward it; if it's behind, turn the head toward us.
          if (pointer.active) {
            const hx = pos.x + st.face * 70 * pos.s;
            const hy = pos.y - 95 * pos.s;
            const ddx = (pointer.x - hx) * st.face;
            const ddy = pointer.y - hy;
            const tp = Math.max(-0.35, Math.min(0.3, -ddy / 500)) * (ddx > 0 ? 1 : 0.4);
            const ty = ddx < 0 ? Math.min(0.9, -ddx / 300) : 0;
            lookPitch += (tp - lookPitch) * Math.min(1, dt * 5);
            lookYaw += (ty - lookYaw) * Math.min(1, dt * 5);
            const close = Math.hypot(pointer.x - pos.x, pointer.y - (pos.y - 60 * pos.s)) < 110 * Math.max(0.6, pos.s);
            flick += ((close ? 1 : 0) - flick) * Math.min(1, dt * (close ? 9 : 3));
          }
          const p = idle(PERCHED);
          pose = { ...p, ext: p.ext + 0.32 * flick, flap: p.flap + 0.9 * flick, hand: p.hand + 1.1 * flick, tailFan: p.tailFan + 0.4 * flick };
          if (at === 0 && y < twistIn[1]) twist = -Math.PI / 2 * (1 - smooth(midIn, twistIn[1], y));
        }
        if (y > twistOut[0]) twist = (Math.PI / 2) * smooth(twistOut[0], midOut, y);

        // Turn toward the heading with a little lag, like a bird banking round.
        let d = targetYaw - yaw;
        if (d > Math.PI) d -= Math.PI * 2;
        if (d < -Math.PI) d += Math.PI * 2;
        yaw += d * Math.min(1, dt * 7);

        bird.setPose(pose);
        bird.yaw.rotation.y = yaw + twist;
        bird.root.scale.setScalar(pos.s);
        bird.root.position.copy(stage.toWorld(pos.x, pos.y));
        stage.render();
      };
      raf = requestAnimationFrame(frame);
      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        window.removeEventListener("resize", onResize);
        bird.dispose();
        stage.dispose();
        for (const el of [origin, home]) {
          el.style.opacity = "";
          el.style.transform = "";
        }
      };
    });
    return () => {
      disposed = true;
      cleanup();
    };
  }, [reduce]);

  if (reduce) return null;
  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-30 h-screen w-screen" />;
}
