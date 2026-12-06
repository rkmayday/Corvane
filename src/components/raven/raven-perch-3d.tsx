"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { pointer } from "@/design/pointer";
import type { BirdMood } from "@/components/bird/bird";
import { GLIDE, PERCHED, flapPose, lerpPose, type Pose } from "./pose";

/**
 * The 3D raven, perched in a small window in front of a low moon: the workspace's status bird. Its mood comes from
 * the run (theater/bird-status.tsx) and maps to real behaviour:
 * - listening: alert posture, head up, watching the cursor
 * - planning: head tilts and turns, considering
 * - negotiating: wings half-open in a quick flutter, as when a raven calls to others
 * - alert: a crouch and a sharp wing flick
 * - perched (passed): settled, eyes half closed, slow breathing
 * - flying / spread: wings working, holding position
 * Renders only while on screen. With reduced motion it draws one still frame.
 */
export function RavenPerch3D({ mood, size = 200, title, bare = false }: { mood: BirdMood; size?: number; title?: string; bare?: boolean }) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLCanvasElement>(null);
  const moodRef = React.useRef(mood);
  moodRef.current = mood;
  const w = size;
  const h = Math.round(size * 0.82);

  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let disposed = false;
    let cleanup = () => {};
    void Promise.all([import("./stage"), import("./raven3d")]).then(([{ createStage }, { Raven3D }]) => {
      if (disposed) return;
      const stage = createStage(canvas, 2);
      stage.resize(w, h);
      const bird = new Raven3D();
      stage.scene.add(bird.root);
      bird.setPose(PERCHED);
      bird.root.scale.setScalar(1);
      const m = bird.measure();
      const s = (w * 0.86) / Math.abs(m.bill.x - m.tail.x);
      const mid = (m.bill.x + m.tail.x) / 2;
      // Perched: feet on a branch line 12% above the bottom. Bare (a flying messenger): centred in the window.
      bird.root.scale.setScalar(bare ? s * 0.62 : s);
      bird.root.position.copy(bare ? stage.toWorld(w / 2, h / 2) : stage.toWorld(w / 2 - s * mid, h * 0.88 + s * m.feet.y));

      let raf = 0;
      let visible = true;
      let t0 = performance.now();
      let look = 0;
      let lookUp = 0;
      let blinkAt = 1.5;
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible && !raf && !reduce) raf = requestAnimationFrame(frame);
      });
      io.observe(canvas);

      function poseFor(md: BirdMood, t: number, dt: number): Pose {
        if (t > blinkAt + 0.16) blinkAt = t + 2.2 + Math.random() * 3;
        const blink = t > blinkAt ? Math.sin(Math.PI * Math.min(1, (t - blinkAt) / 0.16)) : 0;
        // Watch the cursor: turn the head toward it when it is behind the bird, look up/down toward it.
        if (pointer.active) {
          const r = canvas!.getBoundingClientRect();
          const dx = pointer.x - (r.left + r.width * 0.65);
          const dy = pointer.y - (r.top + r.height * 0.35);
          look += ((dx < 0 ? Math.min(0.9, -dx / 400) : 0) - look) * Math.min(1, dt * 4);
          lookUp += (Math.max(-0.3, Math.min(0.25, -dy / 600)) - lookUp) * Math.min(1, dt * 4);
        }
        const base: Pose = { ...PERCHED, breathe: Math.sin(t * 1.7), blink, headYaw: look, head: PERCHED.head + lookUp };
        switch (md) {
          case "listening":
            return { ...base, head: base.head + 0.08, pitch: PERCHED.pitch + 0.05 };
          case "planning":
            return { ...base, headYaw: base.headYaw + 0.35 * Math.sin(t * 0.9), head: base.head + 0.1 * Math.sin(t * 0.6 + 1) };
          case "negotiating": {
            const flutter = 0.5 + 0.5 * Math.sin(t * 2.2);
            return {
              ...lerpPose(base, flapPose(t * Math.PI * 2 * 5, 0.25, { ...base, ext: 0.3, flap: -0.9, hand: -0.8 }), flutter),
              head: base.head + 0.15,
            };
          }
          case "alert":
            return { ...base, crouch: 0.4, ext: 0.45, flap: -0.6, hand: -0.3, tailFan: 0.7, head: base.head + 0.15, blink: 0 };
          case "perched":
            return { ...base, blink: Math.max(0.55, blink), breathe: Math.sin(t * 1.1), head: base.head - 0.05 };
          case "flying":
          case "spread":
            return { ...flapPose(t * Math.PI * 2 * 2.6, 0.8, { ...GLIDE, roll: 0.2 }), legs: 0.6 };
          default:
            return base;
        }
      }

      let pose = PERCHED;
      let last = t0;
      const frame = (now: number) => {
        raf = 0;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const target = poseFor(moodRef.current, (now - t0) / 1000, dt);
        pose = lerpPose(pose, target, Math.min(1, dt * 8));
        bird.setPose(pose);
        stage.render();
        if (visible && !reduce && !document.hidden) raf = requestAnimationFrame(frame);
      };
      frame(performance.now());
      const onVis = () => {
        if (!document.hidden && visible && !raf && !reduce) {
          last = performance.now();
          raf = requestAnimationFrame(frame);
        }
      };
      document.addEventListener("visibilitychange", onVis);
      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        document.removeEventListener("visibilitychange", onVis);
        bird.dispose();
        stage.dispose();
      };
      t0 = performance.now();
    });
    return () => {
      disposed = true;
      cleanup();
    };
  }, [w, h, reduce, bare]);

  return (
    <div className="relative mx-auto" style={{ width: w, height: h }} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {!bare && (
        <>
      {/* A low moon behind the bird: it is backlit, so its outline and gloss read against the light. */}
      <span
        aria-hidden
        className="absolute rounded-full"
        style={{
          width: w * 0.62,
          height: w * 0.62,
          left: w * 0.3,
          top: h * 0.04,
          background: "radial-gradient(circle at 42% 40%, #eef0f6 0%, #d9dce6 45%, #b9bfcf 70%, #9aa2b8 100%)",
          boxShadow: "0 0 60px 10px rgb(120 140 200 / 0.18)",
          opacity: 0.85,
        }}
      />
      <span aria-hidden className="absolute inset-x-[6%] bottom-[11%] h-px" style={{ background: "linear-gradient(90deg, transparent, rgb(255 255 255 / 0.25), transparent)" }} />
        </>
      )}
      <canvas ref={ref} className="absolute inset-0" style={{ width: w, height: h }} />
    </div>
  );
}
