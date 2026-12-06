"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { X } from "lucide-react";
import { TOOLS } from "@/lib/tools";
import type { ToolId } from "@/lib/events";
import { cn } from "@/lib/utils";
import type { FrozenSea as Scene } from "./scene";

/** The nine AIs, in the order the flight passes them. Copy only: what each is for, and how it plugs in. */
const FLOCK: { tool: ToolId; role: string; best: string; connect: string; free: boolean }[] = [
  { tool: "figma", role: "Design system and screens", best: "Wireframes, components and design tokens that the builders read straight from the file.", connect: "OAuth", free: true },
  { tool: "lovable", role: "Full-stack app scaffolds", best: "Fast React and Supabase scaffolds that sync to GitHub, ready for the coders to extend.", connect: "OAuth or platform credits", free: true },
  { tool: "base44", role: "Data-backed internal apps", best: "MVPs with auth and data built in, when the brief is an internal tool.", connect: "OAuth or platform credits", free: true },
  { tool: "claude-code", role: "Repo-wide changes and tests", best: "Refactors across a whole repository, integrations, and running tests and git in a sandbox.", connect: "Your key or platform credits", free: false },
  { tool: "cursor", role: "Precise in-editor edits", best: "Small, exact changes inside files the other agents already wrote.", connect: "Your key", free: true },
  { tool: "windsurf", role: "Agentic refactors", best: "Multi-step flows with deep awareness of how the codebase fits together.", connect: "Your key", free: true },
  { tool: "openai", role: "Planning and review", best: "Turning the goal into a plan, translating briefs between tools, and second-opinion reviews.", connect: "Your key or platform credits", free: true },
  { tool: "gemini", role: "Long-context code review", best: "Reading the whole project at once to catch what file-by-file reviews miss.", connect: "Your key or platform credits", free: true },
  { tool: "oss", role: "Free-tier drafts", best: "First drafts and cheap retries on open models, so Free Only builds still move.", connect: "Platform (free) or your own host", free: true },
];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * "Fly over the flock": a pinned section where scrolling flies the camera low over a frozen sea at night, past nine
 * ice blocks with an AI frozen inside each (after igloo.inc). The block ahead lights up and gets a HUD label;
 * hovering brightens a block; clicking (or tapping) one opens what it does. Renders only while on screen.
 * Reduced motion or no WebGL: the section is skipped (the flock list above already names all nine).
 */
