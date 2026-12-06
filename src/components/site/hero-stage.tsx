"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import type { BirdMood } from "@/components/bird/bird";
import { startRun } from "@/data/runs";
import type { ToolId } from "@/lib/events";
import type { RunRequest } from "@/lib/run-request";
import { TOOLS } from "@/lib/tools";
import { cn } from "@/lib/utils";
import { PromptBar } from "./prompt-bar";

/**
 * AI nodes around the hero, in launch-flight order. Positions are % of the stage.
 * `out` is what Corvane carries to the tool; `back` is what the tool sends home (shown in routing previews).
 */
const NODES: { tool: ToolId; x: number; y: number; out: string; back: string }[] = [
  { tool: "figma", x: 12, y: 18, out: "UI spec", back: "Design tokens" },
  { tool: "lovable", x: 6, y: 40, out: "Screen brief", back: "Repo sync" },
  { tool: "base44", x: 9, y: 62, out: "App brief", back: "Live scaffold" },
  { tool: "cursor", x: 16, y: 82, out: "Refactor task", back: "Diff" },
  { tool: "claude-code", x: 84, y: 82, out: "Code task", back: "9 diffs + tests" },
  { tool: "windsurf", x: 91, y: 62, out: "Repo task", back: "Patch" },
  { tool: "openai", x: 94, y: 40, out: "Plan to review", back: "Critique" },
  { tool: "gemini", x: 88, y: 18, out: "Failing tests", back: "Fix" },
  { tool: "oss", x: 50, y: 3, out: "Free-tier draft", back: "Draft code" },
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
 * The landing stage: the still raven mark (the header logo, scaled up), the AI constellation, and the prompt bar.
 * The mark is the start of the scroll journey (see raven-journey.tsx), which twists it into a real raven.
 * On launch the bird spreads its wings and flies a glowing route through every AI node, then the workspace opens.
 * The flight is presentation only; the run itself is started through the data seam before it begins.
 */
export function HeroStage() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const stageRef = React.useRef<HTMLDivElement>(null);
  const perchRef = React.useRef<HTMLDivElement>(null);
  const flyerRef = React.useRef<HTMLDivElement>(null);
  const trailRef = React.useRef<SVGPathElement>(null);

  const [mood, setMood] = React.useState<BirdMood>("spread");
  const [launching, setLaunching] = React.useState(false);
  const [flight, setFlight] = React.useState<{ d: string; pts: Pt[]; runId: string } | null>(null);
  const [lit, setLit] = React.useState<number>(-1);
  const [hovered, setHovered] = React.useState<ToolId | null>(null);
  // Routing preview: one messenger at a time, flying perch -> node -> perch.
  const [courier, setCourier] = React.useState<{ idx: number; d: string; dir: 1 | -1; key: number } | null>(null);
  const [packet, setPacket] = React.useState<{ text: string; leg: "out" | "back" } | null>(null);
  const [delivered, setDelivered] = React.useState<number | null>(null);
  const courierRef = React.useRef<HTMLDivElement>(null);
  const cometRef = React.useRef<SVGPathElement>(null);

  function sendCourier(idx: number) {
    if (launching || courier) return;
    const stage = stageRef.current;
    const perch = perchRef.current;
    if (!stage || !perch) return;
    const s = stage.getBoundingClientRect();
    const b = perch.getBoundingClientRect();
    const p = { x: b.left - s.left + b.width / 2, y: b.top - s.top + b.height * 0.45 };
    const n = { x: (NODES[idx].x / 100) * s.width, y: (NODES[idx].y / 100) * s.height };
    const mid = { x: (p.x + n.x) / 2, y: (p.y + n.y) / 2 };
    const d = smoothPath([p, { x: mid.x, y: mid.y - 110 }, n, { x: mid.x, y: mid.y + 70 }, p]);
    setDelivered(null);
    setCourier({ idx, d, dir: n.x >= p.x ? 1 : -1, key: Date.now() });
  }

  // Fly the messenger. Pure presentation: WAAPI on transform/offset only, cancelled on unmount.
  React.useEffect(() => {
    if (!courier) return;
    const flyer = courierRef.current;
    const comet = cometRef.current;
    const node = NODES[courier.idx];
    const timers: ReturnType<typeof setTimeout>[] = [];
    const end = () => {
      setCourier(null);
      setPacket(null);
    };
    if (!flyer || !comet || reduce) {
      setDelivered(courier.idx);
      timers.push(setTimeout(() => setDelivered(null), 2400));
      end();
      return () => timers.forEach(clearTimeout);
    }
    const duration = 2600;
    const total = comet.getTotalLength();
    const tail = Math.min(220, total * 0.25);
    comet.style.strokeDasharray = `${tail} ${total}`;
    const easing = "cubic-bezier(0.45,0,0.25,1)";
    const a1 = comet.animate([{ strokeDashoffset: tail }, { strokeDashoffset: tail - total }], { duration, easing, fill: "forwards" });
    const a2 = flyer.animate(
      [
        { offset: 0, offsetDistance: "0%", transform: `scaleX(${courier.dir})` },
        { offset: 0.47, offsetDistance: "47%", transform: `scaleX(${courier.dir})` },
        { offset: 0.53, offsetDistance: "53%", transform: `scaleX(${-courier.dir})` },
        { offset: 1, offsetDistance: "100%", transform: `scaleX(${-courier.dir})` },
      ],
      { duration, easing, fill: "forwards" },
    );
    setPacket({ text: node.out, leg: "out" });
    timers.push(setTimeout(() => {
      setDelivered(courier.idx);
      setPacket({ text: node.back, leg: "back" });
    }, duration * 0.5));
    timers.push(setTimeout(() => setDelivered(null), duration + 1600));
    a2.onfinish = end;
    timers.push(setTimeout(end, duration + 400));
    return () => {
      timers.forEach(clearTimeout);
      a1.cancel();
      a2.cancel();
    };
  }, [courier, reduce]);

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
    <div ref={stageRef} className="relative mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-6xl flex-col items-center px-4 pb-16 pt-10 md:px-6">

      {/* Routing preview messenger: comet trail + small flying bird carrying its packet. */}
      {courier && (
        <>
          <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            <path d={courier.d} fill="none" stroke="rgb(255 255 255 / 0.06)" strokeWidth="1" strokeDasharray="2 6" />
            <path
              ref={cometRef}
              d={courier.d}
              fill="none"
              stroke={TOOLS[NODES[courier.idx].tool].color}
              strokeOpacity="0.7"
              strokeWidth="1.6"
              strokeLinecap="round"
              style={{ filter: `drop-shadow(0 0 5px ${TOOLS[NODES[courier.idx].tool].color})` }}
            />
          </svg>
          <div
            key={courier.key}
            ref={courierRef}
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 z-20"
            style={{ offsetPath: `path("${courier.d}")`, offsetRotate: "0deg", offsetAnchor: "50% 50%", willChange: "offset-distance, transform" }}
          >
          </div>
        </>
      )}
      {courier && packet && (
        <p aria-live="polite" className="pointer-events-none absolute bottom-6 left-1/2 hidden -translate-x-1/2 rounded-full bg-black/50 px-3 py-1.5 font-mono text-[11px] text-muted-foreground backdrop-blur md:block">
          {packet.leg === "out" ? `Carrying ${packet.text} → ${TOOLS[NODES[courier.idx].tool].label}` : `${TOOLS[NODES[courier.idx].tool].label} → ${packet.text}`}
        </p>
      )}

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
          </div>
        </>
      )}

      {/* Where routing previews and the launch flight start from: the middle of the stage, above the headline. */}
      <div ref={perchRef} aria-hidden className={cn("relative mt-10 h-6 w-6 md:mt-16", flight && "opacity-0")} />

      {/* One image, one statement: Atlas's opening. Staggered uppercase lines, the middle one stepped right. */}
      <h1
        aria-label="Say what to build. We'll handle the rest."
        className="w-full max-w-6xl text-[clamp(2.6rem,7.2vw,7rem)] font-semibold uppercase leading-[0.9] tracking-[-0.05em] text-[#f3efe6]"
      >
        {[
          { words: ["Say", "what"], pad: "0" },
          { words: ["to", "build."], pad: "clamp(2rem,16vw,15rem)" },
          { words: ["We'll", "handle", "the", "rest."], pad: "clamp(1rem,6vw,6rem)", dim: true },
        ].map((line, li) => (
          <span key={li} aria-hidden className="block" style={{ paddingLeft: line.pad }}>
            {line.words.map((w, i) => (
              <span key={w} className={`word-rise ${line.dim ? "font-[family-name:var(--font-display)] normal-case italic tracking-[-0.02em] text-[#f3efe6]/70" : ""}`}>
                <span style={{ animationDelay: `${150 + (li * 3 + i) * 70}ms` }}>{w}</span>
              </span>
            ))}
          </span>
        ))}
      </h1>
      <p className="mt-8 max-w-md self-start text-[17px] leading-relaxed text-[#f3efe6]/80 md:ml-[38%]">
        Corvane hands each part of your project to the AI that&apos;s best at it, from Figma and Lovable to Claude Code,
        and keeps them talking until it&apos;s built, tested and ready.
      </p>

      <div className="mt-10 w-full max-w-2xl self-start md:ml-[38%]">
        <PromptBar onLaunch={launch} launching={launching} />
      </div>
      <p aria-hidden className="pointer-events-none absolute bottom-6 right-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#f3efe6]/60 md:right-6">Scroll down to explore</p>
    </div>
    </div>
  );
}
