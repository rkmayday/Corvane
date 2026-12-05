"use client";

import * as React from "react";
import { pointer } from "@/design/pointer";
import { cn } from "@/lib/utils";
import { SCENES, type SceneInput, type SceneName } from "./scenes";

/**
 * Canvas host for an interactive background scene. Fills its positioned parent, never takes pointer events
 * (it reads the shared pointer instead), and owns no app state.
 *
 * Performance: one rAF loop per background, paused when off-screen or the tab is hidden; devicePixelRatio capped
 * at 2; soft scenes render at a fraction of the resolution. Reduced motion: a single still frame.
 */
export function InteractiveBackground({ scene, className }: { scene: SceneName; className?: string }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const s = SCENES[scene]();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rect = canvas.getBoundingClientRect();
    let scale = 1;
    const resize = () => {
      rect = canvas.getBoundingClientRect();
      scale = Math.min(2, window.devicePixelRatio || 1) * s.resolution;
      canvas.width = Math.max(1, Math.round(rect.width * scale));
      canvas.height = Math.max(1, Math.round(rect.height * scale));
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      s.resize(rect.width, rect.height);
      if (reduce) {
        s.step(0.016, idleInput());
        s.draw(ctx);
      }
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const onScroll = () => (rect = canvas.getBoundingClientRect());
    window.addEventListener("scroll", onScroll, { passive: true });
    resize();
    // Always paint one frame right away, so the scene is there even before (or without) animation frames.
    s.step(0.016, idleInput());
    s.draw(ctx);
    if (reduce) return () => ro.disconnect();

    const clicks: { x: number; y: number }[] = [];
    const onDown = (e: PointerEvent) => {
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x >= 0 && y >= 0 && x <= rect.width && y <= rect.height) clicks.push({ x, y });
    };
    window.addEventListener("pointerdown", onDown, { passive: true });

    let visible = true;
    let frame = 0;
    let last = performance.now();
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const px = pointer.x - rect.left;
      const py = pointer.y - rect.top;
      const input: SceneInput = {
        px,
        py,
        inside: pointer.active && px >= -40 && py >= -40 && px <= rect.width + 40 && py <= rect.height + 40,
        clicks: clicks.splice(0),
        t: now / 1000,
      };
      s.step(dt, input);
      s.draw(ctx);
      if (visible && document.visibilityState === "visible") frame = requestAnimationFrame(tick);
    };
    function start() {
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    const onVis = () => document.visibilityState === "visible" && start();
    document.addEventListener("visibilitychange", onVis);
    start();

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [scene]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 h-full w-full",
        scene === "aurora" && "opacity-90 blur-2xl",
        className,
      )}
    />
  );
}

function idleInput(): SceneInput {
  return { px: -9999, py: -9999, inside: false, clicks: [], t: 0 };
}
