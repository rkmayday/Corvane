"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/** An illustrative Max Paid run, step by step (matches the ≈ $6 on How it works). Not a quote. */
const STEPS = [
  { name: "Plan", cost: 0.2 },
  { name: "Design", cost: 0.6 },
  { name: "Scaffold", cost: 1.1 },
  { name: "Build", cost: 2.4 },
  { name: "Test", cost: 0.9 },
  { name: "Review", cost: 0.5 },
  { name: "Ship", cost: 0.3 },
];
const TOTAL = STEPS.reduce((s, x) => s + x.cost, 0);

/**
 * Drag the cap and watch the run: steps that fit run, the first that would cross the cap stops and asks, and
 * anything after waits. Shows the promise ("never past your cap") as a thing you can touch rather than a sentence.
 */
export function CapDemo() {
  const [cap, setCap] = React.useState(4);
  let spent = 0;
  let stopped = false;
  const rows = STEPS.map((s) => {
    const start = spent;
    const fits = !stopped && start + s.cost <= cap + 1e-9;
    const state: "runs" | "asks" | "waits" = fits ? "runs" : stopped ? "waits" : "asks";
    if (fits) spent += s.cost;
    else stopped = true;
    return { ...s, start, state };
  });

  return (
    <div className="grid gap-10 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-16">
      <div>
        <p className="eyebrow">Try it</p>
        <h2 className="mt-4 text-[clamp(2.4rem,5vw,4.4rem)] font-semibold uppercase leading-[0.92] tracking-[-0.045em] text-[#f3efe6]">
          Set a cap.
          <span className="block font-[family-name:var(--font-display)] font-normal normal-case italic tracking-[-0.01em] text-[#f3efe6]/80">Watch it hold.</span>
        </h2>
        <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-[#f3efe6]/65">
          Drag the cap. Steps that fit run; the first one that would cross it stops and asks you. Nothing after it
          spends a cent until you say so.
        </p>
        <label className="mt-10 block">
          <span className="flex items-baseline justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#f3efe6]/55">Budget cap</span>
            <span className="text-5xl font-semibold tabular-nums tracking-[-0.04em] text-[#f3efe6]">${cap.toFixed(2)}</span>
          </span>
          <input
            type="range"
            min={0.5}
            max={7}
            step={0.1}
            value={cap}
            onChange={(e) => setCap(Number(e.target.value))}
            aria-label="Budget cap in dollars"
            className="cap-range mt-4 w-full"
          />
        </label>
        <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#f3efe6]/40">
          Illustrative Max Paid run · ≈ ${TOTAL.toFixed(2)} in all
        </p>
      </div>

      <ol className="border-t border-white/[0.08]">
        {rows.map((r, i) => (
          <li key={r.name} className="grid grid-cols-[2rem_6rem_minmax(0,1fr)_4.5rem] items-center gap-4 border-b border-white/[0.08] py-4">
            <span className="font-mono text-[11px] text-[#f3efe6]/40">{String(i + 1).padStart(2, "0")}</span>
            <span className={cn("text-lg tracking-[-0.02em] transition-colors duration-300", r.state === "runs" ? "text-[#f3efe6]" : "text-[#f3efe6]/35")}>{r.name}</span>
            <span className="relative h-2 overflow-hidden rounded-full bg-white/[0.06]">
              <span
                className={cn(
                  "absolute inset-y-0 left-0 origin-left rounded-full transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  r.state === "runs" ? "bg-[#f3efe6]/85" : r.state === "asks" ? "bg-accent" : "bg-white/20",
                )}
                style={{ width: "100%", transform: `translateX(${((r.start / TOTAL) * 100).toFixed(2)}%) scaleX(${(r.cost / TOTAL).toFixed(4)})` }}
              />
            </span>
            <span className="text-right">
              <span className="block text-sm tabular-nums text-[#f3efe6]/80">${r.cost.toFixed(2)}</span>
              <span
                className={cn(
                  "block font-mono text-[9px] uppercase tracking-[0.14em]",
                  r.state === "runs" ? "text-[#f3efe6]/45" : r.state === "asks" ? "text-accent" : "text-[#f3efe6]/30",
                )}
              >
                {r.state === "runs" ? "Runs" : r.state === "asks" ? "Asks you" : "Waits"}
              </span>
            </span>
          </li>
        ))}
        <li className="flex items-baseline justify-between py-5">
          <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#f3efe6]/55">Spent before asking</span>
          <span className="text-3xl font-semibold tabular-nums tracking-[-0.04em] text-[#f3efe6]">${spent.toFixed(2)}</span>
        </li>
      </ol>
    </div>
  );
}
