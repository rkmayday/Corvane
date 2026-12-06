"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { RavenPerch3D } from "@/components/raven/raven-perch-3d";
import type { TurnView } from "@/lib/run-state";
import { TOOLS } from "@/lib/tools";

type Flight = { key: string; d: string; dir: 1 | -1; color: string; label: string };

const DURATION = 1100;

/** First meaningful line of a prompt or reply, short enough for a tag. */
function tag(text: string) {
  const line = text.split("\n").find((l) => l.trim().length > 0)?.trim() ?? "";
  const clean = line.replace(/^[✓✗•\-\s]+/, "");
  return clean.length > 30 ? `${clean.slice(0, 28).trimEnd()}…` : clean;
}

function centre(el: Element) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, visible: r.bottom > 0 && r.top < window.innerHeight && r.width > 0 };
}

/**
 * Workspace messengers. When Corvane sends a turn, a small bird flies from the main bird ([data-flight-origin]) to
 * that AI's chip ([data-flight-target="<tool>"]) carrying a tag of the work; when the reply lands, it flies home with
 * the result. Purely presentational and decoupled from the stream:
 * - it only reads the latest turn and never blocks or delays state,
 * - at most one flight at a time; turns that arrive mid-flight are skipped, not queued, so nothing piles up,
 * - nothing flies during replay, in hidden tabs, or with reduced motion,
 * - animations are WAAPI on transform/offset-distance, cancelled on unmount.
 */
export function MessengerLayer({ turns, enabled }: { turns: TurnView[]; enabled: boolean }) {
  const reduce = useReducedMotion();
  const [flight, setFlight] = React.useState<Flight | null>(null);
  const busy = React.useRef(false);
  const handled = React.useRef(new Set<string>());
  const flyerRef = React.useRef<HTMLDivElement>(null);
  const trailRef = React.useRef<SVGPathElement>(null);

  const last = turns[turns.length - 1];
  const phase = last ? (last.response === undefined ? "out" : "back") : null;
  const eventKey = last && phase ? `${last.key}:${phase}` : null;

  React.useEffect(() => {
    if (!enabled || reduce || !last || !phase || !eventKey) return;
    if (handled.current.has(eventKey)) return;
    handled.current.add(eventKey);
    if (busy.current || document.visibilityState !== "visible") return;

    const origin = document.querySelector("[data-flight-origin]");
    const target = document.querySelector(`[data-flight-target="${last.tool}"]`);
    if (!origin || !target) return;
    const a = centre(origin);
    const b = centre(target);
    if (!a.visible || !b.visible) return;

    const [from, to] = phase === "out" ? [a, b] : [b, a];
    const lift = Math.min(160, Math.abs(to.x - from.x) * 0.35 + 50);
    const mx = (from.x + to.x) / 2;
    const my = Math.min(from.y, to.y) - lift;
    const d = `M${from.x.toFixed(1)} ${from.y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
    busy.current = true;
    setFlight({
      key: eventKey,
      d,
      dir: to.x >= from.x ? 1 : -1,
      color: TOOLS[last.tool].color,
      label: phase === "out" ? tag(last.prompt) : `${tag(last.response ?? "")} ↩`,
    });
  }, [eventKey, enabled, reduce, last, phase]);

  React.useEffect(() => {
    if (!flight) return;
    const flyer = flyerRef.current;
    const trail = trailRef.current;
    const done = () => {
      busy.current = false;
      setFlight(null);
    };
    if (!flyer || !trail) {
      done();
      return;
    }
    const total = trail.getTotalLength();
    const tail = Math.min(140, total * 0.35);
    trail.style.strokeDasharray = `${tail} ${total + tail}`;
    const easing = "cubic-bezier(0.4,0,0.2,1)";
    const a1 = trail.animate([{ strokeDashoffset: tail, opacity: 1 }, { strokeDashoffset: -total, opacity: 0.2 }], { duration: DURATION, easing, fill: "forwards" });
    const a2 = flyer.animate(
      [
        { offsetDistance: "0%", opacity: 0, transform: `scaleX(${flight.dir}) scale(0.6)` },
        { offsetDistance: "12%", opacity: 1, transform: `scaleX(${flight.dir}) scale(1)`, offset: 0.12 },
        { offsetDistance: "88%", opacity: 1, transform: `scaleX(${flight.dir}) scale(1)`, offset: 0.88 },
        { offsetDistance: "100%", opacity: 0, transform: `scaleX(${flight.dir}) scale(0.6)` },
      ],
      { duration: DURATION, easing, fill: "forwards" },
    );
    a2.onfinish = done;
    const failsafe = setTimeout(done, DURATION + 400);
    return () => {
      clearTimeout(failsafe);
      a1.cancel();
      a2.cancel();
      busy.current = false;
    };
  }, [flight]);

  if (!flight) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40">
      <svg className="absolute inset-0 h-full w-full overflow-visible">
        <path
          ref={trailRef}
          d={flight.d}
          fill="none"
          stroke={flight.color}
          strokeOpacity="0.75"
          strokeWidth="1.5"
          strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 4px ${flight.color})` }}
        />
      </svg>
      <div
        key={flight.key}
        ref={flyerRef}
        className="absolute left-0 top-0"
        style={{ offsetPath: `path("${flight.d}")`, offsetRotate: "0deg", offsetAnchor: "50% 50%", opacity: 0, willChange: "offset-distance, transform, opacity" }}
      >
        <RavenPerch3D mood="flying" size={80} bare />
        {flight.label && (
          <span
            className="absolute left-1/2 top-full mt-0.5 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/70 px-2 py-0.5 font-mono text-[10px] text-foreground/90 ring-1 ring-white/10 backdrop-blur"
            style={{ transform: `translateX(-50%) scaleX(${flight.dir})` }}
          >
            {flight.label}
          </span>
        )}
      </div>
    </div>
  );
}