export function FrozenSea() {
  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const labelRef = React.useRef<HTMLDivElement>(null);
  const countRef = React.useRef<HTMLSpanElement>(null);
  const barRef = React.useRef<HTMLSpanElement>(null);
  const introRef = React.useRef<HTMLDivElement>(null);
  const [ok, setOk] = React.useState(true);
  const [open, setOpen] = React.useState<number | null>(null);
  const [labelFor, setLabelFor] = React.useState(-1);

  React.useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOk(false);
      return;
    }
    const section = sectionRef.current!;
    const canvas = canvasRef.current!;
    let scene: Scene | null = null;
    let raf = 0;
    let visible = false;
    let last = performance.now();
    let shownLabel = -1;
    let cancelled = false;

    const fit = () => scene?.resize(canvas.clientWidth, canvas.clientHeight);

    const frame = (now: number) => {
      raf = 0;
      if (!scene || !visible) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = section.getBoundingClientRect();
      const q = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
      scene.setProgress(q);
      scene.render(dt);
      if (barRef.current) barRef.current.style.transform = `scaleX(${q.toFixed(4)})`;
      if (introRef.current) {
        const k = clamp01(q / 0.06);
        introRef.current.style.opacity = (1 - k).toFixed(3);
        introRef.current.style.transform = `translate3d(0, ${(-k * 40).toFixed(1)}px, 0)`;
      }
      const f = scene.focused();
      if (countRef.current) countRef.current.textContent = f >= 0 ? String(f + 1).padStart(2, "0") : "--";
      if (f !== shownLabel) {
        shownLabel = f;
        setLabelFor(f);
      }
      const lab = labelRef.current;
      if (lab) {
        const pos = f >= 0 ? scene.project(f, canvas.clientWidth, canvas.clientHeight) : null;
        if (pos) {
          lab.style.opacity = "1";
          // Keep the label on screen when the block is close (its top can project above the viewport).
          const x = Math.min(canvas.clientWidth - 140, Math.max(140, pos.x));
          const y = Math.min(canvas.clientHeight - 80, Math.max(190, pos.y));
          lab.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        } else lab.style.opacity = "0";
      }
      raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf && visible) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    // three.js is loaded only when the section is near the screen.
    const io = new IntersectionObserver(
      async ([e]) => {
        visible = e.isIntersecting;
        if (visible && !scene) {
          try {
            const { createFrozenSea } = await import("./scene");
            if (cancelled) return;
            scene = createFrozenSea(
              canvas,
              FLOCK.map((f) => ({ color: TOOLS[f.tool].color, short: TOOLS[f.tool].short })),
            );
            fit();
          } catch {
            setOk(false);
            return;
          }
        }
        kick();
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(section);
    window.addEventListener("resize", fit);

    const ndc = (e: PointerEvent | MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      return [((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)] as const;
    };
    const onMove = (e: PointerEvent) => {
      if (!scene) return;
      const [x, y] = ndc(e);
      scene.setPointer(x, y);
      const hit = scene.pick(x, y);
      scene.setHovered(hit);
      canvas.style.cursor = hit >= 0 ? "pointer" : "";
    };
    const onLeave = () => {
      scene?.setHovered(-1);
      scene?.setPointer(0, 0);
    };
    const onClick = (e: MouseEvent) => {
      if (!scene) return;
      const [x, y] = ndc(e);
      const hit = scene.pick(x, y);
      if (hit >= 0) setOpen(hit);
    };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("click", onClick);

    return () => {
      cancelled = true;
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
      scene?.dispose();
    };
  }, []);

  React.useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!ok) return null;
  const cur = labelFor >= 0 ? FLOCK[labelFor] : null;
  const detail = open !== null ? FLOCK[open] : null;

  return (
    <section ref={sectionRef} aria-label="Fly over the flock: the nine AIs, frozen in ice" className="relative" style={{ height: "520svh" }}>
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden />
        <span aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(120% 90% at 50% 45%, transparent 55%, rgb(3 5 10 / 0.7) 100%)" }} />

        <div ref={introRef} className="pointer-events-none absolute inset-x-0 top-[16svh] mx-auto max-w-6xl px-4 md:px-6">
          <p className="eyebrow">Nine AIs, frozen in ice</p>
          <h2 className="mt-5 text-[clamp(2.8rem,7vw,6.4rem)] font-semibold uppercase leading-[0.9] tracking-[-0.05em] text-[#f3efe6]">
            Fly over
            <span className="block font-[family-name:var(--font-display)] font-normal normal-case italic tracking-[-0.02em] text-[#f3efe6]/90">the flock.</span>
          </h2>
          <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-[#f3efe6]/65 md:ml-[38%]">Scroll to glide across the sea. Click any block to see what that AI does for your build.</p>
        </div>

        {/* HUD label pinned to the block ahead. */}
        <div ref={labelRef} aria-hidden className="pointer-events-none absolute left-0 top-0 opacity-0 transition-opacity duration-300 will-change-transform">
          {cur && (
            <div className="-translate-x-1/2 -translate-y-full pb-3">
              <div className="flex flex-col items-center gap-1 text-center">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#f3efe6]/55">
                  {String(labelFor + 1).padStart(2, "0")} / {TOOLS[cur.tool].kind}
                </span>
                <span className="font-[family-name:var(--font-display)] text-3xl italic leading-none text-[#f3efe6]">{TOOLS[cur.tool].label}</span>
                <span className="font-mono text-[10px] uppercase tracking-[0.18em]" style={{ color: TOOLS[cur.tool].color }}>
                  Click to explore
                </span>
                <span className="mt-1 h-6 w-px bg-[#f3efe6]/40" />
              </div>
            </div>
          )}
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-20 mx-auto flex max-w-6xl md:bottom-6 items-center gap-4 px-4 md:px-6">
          <span className="font-mono text-xs tabular-nums text-[#f3efe6]/80">
            <span ref={countRef}>--</span> / 09
          </span>
          <span className="relative h-px flex-1 overflow-hidden bg-white/[0.12]">
            <span ref={barRef} className="absolute inset-0 origin-left bg-[#f3efe6]/60" style={{ transform: "scaleX(0)" }} />
          </span>
          <span className="eyebrow">The flock</span>
        </div>
      </div>

      {detail &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={TOOLS[detail.tool].label}
            data-lenis-prevent
            className="fixed inset-0 z-[60] flex items-end justify-center overflow-y-auto overscroll-contain bg-[#03050a]/70 p-4 backdrop-blur-md md:items-center"
            onClick={(e) => e.target === e.currentTarget && setOpen(null)}
          >
            <div className="frost-panel relative w-full max-w-3xl overflow-hidden rounded-[26px] border border-white/10 bg-[#070b12]/90 p-8 md:p-12">
              <span aria-hidden className="absolute -right-24 -top-24 size-72 rounded-full opacity-25 blur-3xl" style={{ background: TOOLS[detail.tool].color }} />
              <button
                type="button"
                onClick={() => setOpen(null)}
                aria-label="Close"
                className="absolute right-5 top-5 grid size-9 place-items-center rounded-full border border-white/15 text-[#f3efe6]/70 transition-colors hover:text-[#f3efe6]"
              >
                <X className="size-4" />
              </button>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#f3efe6]/50">
                {String(open! + 1).padStart(2, "0")} / 09 · {TOOLS[detail.tool].kind}
              </p>
              <h3 className="mt-5 text-[clamp(2.6rem,6vw,4.8rem)] font-semibold uppercase leading-[0.9] tracking-[-0.05em] text-[#f3efe6]">
                {TOOLS[detail.tool].label}
              </h3>
              <p className="mt-2 font-[family-name:var(--font-display)] text-2xl italic text-[#f3efe6]/75">{detail.role}</p>
              <p className="mt-8 max-w-xl text-[17px] leading-relaxed text-[#f3efe6]/75">{detail.best}</p>
              <dl className="mt-10 grid grid-cols-2 border-t border-white/10 pt-6 md:grid-cols-3">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/45">Connects with</dt>
                  <dd className="mt-2 text-[15px] text-[#f3efe6]">{detail.connect}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/45">Free tier</dt>
                  <dd className={cn("mt-2 text-[15px]", detail.free ? "text-accent" : "text-[#f3efe6]/70")}>{detail.free ? "Yes" : "Paid only"}</dd>
                </div>
                <div className="col-span-2 mt-6 flex items-end gap-3 md:col-span-1 md:mt-0 md:justify-end">
                  <button
                    type="button"
                    onClick={() => setOpen(((open ?? 0) + 1) % FLOCK.length)}
                    className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/60 hover:text-[#f3efe6]"
                  >
                    Next →
                  </button>
                  <Link href="/integrations" className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent hover:underline">
                    All integrations
                  </Link>
                </div>
              </dl>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
