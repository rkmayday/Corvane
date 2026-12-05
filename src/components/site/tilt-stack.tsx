"use client";

import * as React from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { TOOLS } from "@/lib/tools";

/**
 * 3D perspective "Agent-to-Agent" card stack. Cursor position tilts the glass panel; layers sit at different
 * depths (translateZ) so prompt bubbles, terminal logs and the UI preview separate with parallax.
 */
export function TiltStack() {
  const ref = React.useRef<HTMLDivElement>(null);
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rx = useSpring(useTransform(py, [0, 1], [10, -10]), { stiffness: 150, damping: 18 });
  const ry = useSpring(useTransform(px, [0, 1], [-14, 14]), { stiffness: 150, damping: 18 });
  const glareX = useTransform(px, [0, 1], ["0%", "100%"]);
  const glareY = useTransform(py, [0, 1], ["0%", "100%"]);
  const glare = useTransform(
    [glareX, glareY],
    ([x, y]: string[]) => `radial-gradient(28rem circle at ${x} ${y}, rgb(255 255 255 / 0.08), transparent 60%)`,
  );

  function onMove(e: React.PointerEvent) {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  }

  const cc = TOOLS["claude-code"].color;
  const lv = TOOLS.lovable.color;

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={() => {
        px.set(0.5);
        py.set(0.5);
      }}
      className="relative mx-auto aspect-[5/4] w-full max-w-2xl [perspective:1400px]"
    >
      <motion.div
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        className="relative h-full w-full rounded-3xl border border-white/10 bg-white/[0.03] shadow-[0_40px_120px_-40px_var(--accent)] backdrop-blur-xl"
      >
        <motion.div className="pointer-events-none absolute inset-0 rounded-3xl" style={{ background: glare }} />

        {/* Back layer: live UI preview */}
        <div
          className="absolute right-[6%] top-[8%] w-[46%] rounded-xl border border-white/10 bg-black/60 p-3"
          style={{ transform: "translateZ(30px)" }}
          aria-hidden
        >
          <div className="mb-2 flex gap-1">
            <span className="size-1.5 rounded-full bg-white/20" />
            <span className="size-1.5 rounded-full bg-white/20" />
            <span className="size-1.5 rounded-full bg-white/20" />
          </div>
          <div className="space-y-1.5">
            <div className="h-2 w-1/2 rounded bg-white/15" />
            <div className="grid grid-cols-3 gap-1.5">
              <div className="h-8 rounded bg-white/[0.07]" />
              <div className="h-8 rounded bg-white/[0.07]" />
              <div className="h-8 rounded bg-accent/40" />
            </div>
            <div className="h-2 w-3/4 rounded bg-white/10" />
            <div className="h-2 w-2/3 rounded bg-white/10" />
          </div>
        </div>

        {/* Middle layer: prompt + reply */}
        <div className="absolute left-[6%] top-[12%] w-[52%] space-y-2.5" style={{ transform: "translateZ(80px)" }}>
          <div className="rounded-xl border border-accent/30 bg-accent/15 p-3 text-[12px] leading-relaxed shadow-lg backdrop-blur">
            <p className="mb-1 font-mono text-[10px] text-accent">Corvane → Claude Code</p>
            Implement Stripe checkout as file-level diffs. Read keys from env.
          </div>
          <div className="rounded-xl border p-3 text-[12px] leading-relaxed shadow-lg backdrop-blur" style={{ borderColor: `${cc}55`, background: `${cc}1f` }}>
            <p className="mb-1 font-mono text-[10px]" style={{ color: cc }}>
              Claude Code → Corvane
            </p>
            Applied 9 diffs across 7 files. 18 tests added.
          </div>
          <div className="rounded-xl border border-warning/40 bg-warning/15 p-3 text-[12px] leading-relaxed shadow-lg backdrop-blur">
            <p className="mb-1 font-mono text-[10px] text-warning">Quality gate</p>
            Lovable left Settings as a placeholder. Correction sent.
          </div>
        </div>

        {/* Front layer: terminal */}
        <div
          className="absolute bottom-[8%] right-[8%] w-[56%] rounded-xl border border-white/10 bg-black/85 p-3 font-mono text-[11px] leading-5 text-zinc-300 shadow-2xl"
          style={{ transform: "translateZ(130px)" }}
          aria-hidden
        >
          <p className="text-accent">$ npx playwright test</p>
          <p className="text-danger">✗ checkout.spec.ts: priceId undefined</p>
          <p style={{ color: lv }}>↻ loop detected, changing strategy</p>
          <p className="text-success">✓ 4 passed (12s)</p>
        </div>
      </motion.div>
    </div>
  );
}
