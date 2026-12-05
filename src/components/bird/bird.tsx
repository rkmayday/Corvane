"use client";

import * as React from "react";
import { pointer } from "@/design/pointer";
import { cn } from "@/lib/utils";
import { CENTER, EYE, NECK, PATHS, PRIMARIES, VIEW } from "./geometry";
import "./bird.css";

export type BirdMood = "idle" | "planning" | "negotiating" | "alert" | "perched" | "flying" | "spread";

/**
 * The living Corvane bird. Pure view: it takes a `mood`, reads the shared pointer, and owns no app state.
 *
 * - Cursor tracking, eye gaze and the metallic light run in one requestAnimationFrame loop that writes SVG
 *   attributes directly (no React renders), pauses off-screen and when the tab is hidden.
 * - Mood animations (breathing, pondering, fluttering, jolting, perching, flying) are CSS keyframes on
 *   transform/opacity only. Reduced-motion users get a still, lit bird.
 */
export function Bird({
  mood = "idle",
  size = 240,
  track = true,
  perch = false,
  className,
  title = "Corvane",
}: {
  mood?: BirdMood;
  size?: number;
  /** Follow the cursor with head, eye and light. */
  track?: boolean;
  /** Draw the branch it stands on. */
  perch?: boolean;
  className?: string;
  title?: string;
}) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const svgRef = React.useRef<SVGSVGElement>(null);
  const headRef = React.useRef<SVGGElement>(null);
  const bodyLeanRef = React.useRef<SVGGElement>(null);
  const pupilRef = React.useRef<SVGCircleElement>(null);
  const metalRef = React.useRef<SVGLinearGradientElement>(null);
  const irisRef = React.useRef<SVGLinearGradientElement>(null);
  const shineRef = React.useRef<SVGPathElement>(null);
  const moodRef = React.useRef(mood);
  moodRef.current = mood;

  React.useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !track) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let rect = svg.getBoundingClientRect();
    const measure = () => (rect = svg.getBoundingClientRect());
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    window.addEventListener("scroll", measure, { passive: true });

    let visible = true;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(svg);

    // Smoothed state.
    let head = 0;
    let lean = 0;
    let gx = 0;
    let gy = 0;
    let light = 135;
    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const scale = rect.width / VIEW.w;
      const hx = rect.left + NECK.x * scale;
      const hy = rect.top + NECK.y * scale;
      const cx = rect.left + CENTER.x * scale;
      const cy = rect.top + CENTER.y * scale;

      const m = moodRef.current;
      const calm = m === "perched" ? 0.35 : m === "flying" || m === "spread" ? 0 : 1;
      let targetHead = 0;
      let tx = 0;
      let ty = 0;
      let targetLight = 135;
      if (pointer.active && pointer.x >= 0) {
        const dx = pointer.x - hx;
        const dy = pointer.y - hy;
        // A right-facing bird can't look straight behind itself: clamp the turn.
        const ang = (Math.atan2(dy, Math.max(dx, Math.abs(dy) * 0.4 + 40)) * 180) / Math.PI;
        targetHead = Math.max(-28, Math.min(24, ang)) * calm;
        const dist = Math.hypot(dx, dy) || 1;
        tx = (dx / dist) * 1.7 * (calm || 0.4);
        ty = (dy / dist) * 1.7 * (calm || 0.4);
        targetLight = (Math.atan2(pointer.y - cy, pointer.x - cx) * 180) / Math.PI + 90;
      }
      if (m === "planning") ty -= 1.2;

      const k = 1 - Math.exp(-dt * 9);
      head += (targetHead - head) * k;
      lean += (targetHead * 0.12 - lean) * k;
      gx += (tx - gx) * (1 - Math.exp(-dt * 14));
      gy += (ty - gy) * (1 - Math.exp(-dt * 14));
      // Shortest way round for the light angle.
      const dl = ((targetLight - light + 540) % 360) - 180;
      light += dl * (1 - Math.exp(-dt * 5));

      headRef.current?.setAttribute("transform", `rotate(${head.toFixed(2)} ${NECK.x} ${NECK.y})`);
      bodyLeanRef.current?.setAttribute("transform", `rotate(${lean.toFixed(2)} 132 150)`);
      pupilRef.current?.setAttribute("cx", (EYE.x + gx).toFixed(2));
      pupilRef.current?.setAttribute("cy", (EYE.y + gy).toFixed(2));
      metalRef.current?.setAttribute("gradientTransform", `rotate(${light.toFixed(1)} ${CENTER.x} ${CENTER.y})`);
      irisRef.current?.setAttribute("gradientTransform", `rotate(${(-light * 0.6).toFixed(1)} ${CENTER.x} ${CENTER.y})`);
      shineRef.current?.setAttribute(
        "transform",
        `translate(${(Math.cos(((light - 90) * Math.PI) / 180) * 4).toFixed(2)} ${(Math.sin(((light - 90) * Math.PI) / 180) * 3).toFixed(2)})`,
      );

      if (visible && document.visibilityState === "visible") frame = requestAnimationFrame(tick);
    };

    function start() {
      if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    const onVisibility = () => document.visibilityState === "visible" && start();
    document.addEventListener("visibilitychange", onVisibility);
    start();

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", measure);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [track]);

  const metal = `url(#${uid}-metal)`;
  const iris = `url(#${uid}-iris)`;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
      width={size}
      height={(size * VIEW.h) / VIEW.w}
      data-mood={mood}
      className={cn("bird overflow-visible", className)}
      role="img"
      aria-label={title}
    >
      <defs>
        {/* Brushed metal, one gradient across the whole bird so the sheen reads as a single surface. */}
        <linearGradient ref={metalRef} id={`${uid}-metal`} gradientUnits="userSpaceOnUse" x1="40" y1="40" x2="240" y2="180" gradientTransform={`rotate(135 ${CENTER.x} ${CENTER.y})`}>
          <stop offset="0" stopColor="#08090b" />
          <stop offset="0.3" stopColor="#1a1d22" />
          <stop offset="0.44" stopColor="#3a4049" />
          <stop offset="0.5" stopColor="#b9bfc8" />
          <stop offset="0.525" stopColor="#f4f6f9" />
          <stop offset="0.56" stopColor="#59606b" />
          <stop offset="0.72" stopColor="#15171b" />
          <stop offset="1" stopColor="#08090b" />
        </linearGradient>
        {/* A raven's faint iridescence, laid over the metal. */}
        <linearGradient ref={irisRef} id={`${uid}-iris`} gradientUnits="userSpaceOnUse" x1="60" y1="60" x2="220" y2="170">
          <stop offset="0" stopColor="#7fd9cc" stopOpacity="0" />
          <stop offset="0.45" stopColor="#7fd9cc" stopOpacity="0.22" />
          <stop offset="0.7" stopColor="#a5a8ff" stopOpacity="0.2" />
          <stop offset="1" stopColor="#a5a8ff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${uid}-wing`} gradientUnits="userSpaceOnUse" x1="30" y1="40" x2="140" y2="140">
          <stop offset="0" stopColor="#0c0d10" />
          <stop offset="0.6" stopColor="#262a31" />
          <stop offset="1" stopColor="#3a404a" />
        </linearGradient>
        <linearGradient id={`${uid}-dark`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1d2026" />
          <stop offset="1" stopColor="#07080a" />
        </linearGradient>
        <radialGradient id={`${uid}-eye`} cx="0.35" cy="0.35" r="0.8">
          <stop offset="0" stopColor="#3a3f48" />
          <stop offset="1" stopColor="#050506" />
        </radialGradient>
        <clipPath id={`${uid}-bodyclip`}>
          <path d={PATHS.body} />
        </clipPath>
      </defs>

      <g data-part="perch" opacity={perch ? 1 : 0}>
        <path d={PATHS.perch} stroke="var(--muted-foreground)" strokeOpacity="0.35" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      <g ref={bodyLeanRef}>
        {/* Far wing, behind the body. */}
        <g data-part="far-wing" opacity="0.9">
          {PRIMARIES.slice(2, 6).map((f) => (
            <path key={f.i} d={f.shape} fill={`url(#${uid}-dark)`} transform="translate(-6 -4)" />
          ))}
        </g>

        <g data-part="tail">
          <path d={PATHS.tail} fill={metal} />
          <path d={PATHS.tail} fill={iris} style={{ mixBlendMode: "screen" }} />
        </g>

        <g data-part="legs">
          <path d={PATHS.legFar} stroke="#2a2e35" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d={PATHS.legNear} stroke="#4a515b" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </g>

        <g data-part="body">
          <path d={PATHS.body} fill={metal} />
          <path d={PATHS.body} fill={iris} style={{ mixBlendMode: "screen" }} />
          <g clipPath={`url(#${uid}-bodyclip)`}>
            <path ref={shineRef} d={PATHS.highlight} stroke="#fff" strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" fill="none" style={{ filter: "blur(3px)" }} />
          </g>
        </g>

        {/* Near wing: each primary feather pivots at the shoulder, so wings can fold, fan, flutter and flap. */}
        <g>
          {PRIMARIES.map((f) => (
            <g
              key={f.i}
              data-part="feather"
              style={{ ["--i" as string]: f.i, ["--spread" as string]: f.spread, ["--down" as string]: f.down } as React.CSSProperties}
            >
              <path d={f.shape} fill={`url(#${uid}-wing)`} stroke={metal} strokeWidth="1.1" />
              <path d={f.shaft} stroke="#fff" strokeOpacity="0.1" strokeWidth="0.7" />
            </g>
          ))}
          {/* Coverts lift with the wing (a small "feather" of their own). */}
          <g data-part="feather" style={{ ["--i" as string]: 0, ["--spread" as string]: 22, ["--down" as string]: -8 } as React.CSSProperties}>
            <path d={PATHS.coverts} fill={`url(#${uid}-wing)`} />
            <path d={PATHS.coverts} fill={metal} opacity="0.55" />
            <path d={PATHS.coverts} fill={iris} style={{ mixBlendMode: "screen" }} />
          </g>
        </g>

        {/* Head: outer group follows the cursor (rAF), inner group carries the mood animation. */}
        <g ref={headRef}>
          <g data-part="head-mood">
            <g data-part="hackles">
              <path d={PATHS.hackles} fill="#121418" />
            </g>
            <path d={PATHS.head} fill={metal} />
            <path d={PATHS.head} fill={iris} style={{ mixBlendMode: "screen" }} />
            <path d={PATHS.beakUpper} fill="#16181c" stroke="#9aa1ad" strokeOpacity="0.35" strokeWidth="0.7" />
            <path d={PATHS.beakLower} fill="#0b0c0f" />
            <circle className="bird-eye-ring" cx={EYE.x} cy={EYE.y} r="4.6" fill={`url(#${uid}-eye)`} stroke="#c9ced6" strokeOpacity="0.55" strokeWidth="0.9" style={{ transition: "stroke 150ms" }} />
            <circle ref={pupilRef} cx={EYE.x} cy={EYE.y} r="2.3" fill="#000" />
            <circle cx={EYE.x - 1.4} cy={EYE.y - 1.6} r="0.9" fill="#fff" opacity="0.9" />
            <g data-part="lid">
              <ellipse cx={EYE.x} cy={EYE.y - 0.5} rx="5.4" ry="5.4" fill="#1d2026" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
