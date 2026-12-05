"use client";

import * as React from "react";
import { paintRaven, GLIDE, PERCHED, lerpPose, type Pose } from "@/components/raven/rig";
import { RavenFlight, flapPose } from "@/components/raven/flight";

const STILLS: { label: string; pose: Pose }[] = [
  { label: "Perched", pose: PERCHED },
  { label: "Wings up (top of the beat)", pose: flapPose(0, 1, GLIDE) },
  { label: "Downstroke", pose: flapPose(Math.PI * 0.5, 1, GLIDE) },
  { label: "Bottom of the beat", pose: flapPose(Math.PI, 1, GLIDE) },
  { label: "Upstroke (wrist flexed)", pose: flapPose(Math.PI * 1.5, 1, GLIDE) },
  { label: "Glide", pose: GLIDE },
  {
    label: "Landing flare",
    pose: { ...flapPose(Math.PI * 0.2, 0.6, GLIDE), pitch: 0.75, sweep: 0.35, tailFan: 1, tailPitch: 0.4, legs: 2 },
  },
  { label: "Half folded", pose: lerpPose(GLIDE, PERCHED, 0.5) },
];

function Still({ pose, scale = 0.62, w = 340, h = 280 }: { pose: Pose; scale?: number; w?: number; h?: number }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const cv = ref.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = w * dpr;
    cv.height = h * dpr;
    const c = cv.getContext("2d")!;
    c.clearRect(0, 0, cv.width, cv.height);
    paintRaven(c, pose, { x: w / 2, y: h / 2, scale, face: 1, dpr });
  }, [pose, scale, w, h]);
  return <canvas ref={ref} style={{ width: w, height: h }} />;
}

function Flapping() {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const cv = ref.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = 640 * dpr;
    cv.height = 520 * dpr;
    const c = cv.getContext("2d")!;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      const phase = t * Math.PI * 2 * 3.1;
      // Flap for two seconds, glide for one.
      const cyc = t % 3;
      const amp = cyc < 2 ? 1 : Math.max(0, 1 - (cyc - 2) * 4);
      c.clearRect(0, 0, cv.width, cv.height);
      paintRaven(c, flapPose(phase, amp, GLIDE), { x: 320, y: 260 - amp * 4 * Math.sin(phase), scale: 1.15, face: 1, dpr });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} style={{ width: 640, height: 520 }} />;
}

/** A flight frozen at `at` seconds: perch on the left, perch lower right (or the reverse with dir=-1). */
function FlightFrame({ at, dir }: { at: number; dir: number }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  React.useEffect(() => {
    const cv = ref.current!;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = 780 * dpr;
    cv.height = 540 * dpr;
    const c = cv.getContext("2d")!;
    const f = new RavenFlight();
    const a = { x: 170, y: 200, scale: 0.75, face: 1 as const, mark: false };
    const b = { x: 620, y: 470, scale: 0.75, face: -1 as const, mark: false };
    f.stops = dir > 0 ? [a, b] : [b, a];
    f.start(0);
    let fr = f.update(1 / 60, 0);
    for (let t = 0; t < at; t += 1 / 60) fr = f.update(1 / 60, 1);
    c.clearRect(0, 0, cv.width, cv.height);
    paintRaven(c, fr.pose, { x: fr.x, y: fr.y, scale: fr.scale, face: fr.face, dpr });
  }, [at, dir]);
  return <canvas ref={ref} style={{ width: 780, height: 540 }} />;
}

/** Design lab for the procedural raven used by the home page scroll journey. Not linked from the site. */
export default function RavenLab() {
  // ?pose=<index>&scale=<n> shows one still, big, for close inspection.
  const [solo, setSolo] = React.useState<{ i: number; scale: number } | null>(null);
  const [frozen, setFrozen] = React.useState<{ at: number; dir: number } | null>(null);
  React.useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.has("pose")) setSolo({ i: Number(q.get("pose")), scale: Number(q.get("scale") ?? 1.4) });
    if (q.has("flight")) setFrozen({ at: Number(q.get("flight")), dir: Number(q.get("dir") ?? 1) });
  }, []);
  if (frozen) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-background">
        <FlightFrame at={frozen.at} dir={frozen.dir} />
      </div>
    );
  }
  if (solo) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-background">
        {solo.i < 0 ? <Flapping /> : <Still pose={STILLS[solo.i].pose} scale={solo.scale} w={780} h={540} />}
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 md:px-6">
      <p className="eyebrow">Design lab</p>
      <h1 className="mt-2 text-4xl font-semibold">The raven</h1>
      <div className="glass mt-8 flex justify-center rounded-3xl">
        <Flapping />
      </div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STILLS.map((s) => (
          <figure key={s.label} className="glass rounded-2xl p-2">
            <Still pose={s.pose} />
            <figcaption className="px-2 pb-1 text-xs text-muted-foreground">{s.label}</figcaption>
          </figure>
        ))}
      </div>
      <div className="glass mt-8 flex justify-center rounded-3xl">
        <Still pose={PERCHED} scale={1.5} w={640} h={460} />
      </div>
    </div>
  );
}
