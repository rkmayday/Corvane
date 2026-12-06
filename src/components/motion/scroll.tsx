"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Scroll-scrubbed motion, after atlasmotion.com: everything here is tied to where the element sits in the viewport,
 * not to a timer, so it moves exactly as fast as you scroll and runs backwards when you scroll back.
 *
 * One shared listener and rAF loop drive every registered element; each writes only transform and opacity.
 * With prefers-reduced-motion everything renders in its final state.
 *
 * - <Parallax speed>: drifts against the scroll (layers at different depths).
 * - <RiseIn>: rises, scales and fades in as it enters; `index` staggers a row.
 * - <LineWipe lines>: headline lines rise out of a mask one after another as they enter.
 * - <ScrollWords text>: copy brightens word by word as you read down.
 * - <Marquee text>: a giant line of type that slides sideways with the scroll.
 */

type Updater = (p: number, rect: DOMRect, vh: number) => void;
const registry = new Map<Element, Updater>();
let raf = 0;
let listening = false;

function tick() {
  raf = 0;
  const vh = window.innerHeight;
  registry.forEach((fn, el) => {
    const r = el.getBoundingClientRect();
    if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) return;
    // 0 when the element's top meets the bottom of the screen, 1 when its bottom leaves the top.
    const p = (vh - r.top) / (vh + r.height);
    fn(Math.min(1, Math.max(0, p)), r, vh);
  });
}
function schedule() {
  if (!raf) raf = requestAnimationFrame(tick);
}
function register(el: Element, fn: Updater) {
  registry.set(el, fn);
  if (!listening) {
    listening = true;
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
  }
  schedule();
  return () => {
    registry.delete(el);
  };
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

function useReduced() {
  const [r, setR] = React.useState(false);
  React.useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setR(m.matches);
    const on = () => setR(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return r;
}

function useScrub<T extends HTMLElement>(fn: Updater, deps: React.DependencyList = []) {
  const ref = React.useRef<T>(null);
  const reduced = useReduced();
  React.useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    // React detaches the ref before this effect's cleanup runs; skip frames that land in between (page changes).
    return register(el, (p, r, vh) => {
      if (ref.current) fn(p, r, vh);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, ...deps]);
  return ref;
}

export function Parallax({ speed = 0.12, className, children }: { speed?: number; className?: string; children: React.ReactNode }) {
  const ref = useScrub<HTMLDivElement>((p, _r, vh) => {
    ref.current!.style.transform = `translate3d(0, ${((0.5 - p) * speed * vh).toFixed(1)}px, 0)`;
  });
  return (
    <div ref={ref} className={cn("will-change-transform", className)}>
      {children}
    </div>
  );
}

export function RiseIn({ index = 0, className, children, from = 56 }: { index?: number; className?: string; children: React.ReactNode; from?: number }) {
  const ref = useScrub<HTMLDivElement>((p) => {
    const t = ease((p - 0.04 - index * 0.035) / 0.24);
    const el = ref.current!;
    el.style.opacity = (0.001 + t * 0.999).toFixed(3);
    el.style.transform = `translate3d(0, ${((1 - t) * from).toFixed(1)}px, 0) scale(${(0.965 + 0.035 * t).toFixed(4)})`;
  }, [index]);
  return (
    <div ref={ref} className={cn("will-change-transform", className)}>
      {children}
    </div>
  );
}

export function LineWipe({ lines, className, as: Tag = "h2", indent = [] }: { lines: string[]; className?: string; as?: "h1" | "h2" | "h3"; indent?: string[] }) {
  const ref = useScrub<HTMLHeadingElement>((p) => {
    ref.current!.querySelectorAll<HTMLElement>("[data-wipe]").forEach((el, i) => {
      const t = ease((p - 0.06 - i * 0.05) / 0.22);
      el.style.transform = `translate3d(0, ${((1 - t) * 108).toFixed(2)}%, 0)`;
    });
  }, [lines.join("|")]);
  return (
    <Tag ref={ref} aria-label={lines.join(" ")} className={className}>
      {lines.map((l, i) => (
        <span key={i} aria-hidden className="block overflow-hidden pb-[0.07em]" style={{ paddingLeft: indent[i] ?? 0 }}>
          <span data-wipe className="block will-change-transform">
            {l}
          </span>
        </span>
      ))}
    </Tag>
  );
}

export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const ref = useScrub<HTMLParagraphElement>((p) => {
    const words = ref.current!.querySelectorAll<HTMLElement>("[data-w]");
    words.forEach((w, i) => {
      const t = clamp01(((p - 0.12) / 0.4 - i / words.length) * 4);
      w.style.opacity = (0.45 + 0.55 * t).toFixed(3);
    });
  }, [text]);
  return (
    <p ref={ref} className={className}>
      {text.split(" ").map((w, i) => (
        <span key={i} data-w>
          {w}{" "}
        </span>
      ))}
    </p>
  );
}

export function Marquee({ text, speed = 0.6, className, outline = false }: { text: string; speed?: number; className?: string; outline?: boolean }) {
  const ref = useScrub<HTMLDivElement>((p, r) => {
    const inner = ref.current!.firstElementChild as HTMLElement;
    const span = inner.scrollWidth - r.width;
    // Positive speed slides left; negative starts shifted and slides right, so neither end ever shows a gap.
    const x = speed >= 0 ? -p * span * speed : -span * -speed * (1 - p);
    inner.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
  });
  return (
    <div ref={ref} aria-hidden className={cn("overflow-hidden", className)}>
      <div
        className="w-max whitespace-nowrap font-semibold uppercase leading-none tracking-[-0.045em] will-change-transform"
        style={outline ? { color: "transparent", WebkitTextStroke: "1px rgb(243 239 230 / 0.35)" } : { color: "#f3efe6" }}
      >
        {text} {text}
      </div>
    </div>
  );
}

/** A bar that fills to `value` (0..1) as it scrolls into view. */
export function ScrubBar({ value, className, color = "#f3efe6" }: { value: number; className?: string; color?: string }) {
  const ref = useScrub<HTMLSpanElement>((p) => {
    const t = ease((p - 0.08) / 0.35);
    (ref.current!.firstElementChild as HTMLElement).style.transform = `scaleX(${(t * value).toFixed(4)})`;
  }, [value]);
  return (
    <span ref={ref} className={cn("relative block h-px overflow-hidden bg-white/[0.1]", className)}>
      <span className="absolute inset-0 origin-left" style={{ background: color, transform: "scaleX(0)" }} />
    </span>
  );
}

/** A number that counts up to `to` as it scrolls into view (formatting via prefix/suffix and padding). */
export function ScrubNumber({ to, prefix = "", suffix = "", pad = 0, className }: { to: number; prefix?: string; suffix?: string; pad?: number; className?: string }) {
  const ref = useScrub<HTMLSpanElement>((p) => {
    const t = ease((p - 0.08) / 0.32);
    ref.current!.textContent = `${prefix}${String(Math.round(t * to)).padStart(pad, "0")}${suffix}`;
  }, [to, prefix, suffix, pad]);
  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {`${prefix}${String(to).padStart(pad, "0")}${suffix}`}
    </span>
  );
}
