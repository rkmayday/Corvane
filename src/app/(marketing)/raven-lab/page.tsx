"use client";

import * as React from "react";
import { GLIDE, PERCHED, flapPose, lerpPose, type Pose } from "@/components/raven/pose";

const POSES: { label: string; pose: (t: number) => Pose }[] = [
  { label: "Perched", pose: (t) => ({ ...PERCHED, breathe: Math.sin(t * 1.7), headYaw: 0.35 * Math.sin(t * 0.6) }) },
  { label: "Flying (wingbeat)", pose: (t) => flapPose(t * Math.PI * 2 * 2.4, 1, GLIDE) },
  { label: "Glide", pose: () => GLIDE },
  { label: "Top of the beat", pose: () => flapPose(0, 1, GLIDE) },
  { label: "Bottom of the beat", pose: () => flapPose(Math.PI, 1, GLIDE) },
  {
    label: "Landing flare",
    pose: (t) => ({ ...flapPose(t * Math.PI * 2 * 3.6, 0.7, GLIDE), pitch: 0.72, roll: 0.15, sweep: 0.32, tailFan: 1, tailPitch: 0.38, legs: 1.9 }),
  },
  { label: "Folding", pose: (t) => lerpPose(GLIDE, PERCHED, (Math.sin(t * 1.2) + 1) / 2) },
];

/**
 * Design lab for the 3D raven used by the home page journey. Not linked from the site.
 * ?pose=<index>&scale=<n>&face=<1|-1>&t=<seconds> freezes one pose for close inspection.
 */
export default function RavenLab() {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const [pose, setPose] = React.useState(1);
  const [opts, setOpts] = React.useState<{ scale: number; face: number; t: number | null } | null>(null);

  React.useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.has("pose")) setPose(Number(q.get("pose")));
    setOpts({ scale: Number(q.get("scale") ?? 1.4), face: Number(q.get("face") ?? 1), t: q.has("t") ? Number(q.get("t")) : null });
  }, []);

  React.useEffect(() => {
    if (!opts) return;
    const canvas = ref.current!;
    let raf = 0;
    let dispose = () => {};
    let cancelled = false;
    void Promise.all([import("@/components/raven/stage"), import("@/components/raven/raven3d")]).then(([{ createStage }, { Raven3D }]) => {
      if (cancelled) return;
      const stage = createStage(canvas, 2);
      const bird = new Raven3D();
      stage.scene.add(bird.root);
      const fit = () => stage.resize(canvas.clientWidth, canvas.clientHeight);
      fit();
      window.addEventListener("resize", fit);
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = opts.t ?? (now - t0) / 1000;
        bird.setPose(POSES[pose].pose(t));
        bird.root.scale.setScalar(opts.scale);
        bird.yaw.rotation.y = opts.face < 0 ? Math.PI : 0;
        stage.render();
        if (opts.t === null) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      dispose = () => {
        window.removeEventListener("resize", fit);
        bird.dispose();
        stage.dispose();
      };
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      dispose();
    };
  }, [pose, opts]);

  return (
    <div className="fixed inset-0 z-50 bg-[#05060a]">
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
      <div className="absolute bottom-4 left-4 flex flex-wrap gap-1.5">
        {POSES.map((p, i) => (
          <button
            key={p.label}
            onClick={() => setPose(i)}
            className={`rounded-full border px-3 py-1 text-xs ${i === pose ? "border-accent/60 text-foreground" : "border-border text-muted-foreground"}`}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}
