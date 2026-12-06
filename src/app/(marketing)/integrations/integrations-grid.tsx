"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Search } from "lucide-react";
import { INTEGRATIONS, type Category, type Connection } from "@/lib/integrations";
import { pointer, startPointerTracking } from "@/design/pointer";
import { cn } from "@/lib/utils";

const CATEGORIES: ("All" | Category)[] = ["All", "App builders", "Design", "Coding agents", "Models"];
const CONNECTIONS: ("Any" | Connection)[] = ["Any", "OAuth", "BYOK", "Platform credits"];

/** The photograph that floats beside the cursor while a row is hovered (visual only, so it lives here). */
const PHOTO: Record<string, string> = {
  "Claude Code": "/arctic/ice-shards.jpg",
  Lovable: "/arctic/aurora-lake.jpg",
  Base44: "/arctic/igloo.jpg",
  Figma: "/arctic/frost-c.jpg",
  ChatGPT: "/arctic/healy.jpg",
  Gemini: "/arctic/sea-aurora.jpg",
  Cursor: "/arctic/cave-vatna.jpg",
  Windsurf: "/arctic/greenland.jpg",
};

/**
 * The integrations as an editorial index, after the project lists on atlasmotion.com: one large row per tool,
 * filters set as a single line of type. Hovering a row brings up that tool's photograph, which trails the cursor
 * (rAF, written straight to the DOM). Touch screens and reduced motion get the rows without the photograph.
 */
export function IntegrationsGrid() {
  const reduce = useReducedMotion();
  const [category, setCategory] = React.useState<(typeof CATEGORIES)[number]>("All");
  const [connection, setConnection] = React.useState<(typeof CONNECTIONS)[number]>("Any");
  const [freeOnly, setFreeOnly] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const previewRef = React.useRef<HTMLDivElement>(null);
  const hovered = React.useRef<string | null>(null);
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const items = INTEGRATIONS.filter(
    (i) =>
      (category === "All" || i.category === category) &&
      (connection === "Any" || i.connections.includes(connection)) &&
      (!freeOnly || i.freeTier) &&
      (!query.trim() || `${i.name} ${i.bestAt}`.toLowerCase().includes(query.trim().toLowerCase())),
  );

  React.useEffect(() => {
    const el = previewRef.current;
    if (reduce || !el || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    startPointerTracking();
    let raf = 0;
    let x = pointer.x;
    let y = pointer.y;
    let shown = 0;
    const loop = () => {
      const on = hovered.current ? 1 : 0;
      x += (pointer.x - x) * 0.14;
      y += (pointer.y - y) * 0.14;
      shown += (on - shown) * 0.16;
      el.style.opacity = shown.toFixed(3);
      el.style.transform = `translate3d(${(x + 28).toFixed(1)}px, ${(y - 130).toFixed(1)}px, 0) scale(${(0.86 + 0.14 * shown).toFixed(3)}) rotate(${Math.max(-6, Math.min(6, (pointer.x - x) * 0.04)).toFixed(2)}deg)`;
      el.querySelectorAll<HTMLElement>("[data-photo]").forEach((img) => {
        img.style.opacity = img.dataset.photo === hovered.current ? "1" : "0";
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [reduce, mounted]);

  return (
    <div>
      <div className="flex flex-col gap-5 border-y border-white/[0.08] py-5">
        <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2" role="radiogroup" aria-label="Category">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              role="radio"
              aria-checked={category === c}
              onClick={() => setCategory(c)}
              className={cn(
                "text-[clamp(1.1rem,1.8vw,1.6rem)] tracking-[-0.02em] transition-colors",
                category === c ? "text-[#f3efe6]" : "text-[#f3efe6]/35 hover:text-[#f3efe6]/70",
              )}
            >
              {c}
              <sup className="ml-1 font-mono text-[10px] text-[#f3efe6]/40">
                {c === "All" ? INTEGRATIONS.length : INTEGRATIONS.filter((i) => i.category === c).length}
              </sup>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs text-muted-foreground">
          <label className="flex h-8 min-w-52 flex-1 items-center gap-2 border-b border-white/15 focus-within:border-accent">
            <Search className="size-3.5" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tools"
              aria-label="Search tools"
              className="h-full flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </label>
          <span className="font-mono uppercase tracking-[0.14em]">Connect</span>
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Connection">
            {CONNECTIONS.map((o) => (
              <button
                key={o}
                role="radio"
                aria-checked={connection === o}
                onClick={() => setConnection(o)}
                className={cn(
                  "h-7 rounded-full border px-2.5 transition-colors",
                  connection === o ? "border-[#f3efe6]/60 text-[#f3efe6]" : "border-white/10 hover:text-foreground",
                )}
              >
                {o}
              </button>
            ))}
          </div>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={freeOnly} onChange={(e) => setFreeOnly(e.target.checked)} className="size-3.5 accent-[var(--accent)]" />
            Free tier only
          </label>
        </div>
      </div>

      <motion.ol layout className="mt-2" onPointerLeave={() => (hovered.current = null)}>
        <AnimatePresence mode="popLayout" initial={false}>
          {items.map((i) => (
            <motion.li
              key={i.name}
              layout
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onPointerEnter={() => (hovered.current = i.name)}
              className="group grid grid-cols-[2.5rem_minmax(0,1fr)] items-baseline gap-x-4 gap-y-3 border-b border-white/[0.08] py-7 md:grid-cols-[3rem_minmax(0,1.15fr)_minmax(0,1fr)_auto] md:gap-x-8"
            >
              <span className="font-mono text-[11px] text-[#f3efe6]/40">{String(INTEGRATIONS.indexOf(i) + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="text-[clamp(2rem,4.4vw,3.8rem)] font-semibold leading-[0.95] tracking-[-0.045em] text-[#f3efe6] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-3">
                  {i.name}
                </h3>
                <p className="mt-2 font-[family-name:var(--font-display)] text-lg italic text-[#f3efe6]/55">{i.category}</p>
              </div>
              <div className="col-start-2 md:col-start-auto">
                <p className="max-w-sm text-[15px] leading-snug text-[#f3efe6]/70">{i.bestAt}</p>
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {i.connections.map((c) => (
                    <li key={c} className="rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.1em] text-[#f3efe6]/70">
                      {c}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="col-start-2 flex items-center gap-3 md:col-start-auto md:flex-col md:items-end">
                <span className={cn("font-mono text-[10px] uppercase tracking-[0.14em]", i.status === "First adapter" ? "text-accent" : "text-[#f3efe6]/40")}>
                  {i.status}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#f3efe6]/55">{i.freeTier ? "Free tier" : "Paid only"}</span>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ol>
      {items.length === 0 && <p className="mt-10 text-center text-sm text-muted-foreground">No tools match those filters.</p>}

      {!reduce &&
        mounted &&
        // Portalled to <body>: the page-enter wrapper keeps a transform, which would pin `fixed` to it instead.
        createPortal(
        <div
          ref={previewRef}
          aria-hidden
          className="pointer-events-none fixed left-0 top-0 z-30 hidden h-[220px] w-[320px] overflow-hidden rounded-[14px] opacity-0 shadow-[0_40px_90px_-30px_rgb(0_0_0/0.9)] will-change-transform [@media(hover:hover)_and_(pointer:fine)]:block"
        >
          {INTEGRATIONS.map((i) => (
            // eslint-disable-next-line @next/next/no-img-element -- crossfaded by the rAF loop
            <img
              key={i.name}
              data-photo={i.name}
              src={PHOTO[i.name] ?? "/arctic/frost-a.jpg"}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300"
            />
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}
