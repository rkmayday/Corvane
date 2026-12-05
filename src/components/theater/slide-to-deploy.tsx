"use client";

import * as React from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import { ChevronsRight, Rocket } from "lucide-react";
import type { ApprovalView } from "@/lib/run-state";

const TRACK_PADDING = 4;
const KNOB = 44;

/**
 * Tactile production gate: drag the knob all the way to publish. A tap or a short drag can't launch by accident.
 * Keyboard: focus the knob and press Enter or the right arrow twice.
 */
export function SlideToDeploy({
  approval,
  onAnswer,
}: {
  approval: ApprovalView;
  onAnswer: (approved: boolean) => Promise<void>;
}) {
  const trackRef = React.useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [max, setMax] = React.useState(240);
  const [done, setDone] = React.useState(false);
  const [keySteps, setKeySteps] = React.useState(0);
  const fill = useTransform(x, (v) => `${v + KNOB + TRACK_PADDING}px`);
  const hintOpacity = useTransform(x, [0, max * 0.5], [1, 0]);

  React.useEffect(() => {
    const measure = () => trackRef.current && setMax(trackRef.current.clientWidth - KNOB - TRACK_PADDING * 2);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  async function launch() {
    if (done) return;
    setDone(true);
    animate(x, max, { type: "spring", stiffness: 300, damping: 30 });
    await onAnswer(true);
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-accent/40 bg-accent-soft p-4 shadow-[0_20px_60px_-30px_var(--accent)]"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent/20 text-accent">
          <Rocket className="size-4" />
        </span>
        <div>
          <p className="text-sm font-medium">{approval.title}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{approval.detail}</p>
        </div>
      </div>

      <div
        ref={trackRef}
        className="relative mt-4 h-[52px] overflow-hidden rounded-full border border-border bg-background"
        style={{ padding: TRACK_PADDING }}
      >
        <motion.div className="absolute inset-y-0 left-0 rounded-full bg-accent/25" style={{ width: fill }} />
        <motion.span
          style={{ opacity: hintOpacity }}
          className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-muted-foreground"
        >
          {done ? "Deploying…" : "Slide to deploy"}
        </motion.span>
        <motion.button
          type="button"
          aria-label="Slide to deploy. Press Enter or the right arrow twice to deploy from the keyboard."
          drag={done ? false : "x"}
          dragConstraints={{ left: 0, right: max }}
          dragElastic={0.02}
          dragMomentum={false}
          style={{ x, width: KNOB, height: KNOB }}
          onDragEnd={() => {
            if (x.get() > max * 0.92) void launch();
            else animate(x, 0, { type: "spring", stiffness: 400, damping: 30 });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === "ArrowRight") {
              e.preventDefault();
              const next = keySteps + 1;
              setKeySteps(next);
              animate(x, (max * next) / 2, { type: "spring", stiffness: 300, damping: 30 });
              if (next >= 2) void launch();
            }
            if (e.key === "ArrowLeft" || e.key === "Escape") {
              setKeySteps(0);
              animate(x, 0);
            }
          }}
          className="relative z-10 grid cursor-grab place-items-center rounded-full bg-accent text-accent-foreground shadow-lg active:cursor-grabbing"
        >
          <ChevronsRight className="size-5" />
        </motion.button>
      </div>
      {!done && (
        <button
          type="button"
          onClick={() => void onAnswer(false)}
          className="mt-3 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Don&apos;t deploy, just keep the repo and ZIP
        </button>
      )}
    </motion.div>
  );
}
