import * as React from "react";
import { cn } from "@/lib/utils";
import { EYE, PATHS, PRIMARIES } from "@/components/bird/geometry";
import "./raven-mark.css";

/**
 * The Corvane mark: the living bird's own silhouette, standing still. Black, with an iridescent rim light
 * (violet to ice to teal) on its upper edges, one catchlight for an eye, and a frost glint that twinkles now and then.
 * Static SVG + one CSS animation, so it's cheap anywhere.
 */
const PARTS = [PATHS.tail, PATHS.body, PATHS.thigh, PATHS.coverts, PATHS.hackles, PATHS.head, PATHS.beakLower, PATHS.beakUpper, ...PRIMARIES.slice(3).map((f) => f.shape)];
const VB = { x: 14, y: 52, w: 242, h: 150 };

export function RavenMark({ size = 28, className, title = "Corvane" }: { size?: number; className?: string; title?: string }) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const rim = `${uid}-rim`;
  // Small marks need more edge light to hold their shape on a dark header.
  const small = size < 56;
  return (
    <svg
      viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`}
      width={size}
      height={(size * VB.h) / VB.w}
      className={cn("raven-mark overflow-visible", className)}
      role="img"
      aria-label={title}
    >
      <defs>
        <linearGradient id={rim} x1="236" y1="40" x2="110" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#a5a8ff" stopOpacity="0.95" />
          <stop offset="0.22" stopColor="#e6f6ff" stopOpacity="1" />
          <stop offset="0.42" stopColor="#7fd9cc" stopOpacity={small ? 0.85 : 0.6} />
          <stop offset={small ? 0.95 : 0.6} stopColor="#7fd9cc" stopOpacity={small ? 0.35 : 0} />
        </linearGradient>
      </defs>
      {/* Rim pass behind: only the outer half of each stroke shows past the silhouette. */}
      <g fill="none" stroke={`url(#${rim})`} strokeWidth={small ? 11 : 5} strokeLinejoin="round" strokeLinecap="round">
        {PARTS.map((d, i) => (
          <path key={i} d={d} />
        ))}
        <path d={PATHS.legNear} />
        <path d={PATHS.legFar} />
      </g>
      <g fill="#040506">
        {PARTS.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
      <g fill="none" stroke="#040506" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={PATHS.legNear} />
        <path d={PATHS.legFar} />
      </g>
      <circle cx={EYE.x} cy={EYE.y} r={small ? 5 : 3.2} fill="#e6f6ff" />
      <path className="raven-mark-glint" d="M186 48L187.6 56.4L196 58L187.6 59.6L186 68L184.4 59.6L176 58L184.4 56.4Z" fill="#f2faff" />
    </svg>
  );
}

/** The original Corvane logo: gradient tile with the bird glyph. Used for the load intro. */
export function OriginalLogo({ size = 96 }: { size?: number }) {
  return (
    <span
      className="grid place-items-center rounded-[22%] bg-[linear-gradient(135deg,#2dd4bf,#8b7cf6)] text-[#062a26] shadow-[0_10px_40px_-8px_#2dd4bf]"
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" width={size * 0.58} height={size * 0.58} fill="currentColor">
        <path d="M4 15c3-1 5-4 6-8 2 1 4 1 7-1-1 3-3 5-5 6l5 6c-3 0-6-1-8-3-1 1-3 1-5 0z" />
      </svg>
    </span>
  );
}
