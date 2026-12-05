"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import { Bird, type BirdMood } from "@/components/bird/bird";
import { startRun } from "@/data/runs";
import type { ToolId } from "@/lib/events";
import type { RunRequest } from "@/lib/run-request";
import type { Template } from "@/lib/templates";
import { TOOLS } from "@/lib/tools";
import { cn } from "@/lib/utils";
import { PromptBar } from "./prompt-bar";
import { InteractiveBackground } from "@/components/backgrounds/interactive-background";

/** AI nodes around the hero, in flight order. Positions are % of the stage. */
const NODES: { tool: ToolId; x: number; y: number }[] = [
  { tool: "figma", x: 13, y: 22 },
  { tool: "lovable", x: 7, y: 48 },
  { tool: "base44", x: 15, y: 74 },
  { tool: "claude-code", x: 85, y: 74 },
  { tool: "openai", x: 93, y: 48 },
  { tool: "gemini", x: 87, y: 22 },
  { tool: "oss", x: 50, y: 4 },
];

type Pt = { x: number; y: number };

/** Smooth path through points (Catmull-Rom as cubic Béziers). */
function smoothPath(p: Pt[]) {
  let d = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/**
 * The landing stage: perched bird, the AI constellation, and the prompt bar.
 * On launch the bird spreads its wings and flies a glowing route through every AI node, then the workspace opens.
 * The flight is presentation only; the run itself is started through the data seam before it begins.
 */
export function HeroStage({ template }: { template?: Template }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const stageRef = React.useRef<HTMLDivElement>(null);
  const perchRef = React.useRef<HTMLDivElement>(null);
  const flyerRef = React.useRef<HTMLDivElement>(null);
  const trailRef = React.useRef<SVGPathElement>(null);

  const [mood, setMood] = React.useState<BirdMood>("idle");
  const [launching, setLaunching] = React.useState(false);
  const [flight, setFlight] = React.useState<{ d: string; pts: Pt[]; runId: string } | null>(null);
  const [lit, setLit] = React.useState<number>(-1);
  const [hovered, setHovered] = React.useState<ToolId | null>(null);

  // Little life before launch: the bird ponders while you type.
  const onTyping = React.useCallback(() => {
    setMood((m) => (m === "idle" ? "planning" : m));
  }, []);

  function launch(req: RunRequest) {
    const runId = startRun(req);
    setLaunching(true);
    const go = () => router.push(`/workspace/${runId}`);
    // Navigation is driven by the effect below once the flight renders.
    const stage = stageRef.current;
    const perch = perchRef.current;
    if (reduce || !stage || !perch || window.innerWidth < 768) {
      setTimeout(go, reduce ? 0 : 500);
      return;
    }

    // Route: from the perch, through every node, up and out.
    const s = stage.getBoundingClientRect();
    const b = perch.getBoundingClientRect();
    const start = { x: b.left - s.left + b.width / 2, y: b.top - s.top + b.height / 2 };
    const pts: Pt[] = [start, ...NODES.map((n) => ({ x: (n.x / 100) * s.width, y: (n.y / 100) * s.height })), { x: s.width / 2, y: -160 }];
    setMood("spread");
    setFlight({ d: smoothPath(pts), pts, runId });
  }

  // Runs after the flight layer has rendered. Timers (not rAF) start it, so it also works in background tabs,
  // and a fallback timer guarantees the workspace opens even if the animation never reports finishing.
  React.useEffect(() => {
    if (!flight) return;
    const { pts, runId } = flight;
    const go = () => router.push(`/workspace/${runId}`);
    const flyer = flyerRef.current;
    const trail = trailRef.current;
    if (!flyer || !trail) {
      go();
      return;
    }

    // Where along the path each node sits, so nodes light up as the bird passes and it faces its heading.
    const total = trail.getTotalLength();
    const marks: number[] = [];
    let k = 1;
    for (let l = 0; l <= total && k < pts.length; l += 2) {
      const q = trail.getPointAtLength(l);
      if (Math.hypot(q.x - pts[k].x, q.y - pts[k].y) < 6) {
        marks.push(l / total);
        k++;
      }
    }
    while (marks.length < pts.length - 1) marks.push(Math.min(1, (marks.at(-1) ?? 0) + 0.12));

    const keyframes: Keyframe[] = [{ offset: 0, offsetDistance: "0%", transform: "scaleX(1)" }];
    marks.forEach((m, i) => {
      const dir = (pts[i + 2]?.x ?? pts[i + 1].x) >= pts[i + 1].x ? 1 : -1;
      keyframes.push({ offset: m, offsetDistance: `${m * 100}%`, transform: `scaleX(${dir})` });
    });
    keyframes[keyframes.length - 1] = { offset: 1, offsetDistance: "100%", transform: "scaleX(1)" };

    const duration = 3000;
    const takeoff = 320;
    const timers: ReturnType<typeof setTimeout>[] = [];
    trail.style.strokeDasharray = `${total}`;
    trail.animate([{ strokeDashoffset: total }, { strokeDashoffset: 0 }], {
      duration: duration * 0.92,
      delay: takeoff,
      easing: "cubic-bezier(0.45,0,0.25,1)",
      fill: "both",
    });
    const anim = flyer.animate(keyframes, { duration, delay: takeoff, easing: "cubic-bezier(0.45,0,0.25,1)", fill: "both" });
    timers.push(setTimeout(() => setMood("flying"), takeoff));
    marks.slice(0, NODES.length).forEach((m, i) => timers.push(setTimeout(() => setLit(i), takeoff + m * duration)));
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      go();
    };
    anim.onfinish = finish;
    timers.push(setTimeout(finish, takeoff + duration + 600));
    return () => {
      timers.forEach(clearTimeout);
      anim.cancel();
    };
  }, [flight, router]);

  return (
    <div className="relative">
      {/* Full-bleed interactive background behind the stage. */}
      <InteractiveBackground scene="frost" className="[mask-image:linear-gradient(to_bottom,black_70%,transparent)]" />
    <div ref={stageRef} className="relative mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-6xl flex-col items-center px-4 pb-16 pt-10 md:px-6">
      {/* AI constellation */}
      <ul aria-label="AI tools Corvane works with" className="pointer-events-none absolute inset-0 hidden md:block">
        {NODES.map((n, i) => {
          const on = lit >= i || hovered === n.tool;
          const color = TOOLS[n.tool].color;
          return (
            <li
              key={n.tool}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${n.x}%`, top: `${n.y}%` }}
              onPointerEnter={() => setHovered(n.tool)}
              onPointerLeave={() => setHovered(null)}
            >
              <span
                className={cn(
                  "glass flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-[13px] transition-[opacity,box-shadow,transform] duration-500",
                  on ? "scale-105 opacity-100" : "opacity-55",
                )}
                style={on ? { boxShadow: `0 0 0 1px ${color}66, 0 0 32px -6px ${color}` } : undefined}
              >
                <span className="grid size-6 place-items-center rounded-full font-mono text-[9px] font-semibold" style={{ background: `${color}1f`, color }}>
                  {TOOLS[n.tool].short}
                </span>
                {TOOLS[n.tool].label}
              </span>
            </li>
          );
        })}
      </ul>

      {/* Flight trail and the flying bird */}
      {flight && (
        <>
          <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            <defs>
              <linearGradient id="trail" x1="0" x2="1">
                <stop offset="0" stopColor="#eef1f5" stopOpacity="0.1" />
                <stop offset="0.5" stopColor="#7fd9cc" stopOpacity="0.8" />
                <stop offset="1" stopColor="#eef1f5" stopOpacity="0.6" />
              </linearGradient>
            </defs>
            <path ref={trailRef} d={flight.d} fill="none" stroke="url(#trail)" strokeWidth="1.5" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 6px rgb(127 217 204 / 0.8))" }} />
          </svg>
          <div
            ref={flyerRef}
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 z-20"
            style={{ offsetPath: `path("${flight.d}")`, offsetRotate: "0deg", offsetAnchor: "50% 50%", willChange: "offset-distance, transform" }}
          >
            <Bird mood={mood} size={120} track={false} />
          </div>
        </>
      )}

      <div ref={perchRef} className={cn("relative transition-opacity duration-200", flight && "opacity-0")}>
        <Bird mood={mood} size={232} perch />
      </div>

      <h1 className="mt-4 max-w-3xl text-center text-[clamp(2.4rem,6vw,4.6rem)] font-medium leading-[1.02] tracking-[-0.045em]">
        Say what to build.
        <br />
        <span className="text-muted-foreground">The flock builds it.</span>
      </h1>
      <p className="mt-5 max-w-xl text-center text-[17px] leading-relaxed text-muted-foreground">
        Corvane hands each part of your project to the AI that&apos;s best at it, from Figma and Lovable to Claude Code,
        and keeps them talking until it&apos;s built, tested and ready.
      </p>

      <div className="mt-10 w-full max-w-2xl" onInput={onTyping}>
        <PromptBar template={template} onLaunch={launch} launching={launching} />
      </div>
    </div>
    </div>
  );
}
