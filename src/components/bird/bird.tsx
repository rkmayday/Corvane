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

export type BirdMood = "idle" | "listening" | "planning" | "negotiating" | "alert" | "perched" | "flying" | "spread";

const INK = "#040506";

/**
 * The living Corvane raven, drawn as a silhouette.
 *
 * Two passes of the same rig: a rim-light pass (wide strokes behind) and a solid black pass on top. Only the outer
 * edge of the rim survives, so the silhouette stays pure while its edges catch an iridescent light that turns to
 * face the pointer, with a faint metallic sheen across the body.
 *
 * Pure view: takes a `mood`, reads the shared pointer, owns no app state.
 * - Head turn, eye glint, body lean and light run in one rAF loop writing SVG attributes (no React renders); it
 *   pauses off-screen and in hidden tabs. With no pointer nearby, the gaze wanders on its own.
 * - Moods are CSS keyframes on transform/opacity (bird.css). Both passes share them, so they stay in lockstep.
 * - Reduced motion: a still, lit silhouette.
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
  const heads = React.useRef<(SVGGElement | null)[]>([]);
  const leans = React.useRef<(SVGGElement | null)[]>([]);
  const glintRef = React.useRef<SVGGElement>(null);
  const lightRefs = React.useRef<(SVGLinearGradientElement | null)[]>([]);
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
      const calm = m === "perched" ? 0.35 : m === "flying" || m === "spread" ? 0 : m === "listening" ? 1.15 : 1;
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
        targetLight = (Math.atan2(pointer.y - cy, pointer.x - cx) * 180) / Math.PI;
      } else {
        // Nobody around: glance about, slowly, with the light drifting overhead.
        targetHead = (Math.sin(t * 0.37) * 7 + Math.sin(t * 0.91) * 3) * calm;
        tx = Math.sin(t * 0.53) * 0.9;
        ty = Math.cos(t * 0.41) * 0.6;
        targetLight = -60 + Math.sin(t * 0.2) * 50;
      }
      if (m === "planning") ty -= 1;

      const k = 1 - Math.exp(-dt * 8);
      head += (targetHead - head) * k;
      lean += (targetHead * 0.1 - lean) * k;
      gx += (tx - gx) * (1 - Math.exp(-dt * 14));
      gy += (ty - gy) * (1 - Math.exp(-dt * 14));
      const dl = ((targetLight - light + 540) % 360) - 180;
      light += dl * (1 - Math.exp(-dt * 4));

      const headT = `rotate(${head.toFixed(2)} ${NECK.x} ${NECK.y})`;
      const leanT = `rotate(${lean.toFixed(2)} 132 168)`;
      for (const h of heads.current) h?.setAttribute("transform", headT);
      for (const l of leans.current) l?.setAttribute("transform", leanT);
      glintRef.current?.setAttribute("transform", `translate(${gx.toFixed(2)} ${gy.toFixed(2)})`);
      // The rim gradient's bright end points at the light; the sheen drifts the other way for depth.
      const lt = `rotate(${light.toFixed(1)} ${CENTER.x} ${CENTER.y})`;
      lightRefs.current[0]?.setAttribute("gradientTransform", lt);
      lightRefs.current[1]?.setAttribute("gradientTransform", `rotate(${(light + 180).toFixed(1)} ${CENTER.x} ${CENTER.y})`);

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

  /** One copy of the rig. `rim` draws wide light strokes; `ink` draws the solid silhouette. */
  const rig = (pass: "rim" | "ink", n: number) => {
    const rim = pass === "rim";
    const fill = rim ? "none" : INK;
    const stroke = rim ? url("rim") : "none";
    const sw = rim ? 3.2 : 0;
    const shape = (d: string, extra?: React.SVGProps<SVGPathElement>) => <path d={d} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" {...extra} />;
    const line = (d: string, w: number) => (
      <path d={d} fill="none" stroke={rim ? url("rim") : INK} strokeWidth={rim ? w + 2.4 : w} strokeLinecap="round" strokeLinejoin="round" />
    );

    return (
      <g ref={(el) => void (leans.current[n] = el)}>
        <g data-part="pose">
          <g transform="translate(-9 -7)">
            <g data-part="far-arm">
              {PRIMARIES.slice(2).map((f) => (
                <g key={f.i} data-part="far-feather" style={featherStyle(f)}>
                  {shape(f.shape, rim ? { strokeOpacity: 0.45 } : undefined)}
                </g>
              ))}
            </g>
          </g>

          <g data-part="tail">{shape(PATHS.tail)}</g>

          <g data-part="legs">
            {line(PATHS.legFar, 3)}
            {line(PATHS.legNear, 3)}
          </g>

          <g data-part="body">
            {shape(PATHS.body)}
            {shape(PATHS.thigh)}
            {!rim && <path d={PATHS.body} fill={url("sheen")} style={{ mixBlendMode: "screen" }} />}
          </g>

          <g data-part="arm">
            {PRIMARIES.map((f) => (
              <g key={f.i} data-part="feather" style={featherStyle(f)}>
                {shape(f.shape)}
                {!rim && <path d={f.shape} fill={url("sheen")} opacity="0.7" style={{ mixBlendMode: "screen" }} />}
              </g>
            ))}
            {shape(PATHS.coverts)}
            {!rim && <path d={PATHS.coverts} fill={url("sheen")} style={{ mixBlendMode: "screen" }} />}
          </g>

          <g ref={(el) => void (heads.current[n] = el)}>
            <g data-part="head-mood">
              <g data-part="hackles">{shape(PATHS.hackles)}</g>
              {shape(PATHS.head)}
              {shape(PATHS.beakLower)}
              {shape(PATHS.beakUpper)}
              {!rim && (
                <>
                  <path d={PATHS.head} fill={url("sheen")} style={{ mixBlendMode: "screen" }} />
                  {/* A single catchlight is all a silhouette needs to feel alive and to show where it's looking. */}
                  <g ref={glintRef}>
                    <circle className="bird-eye-ring" cx={EYE.x} cy={EYE.y} r="2.1" fill="#dff4ff" opacity="0.92" />
                  </g>
                  <g data-part="lid">
                    <ellipse cx={EYE.x} cy={EYE.y - 0.4} rx="3.4" ry="3.4" fill={INK} />
                  </g>
                </>
              )}
            </g>
          </g>
        </g>
      </g>
    );
  };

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
        {/* Rim light: dark on the far side, iridescent teal-ice-violet where it faces the light. */}
        <linearGradient
          ref={(el) => void (lightRefs.current[0] = el)}
          id={id("rim")}
          gradientUnits="userSpaceOnUse"
          x1="40"
          y1="120"
          x2="240"
          y2="120"
          gradientTransform={`rotate(-60 ${CENTER.x} ${CENTER.y})`}
        >
          <stop offset="0" stopColor="#9fd8ff" stopOpacity="0" />
          <stop offset="0.45" stopColor="#7fd9cc" stopOpacity="0.05" />
          <stop offset="0.68" stopColor="#7fd9cc" stopOpacity="0.55" />
          <stop offset="0.84" stopColor="#e6f6ff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#a5a8ff" stopOpacity="0.85" />
        </linearGradient>
        {/* Faint metallic sheen across the silhouette, so the black has depth. */}
        <linearGradient
          ref={(el) => void (lightRefs.current[1] = el)}
          id={id("sheen")}
          gradientUnits="userSpaceOnUse"
          x1="40"
          y1="120"
          x2="240"
          y2="120"
          gradientTransform={`rotate(120 ${CENTER.x} ${CENTER.y})`}
        >
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.25" stopColor="#8ea0ff" stopOpacity="0.07" />
          <stop offset="0.32" stopColor="#bfe3ff" stopOpacity="0.13" />
          <stop offset="0.4" stopColor="#7fd9cc" stopOpacity="0.05" />
          <stop offset="0.6" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id("branch")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24272c" />
          <stop offset="1" stopColor="#060708" />
        </linearGradient>
      </defs>

      <g data-part="perch" opacity={perch ? 1 : 0}>
        <path d={PATHS.perch} stroke={url("branch")} strokeWidth="6" strokeLinecap="round" fill="none" />
        <path d={PATHS.perch} stroke={url("rim")} strokeOpacity="0.5" strokeWidth="1" strokeLinecap="round" fill="none" transform="translate(0 -2.5)" />
      </g>

      {rig("rim", 0)}
      {rig("ink", 1)}
    </svg>
  );
}
