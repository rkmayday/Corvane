/**
 * The raven's pose: a handful of numbers that drive the rig (raven3d.ts). Shared by the scroll journey and the lab.
 */

export type Pose = {
  /** Body pitch, radians, + = nose up. */
  pitch: number;
  /** Bank about the long axis, radians, + = back tilted toward us. */
  roll: number;
  /** Arm plane angle about the body's long axis, radians: + raised, 0 level, about -1.36 folded down the flank. */
  flap: number;
  /** Hand plane angle (wingtip), radians. Lags the arm on each beat. */
  hand: number;
  /** 0 folded, 1 fully spread. */
  ext: number;
  /** Swings the wing forward (+) or back (-), radians. Forward on the landing flare. */
  sweep: number;
  /** 0 closed, 1 fanned. */
  tailFan: number;
  /** Tail droop, radians, + = down. */
  tailPitch: number;
  /** 0 tucked, 1 standing, 2 reaching forward to land. */
  legs: number;
  /** Extra head pitch, radians. */
  head: number;
  /** Head turn left/right (looking toward / away from the viewer), radians. */
  headYaw: number;
  /** How much the head cancels body pitch (birds hold the head level). */
  headStab: number;
  /** 0..1 knees bent. */
  crouch: number;
  /** 0 open, 1 closed. */
  blink: number;
  /** -1..1 breathing. */
  breathe: number;
};

export const PERCHED: Pose = {
  pitch: 0.58,
  roll: 0,
  flap: -1.36,
  hand: -1.36,
  ext: 0,
  sweep: 0,
  tailFan: 0,
  tailPitch: 0.2,
  legs: 1,
  head: -0.06,
  headYaw: 0,
  headStab: 0.95,
  crouch: 0,
  blink: 0,
  breathe: 0,
};

export const GLIDE: Pose = {
  ...PERCHED,
  pitch: 0,
  roll: 0.42,
  flap: 0.1,
  hand: 0.02,
  ext: 1,
  tailFan: 0.12,
  tailPitch: 0.04,
  legs: 0,
  head: 0,
  headStab: 1,
};

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  const o = {} as Pose;
  for (const k of Object.keys(a) as (keyof Pose)[]) o[k] = a[k] + (b[k] - a[k]) * t;
  return o;
}

/**
 * One wingbeat. `phase` 0 = wings at the top, PI = bottom. The arm drives, the hand follows a beat behind (the
 * whip of the tip), and on the upstroke the wrist flexes so the wing comes up partly folded, as real birds do.
 * `amp` 0 holds the wings at the glide position of `base`.
 */
export function flapPose(phase: number, amp: number, base: Pose): Pose {
  const ph = phase - 0.28 * Math.sin(phase);
  const arm = Math.cos(ph);
  const hand = Math.cos(ph - 0.6);
  const up = Math.max(0, -Math.sin(ph));
  return {
    ...base,
    flap: base.flap + amp * (0.18 + 0.78 * arm),
    hand: base.hand + amp * (0.2 + 1.0 * hand),
    ext: base.ext - amp * 0.34 * up,
    sweep: base.sweep + amp * 0.14 * Math.sin(ph),
    pitch: base.pitch + amp * 0.03 * Math.sin(ph),
    tailFan: Math.min(1, base.tailFan + amp * 0.12),
  };
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
