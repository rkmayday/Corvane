"use client";

import * as React from "react";
import { Bird, type BirdMood } from "@/components/bird/bird";
import { cn } from "@/lib/utils";

const MOODS: { id: BirdMood; label: string; note: string }[] = [
  { id: "idle", label: "Idle", note: "Breathes, ruffles, blinks, follows your cursor" },
  { id: "planning", label: "Planning", note: "Tilts its head, eyes up" },
  { id: "negotiating", label: "Negotiating", note: "Rapid wing flutter while talking to other AIs" },
  { id: "alert", label: "Caught a bug", note: "Sharp jolt, hackles up, amber eye" },
  { id: "perched", label: "Passed", note: "Calm, slow breath, eyes half closed" },
  { id: "spread", label: "Take-off", note: "Wings fanned and held" },
  { id: "flying", label: "Flying", note: "Full wingbeats, legs tucked" },
];

/** Design lab for the bird: every mood, side by side and one at a time. Not linked from the site. */
export default function BirdLab() {
  const [mood, setMood] = React.useState<BirdMood>("idle");
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 md:px-6">
      <p className="eyebrow">Design lab</p>
      <h1 className="mt-2 text-4xl font-semibold">The Corvane bird</h1>
      <div className="mt-10 grid items-center gap-10 md:grid-cols-[1fr_260px]">
        <div className="glass lit flex min-h-96 items-center justify-center rounded-3xl">
          <Bird mood={mood} size={340} perch={mood !== "flying" && mood !== "spread"} />
        </div>
        <ul className="space-y-1.5">
          {MOODS.map((m) => (
            <li key={m.id}>
              <button
                onClick={() => setMood(m.id)}
                className={cn("w-full rounded-xl px-4 py-2.5 text-left transition-colors", mood === m.id ? "glass" : "hover:bg-white/[0.03]")}
              >
                <span className="text-sm font-medium">{m.label}</span>
                <span className="block text-xs text-muted-foreground">{m.note}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
