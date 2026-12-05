import * as React from "react";
import { cn } from "@/lib/utils";
import "./raven-mark.css";

/**
 * The Corvane mark: an icy-black, minimalist raven. A few faceted planes like cut ice, a frosted rim on the top
 * edge, an ice-white eye, and a small frost glint that twinkles now and then. Static SVG + one CSS animation,
 * so it is cheap anywhere (header, favicon-size, splash).
 */
export function RavenMark({ size = 28, className, title = "Corvane" }: { size?: number; className?: string; title?: string }) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (s: string) => `${uid}-${s}`;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={cn("raven-mark", className)} role="img" aria-label={title}>
      <defs>
        <linearGradient id={id("rim")} x1="62" y1="16" x2="4" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#f2faff" stopOpacity="0.95" />
          <stop offset="0.55" stopColor="#bfe3ff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#bfe3ff" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id={id("wing")} x1="44" y1="22" x2="20" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#253244" />
          <stop offset="1" stopColor="#0d131b" />
        </linearGradient>
      </defs>

      {/* Silhouette */}
      <path d="M4 50L16 40L30 28L42 19L49 14L53 16L62 22L53 23L48 30L46 38L37 45L27 46L14 48Z" fill="#0a0e14" />
      {/* Facets: head, chest, wing (lightest), beak (darkest) */}
      <path d="M42 19L49 14L53 16L53 23L48 30L44 26Z" fill="#141c27" />
      <path d="M48 30L46 38L37 45L44 31Z" fill="#0e141c" />
      <path d="M17 41L40 23L45 31L28 44Z" fill={`url(#${id("wing")})`} />
      <path d="M53 16L62 22L53 23Z" fill="#05070a" />
      {/* Legs */}
      <path d="M34 45L33 54M38.5 44L39.5 54" stroke="#6f8aa3" strokeWidth="1.1" strokeLinecap="round" />
      {/* Frosted rim along the top edge, tail to beak */}
      <path d="M4 50L16 40L30 28L42 19L49 14L53 16L62 22" fill="none" stroke={`url(#${id("rim")})`} strokeWidth="0.9" strokeLinejoin="round" strokeLinecap="round" />
      {/* Wing edge catching light */}
      <path d="M17 41L40 23" stroke="#bfe3ff" strokeOpacity="0.28" strokeWidth="0.6" />
      {/* Eye */}
      <circle cx="50.4" cy="18.6" r="1.15" fill="#e6f6ff" />
      {/* Frost glint */}
      <path className="raven-mark-glint" d="M49 9.5L49.6 12.4L52.5 13L49.6 13.6L49 16.5L48.4 13.6L45.5 13L48.4 12.4Z" fill="#f2faff" />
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
