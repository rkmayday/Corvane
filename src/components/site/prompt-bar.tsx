"use client";

import * as React from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { ArrowUp, Loader2 } from "lucide-react";
import { GOAL_MAX, GOAL_MIN, MODES, RunRequestSchema, type Mode, type RunRequest } from "@/lib/run-request";
import { loadPreferences } from "@/lib/preferences";
import type { Template } from "@/lib/templates";
import { cn } from "@/lib/utils";

/**
 * The magnetic prompt bar. Pure input: it validates and hands a RunRequest to `onLaunch`; it doesn't know
 * what happens next. The whole bar drifts a few pixels toward the pointer and its edge lights where you aim.
 */
export function PromptBar({
  template,
  onLaunch,
  launching,
}: {
  template?: Template;
  onLaunch: (req: RunRequest) => void;
  launching: boolean;
}) {
  const ref = React.useRef<HTMLFormElement>(null);
  const textRef = React.useRef<HTMLTextAreaElement>(null);
  const reduce = useReducedMotion();

  const [goal, setGoal] = React.useState(template?.goal ?? "");
  const [mode, setMode] = React.useState<Mode>(template?.mode ?? "hybrid");
  const [cap, setCap] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const p = loadPreferences();
    if (!template) setMode(p.mode);
    const b = Number(p.budget);
    if (Number.isFinite(b) && b > 0) setCap(Math.min(100, Math.round(b)));
  }, [template]);

  React.useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [goal]);

  // Magnetism: spring the bar toward the pointer, a little. Edge light follows the pointer inside the bar.
  const mx = useSpring(0, { stiffness: 160, damping: 18, mass: 0.6 });
  const my = useSpring(0, { stiffness: 160, damping: 18, mass: 0.6 });
  const lx = useMotionValue(-999);
  const ly = useMotionValue(-999);
  const edge = useMotionTemplate`radial-gradient(18rem circle at ${lx}px ${ly}px, rgb(255 255 255 / 0.5), transparent 60%)`;

  function onMove(e: React.PointerEvent) {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    lx.set(e.clientX - r.left);
    ly.set(e.clientY - r.top);
    if (reduce) return;
    mx.set(((e.clientX - (r.left + r.width / 2)) / r.width) * 10);
    my.set(((e.clientY - (r.top + r.height / 2)) / r.height) * 6);
  }

  function submit() {
    setError(null);
    const parsed = RunRequestSchema.safeParse({ goal, stack: template?.stack ?? [], mode, budgetUsd: cap > 0 ? cap : null });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check the goal and try again.");
      textRef.current?.focus();
      return;
    }
    onLaunch(parsed.data);
  }

  const ready = goal.trim().length >= GOAL_MIN && !launching;

  return (
    <div className="w-full">
      <motion.form
        ref={ref}
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        onPointerMove={onMove}
        onPointerLeave={() => {
          mx.set(0);
          my.set(0);
          lx.set(-999);
          ly.set(-999);
        }}
        style={{ x: mx, y: my }}
        animate={launching ? { opacity: 0, scale: 0.97, filter: "blur(4px)" } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="group relative rounded-[22px] p-px"
      >
        <span aria-hidden className="absolute inset-0 rounded-[22px] bg-white/[0.09]" />
        <motion.span aria-hidden className="absolute inset-0 rounded-[22px] opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-70" style={{ background: edge }} />
        <div className="glass relative rounded-[21px] !border-0 bg-[#0b0c0f]/80">
          <label htmlFor="goal" className="sr-only">
            What should Corvane build?
          </label>
          <textarea
            id="goal"
            ref={textRef}
            rows={1}
            value={goal}
            onChange={(e) => setGoal(e.target.value.slice(0, GOAL_MAX))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="Describe what to build…"
            className="block w-full resize-none bg-transparent px-6 pb-3 pt-5 text-[17px] leading-relaxed tracking-[-0.01em] outline-none placeholder:text-muted-foreground/70"
          />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 px-4 pb-4 pt-1">
            <ModeToggle value={mode} onChange={setMode} />
            <CapSlider value={cap} onChange={setCap} />
            <button
              type="submit"
              disabled={!ready}
              aria-label="Launch"
              className="ml-auto grid size-11 place-items-center rounded-full bg-[linear-gradient(180deg,#f4f6f9,#b9bfc8)] text-[#0b0c0e] shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_8px_20px_-10px_rgb(0_0_0/0.9)] transition-[opacity,transform] duration-150 enabled:hover:scale-105 enabled:active:scale-95 disabled:opacity-30"
            >
              {launching ? <Loader2 className="size-5 animate-spin" /> : <ArrowUp className="size-5" />}
            </button>
          </div>
        </div>
      </motion.form>
      <p className={cn("mt-3 h-4 text-center text-xs", error ? "text-danger" : "text-muted-foreground/70")} role={error ? "alert" : undefined}>
        {error ?? "Enter to launch · Shift+Enter for a new line"}
      </p>
    </div>
  );
}

function ModeToggle({ value, onChange }: { value: Mode; onChange: (m: Mode) => void }) {
  return (
    <div role="radiogroup" aria-label="AI mode" className="relative flex rounded-full bg-white/[0.04] p-1">
      {MODES.map((m) => {
        const on = m.id === value;
        return (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={on}
            title={m.blurb}
            onClick={() => onChange(m.id)}
            className={cn("relative rounded-full px-3.5 py-1.5 text-[13px] transition-colors", on ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {on && (
              <motion.span
                layoutId="mode-pill"
                className="absolute inset-0 rounded-full bg-white/[0.09] shadow-[inset_0_1px_0_rgb(255_255_255/0.08)]"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative">{m.id === "free" ? "Free" : m.id === "hybrid" ? "Hybrid" : "Paid"}</span>
          </button>
        );
      })}
    </div>
  );
}

function CapSlider({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const pct = value;
  return (
    <label className="flex min-w-52 flex-1 items-center gap-3 text-[13px] text-muted-foreground sm:max-w-72">
      <span className="shrink-0">Hard cap</span>
      <span className="relative flex h-6 flex-1 items-center">
        <span aria-hidden className="absolute inset-x-0 h-[3px] rounded-full bg-white/[0.08]" />
        <span aria-hidden className="absolute left-0 h-[3px] rounded-full bg-[linear-gradient(90deg,#8a909b,#eef1f5)]" style={{ width: `${pct}%` }} />
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label="Hard budget cap in US dollars"
          aria-valuetext={value ? `$${value}` : "No cap"}
          className="cap-range relative w-full cursor-pointer appearance-none bg-transparent"
        />
      </span>
      <span className="w-14 shrink-0 text-right font-mono tabular-nums text-foreground">{value ? `$${value}` : "No cap"}</span>
    </label>
  );
}
