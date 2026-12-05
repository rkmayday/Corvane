"use client";

import * as React from "react";
import { pointer } from "@/design/pointer";
import { cn } from "@/lib/utils";
import { CENTER, EYE, NECK, PATHS, PRIMARIES, VIEW } from "./geometry";
import "./bird.css";

type Feather = (typeof PRIMARIES)[number];

/** Per-feather CSS: its index, its fan angle, and its own root as the pivot. */
function featherStyle(f: Feather) {
  return {
    ["--i" as string]: f.i,
    ["--fan" as string]: f.fan,
    transformOrigin: `${f.root.x}px ${f.root.y}px`,
  } as React.CSSProperties;
}

export type BirdMood = "idle" | "planning" | "negotiating" | "alert" | "perched" | "flying" | "spread";

/**
 * The living Corvane raven. Pure view: it takes a `mood`, reads the shared pointer, and owns no app state.
 *
 * - Head turn, eye gaze, body lean and the metallic light run in one requestAnimationFrame loop that writes SVG
 *   attributes directly (no React renders). It pauses off-screen and in hidden tabs. With no pointer around,
 *   the gaze wanders on its own so the bird never looks frozen.
 * - Mood animations (breathing, pondering, fluttering, jolting, perching, flying) are CSS keyframes on
 *   transform/opacity only, on inner groups, so they layer cleanly over tracking.
 * - Reduced motion: a still, lit bird.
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
  const pupilRef = React.useRef<SVGGElement>(null);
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

    let head = 0;
    let lean = 0;
    let gx = 0;
    let gy = 0;
    let light = 135;
    let frame = 0;
    let last = performance.now();
    const seed = Math.random() * 100;

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const t = now / 1000 + seed;
      const scale = rect.width / VIEW.w;
      const hx = rect.left + NECK.x * scale;
      const hy = rect.top + NECK.y * scale;
      const cx = rect.left + CENTER.x * scale;
      const cy = rect.top + CENTER.y * scale;

      const m = moodRef.current;
      const calm = m === "perched" ? 0.35 : m === "flying" || m === "spread" ? 0 : 1;
      let targetHead: number;
      let tx: number;
      let ty: number;
      let targetLight: number;
      const near = pointer.active && pointer.x >= 0 && Math.hypot(pointer.x - hx, pointer.y - hy) < Math.max(900, rect.width * 6);
      if (near) {
        const dx = pointer.x - hx;
        const dy = pointer.y - hy;
        // A right-facing bird can't look straight behind itself: clamp the turn.
        const ang = (Math.atan2(dy, Math.max(dx, Math.abs(dy) * 0.4 + 40)) * 180) / Math.PI;
        targetHead = Math.max(-26, Math.min(22, ang)) * calm;
        const dist = Math.hypot(dx, dy) || 1;
        tx = (dx / dist) * 1.3 * (calm || 0.4);
        ty = (dy / dist) * 1.3 * (calm || 0.4);
        targetLight = (Math.atan2(pointer.y - cy, pointer.x - cx) * 180) / Math.PI + 90;
      } else {
        // Nobody around: glance about, slowly, with the light drifting.
        targetHead = (Math.sin(t * 0.37) * 7 + Math.sin(t * 0.91) * 3) * calm;
        tx = Math.sin(t * 0.53) * 0.9;
        ty = Math.cos(t * 0.41) * 0.6;
        targetLight = 135 + Math.sin(t * 0.2) * 40;
      }
      if (m === "planning") ty -= 1;

      const k = 1 - Math.exp(-dt * 8);
      head += (targetHead - head) * k;
      lean += (targetHead * 0.1 - lean) * k;
      gx += (tx - gx) * (1 - Math.exp(-dt * 14));
      gy += (ty - gy) * (1 - Math.exp(-dt * 14));
      const dl = ((targetLight - light + 540) % 360) - 180;
      light += dl * (1 - Math.exp(-dt * 4));

      headRef.current?.setAttribute("transform", `rotate(${head.toFixed(2)} ${NECK.x} ${NECK.y})`);
      bodyLeanRef.current?.setAttribute("transform", `rotate(${lean.toFixed(2)} 132 168)`);
      pupilRef.current?.setAttribute("transform", `translate(${gx.toFixed(2)} ${gy.toFixed(2)})`);
      metalRef.current?.setAttribute("gradientTransform", `rotate(${light.toFixed(1)} ${CENTER.x} ${CENTER.y})`);
      irisRef.current?.setAttribute("gradientTransform", `rotate(${(-light * 0.6).toFixed(1)} ${CENTER.x} ${CENTER.y})`);
      const rad = ((light - 90) * Math.PI) / 180;
      shineRef.current?.setAttribute("transform", `translate(${(Math.cos(rad) * 5).toFixed(2)} ${(Math.sin(rad) * 4).toFixed(2)})`);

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

  const id = (s: string) => `${uid}-${s}`;
  const url = (s: string) => `url(#${id(s)})`;
  const screen = { mixBlendMode: "screen" } as const;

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
        {/* Icy black: blue-black overall, with one narrow frosted band that turns toward the light. */}
        <linearGradient ref={metalRef} id={id("metal")} gradientUnits="userSpaceOnUse" x1="30" y1="50" x2="250" y2="190" gradientTransform={`rotate(135 ${CENTER.x} ${CENTER.y})`}>
          <stop offset="0" stopColor="#04060a" />
          <stop offset="0.32" stopColor="#0d1219" />
          <stop offset="0.45" stopColor="#1f2b39" />
          <stop offset="0.505" stopColor="#93b9d8" />
          <stop offset="0.52" stopColor="#e6f5ff" />
          <stop offset="0.545" stopColor="#36495c" />
          <stop offset="0.66" stopColor="#0c1118" />
          <stop offset="1" stopColor="#04060a" />
        </linearGradient>
        {/* Raven iridescence: blue-violet on the back and wing, very faint. */}
        <linearGradient ref={irisRef} id={id("iris")} gradientUnits="userSpaceOnUse" x1="60" y1="60" x2="220" y2="170">
          <stop offset="0" stopColor="#bfe3ff" stopOpacity="0" />
          <stop offset="0.42" stopColor="#bfe3ff" stopOpacity="0.14" />
          <stop offset="0.62" stopColor="#8ea0ff" stopOpacity="0.1" />
          <stop offset="1" stopColor="#8ea0ff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("wing")} gradientUnits="userSpaceOnUse" x1="40" y1="160" x2="160" y2="80">
          <stop offset="0" stopColor="#05070a" />
          <stop offset="0.65" stopColor="#141b24" />
          <stop offset="1" stopColor="#273445" />
        </linearGradient>
        <linearGradient id={id("rim")} gradientUnits="userSpaceOnUse" x1="94" y1="112" x2="209" y2="62">
          <stop offset="0" stopColor="#d8efff" stopOpacity="0" />
          <stop offset="0.6" stopColor="#d8efff" stopOpacity="0.4" />
          <stop offset="1" stopColor="#eef8ff" stopOpacity="0.8" />
        </linearGradient>
        <linearGradient id={id("beak")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2e35" />
          <stop offset="1" stopColor="#08090b" />
        </linearGradient>
        <linearGradient id={id("branch")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a3632" />
          <stop offset="1" stopColor="#141210" />
        </linearGradient>
        <radialGradient id={id("eye")} cx="0.4" cy="0.38" r="0.7">
          <stop offset="0" stopColor="#3b2a1e" />
          <stop offset="0.7" stopColor="#1a120c" />
          <stop offset="1" stopColor="#050403" />
        </radialGradient>
        <clipPath id={id("bodyclip")}>
          <path d={PATHS.body} />
        </clipPath>
      </defs>

      <g data-part="perch" opacity={perch ? 1 : 0}>
        <path d={PATHS.perch} stroke={url("branch")} strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d={PATHS.perch} stroke="#fff" strokeOpacity="0.06" strokeWidth="1" strokeLinecap="round" fill="none" transform="translate(0 -2)" />
      </g>

      <g ref={bodyLeanRef}>
        <g data-part="pose">
          {/* Far wing: same arm-and-feathers rig, darker and offset, behind the body. */}
          <g transform="translate(-9 -7)">
            <g data-part="far-arm">
              {PRIMARIES.slice(2).map((f) => (
                <g key={f.i} data-part="far-feather" style={featherStyle(f)}>
                  <path d={f.shape} fill="#0b0c0f" stroke="#1d2026" strokeWidth="0.8" />
                </g>
              ))}
            </g>
          </g>

          <g data-part="tail">
            <path d={PATHS.tail} fill={url("metal")} />
            <path d={PATHS.tail} fill={url("iris")} style={screen} />
            <path d={PATHS.tailLines} stroke="#000" strokeOpacity="0.45" strokeWidth="1" fill="none" />
          </g>

          <g data-part="legs">
            <path d={PATHS.legFar} stroke="#1d2026" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d={PATHS.legNear} stroke="#3a4049" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          </g>

          <g data-part="body">
            <path d={PATHS.body} fill={url("metal")} />
            <path d={PATHS.body} fill={url("iris")} style={screen} />
            <path d={PATHS.belly} stroke="#000" strokeOpacity="0.35" strokeWidth="1.2" fill="none" />
            <g clipPath={url("bodyclip")}>
              <path ref={shineRef} d={PATHS.highlight} stroke="#fff" strokeOpacity="0.28" strokeWidth="6" strokeLinecap="round" fill="none" style={{ filter: "blur(3.5px)" }} />
            </g>
            <path d={PATHS.thigh} fill={url("wing")} opacity="0.9" />
          </g>

          {/* Near wing: the arm rotates at the shoulder; each feather fans around its own root. */}
          <g data-part="arm">
            {PRIMARIES.map((f) => (
              <g key={f.i} data-part="feather" style={featherStyle(f)}>
                <path d={f.shape} fill={url("wing")} stroke={url("metal")} strokeWidth="1" />
                <path d={f.shaft} stroke="#fff" strokeOpacity="0.09" strokeWidth="0.7" />
              </g>
            ))}
            <path d={PATHS.coverts} fill={url("wing")} />
            <path d={PATHS.coverts} fill={url("metal")} opacity="0.5" />
            <path d={PATHS.coverts} fill={url("iris")} style={screen} />
          </g>

          <path d={PATHS.rim} stroke={url("rim")} strokeWidth="1.1" strokeLinecap="round" fill="none" />

          {/* Head: outer group follows the cursor (rAF); inner group carries the mood animation. */}
          <g ref={headRef}>
            <g data-part="head-mood">
              <g data-part="hackles">
                <path d={PATHS.hackles} fill="#0d0f12" stroke={url("metal")} strokeWidth="0.6" />
              </g>
              <path d={PATHS.head} fill={url("metal")} />
              <path d={PATHS.head} fill={url("iris")} style={screen} />
              <path d={PATHS.beakLower} fill="#08090b" />
              <path d={PATHS.beakUpper} fill={url("beak")} />
              <path d={PATHS.culmen} stroke="#fff" strokeOpacity="0.28" strokeWidth="1" fill="none" strokeLinecap="round" />
              <path d={PATHS.bristles} stroke="#0d0f12" strokeWidth="1.4" strokeLinecap="round" />
              <circle className="bird-eye-ring" cx={EYE.x} cy={EYE.y} r="4" fill={url("eye")} stroke="#8a909b" strokeOpacity="0.45" strokeWidth="0.8" style={{ transition: "stroke 150ms" }} />
              <g ref={pupilRef}>
                <circle cx={EYE.x} cy={EYE.y} r="1.9" fill="#000" />
                <circle cx={EYE.x - 1.2} cy={EYE.y - 1.4} r="0.85" fill="#fff" opacity="0.95" />
              </g>
              <g data-part="lid">
                <ellipse cx={EYE.x} cy={EYE.y - 0.4} rx="4.8" ry="4.8" fill="#15171b" />
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
