import { GLIDE, PERCHED, PERCHED_SIZE, feetOffset, lerpPose, type Pose } from "./rig";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sm = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * One wingbeat. `phase` 0 = wings at the top, PI = bottom. The arm drives, the hand follows a beat behind (the
 * whip of the tip), and on the upstroke the wrist flexes so the wing comes up partly folded, as real birds do.
 * `amp` 0 holds the wings at the glide position of `base`.
 */
export function flapPose(phase: number, amp: number, base: Pose): Pose {
  const ph = phase - 0.28 * Math.sin(phase); // downstroke slightly slower than the recovery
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


// ---------- Flight controller ----------

/** A landing spot, in document pixels: `x` is where the bird's middle goes, `y` the ledge its feet stand on. */
export type Stop = { x: number; y: number; scale: number; face: 1 | -1; mark: boolean };

type Mode = "mark" | "twistIn" | "perched" | "turn" | "launch" | "flight" | "settle" | "twistOut";
type Pt = { x: number; y: number };

export type RavenFrame = {
  /** Body centre in document pixels. */
  x: number;
  y: number;
  scale: number;
  /** Mirror, -1..1 (passes through 0 while turning round). */
  face: number;
  pose: Pose;
  /** Bird's rotateY in degrees (edge-on at +-90 during a twist into or out of the logo). */
  ry: number;
  birdVisible: boolean;
  /** Which stop's logo mark is showing (0 = hero, last = footer), and its rotateY. */
  markAt: number | null;
  markRy: number;
};

const TWIST = 0.5;
const LAUNCH = 0.26;
const SETTLE = 0.6;
const TURN = 0.34;
const BLEND = 0.16;

const LAUNCH_TOP: Pose = {
  ...GLIDE,
  flap: 1.0,
  hand: 1.15,
  ext: 0.88,
  pitch: 0.6,
  roll: 0.18,
  tailFan: 1,
  tailPitch: 0.25,
  legs: 0.9,
};

const bez = (a: number, b: number, c: number, d: number, t: number) => {
  const m = 1 - t;
  return m * m * m * a + 3 * m * m * t * b + 3 * m * t * t * c + t * t * t * d;
};
const bezD = (a: number, b: number, c: number, d: number, t: number) => {
  const m = 1 - t;
  return 3 * m * m * (b - a) + 6 * m * t * (c - b) + 3 * t * t * (d - c);
};
/** Ease with zero speed at both ends (a cycloid): lifts off from rest and touches down at rest. */
const cyc = (u: number) => u - Math.sin(2 * Math.PI * u) / (2 * Math.PI);
const cycD = (u: number) => 1 - Math.cos(2 * Math.PI * u);

const MID = (PERCHED_SIZE.left + PERCHED_SIZE.right) / 2;

/**
 * Moves the raven between stops like a bird: from a perch it crouches and leaps with wings rising, beats hard to
 * climb out, glides on the descent, then flares to land (nose up, wings swept forward and braking, tail fanned,
 * legs reaching), touches down, folds its wings and, if it landed facing away from the text, hops round.
 * A new target mid-air bends the current path from the bird's present velocity rather than restarting it.
 */
export class RavenFlight {
  stops: Stop[] = [];
  private mode: Mode = "mark";
  private t = 0;
  private at = 0;
  private to = 0;
  private x = 0;
  private y = 0;
  private scale = 1;
  private face: 1 | -1 = 1;
  private faceAnim = 1;
  private pose: Pose = PERCHED;
  private from: Pose = PERCHED;
  private phase = 0;
  private amp = 1;
  private clock = 0;
  private nextBlink = 2.5;
  private ry = 0;
  private path: { p0: Pt; c1: Pt; c2: Pt; p1: Pt; T: number; s0: number; s1: number; dir: 1 | -1 } | null = null;
  private land: Pt = { x: 0, y: 0 };

  /** Place the bird at a stop without flying (first load). */
  start(i: number) {
    this.at = this.to = i;
    const s = this.stops[i];
    this.scale = s.scale;
    this.face = this.faceAnim = s.face;
    const c = this.perchCentre(i, this.face, PERCHED);
    this.x = c.x;
    this.y = c.y;
    this.pose = PERCHED;
    this.mode = s.mark ? "mark" : "perched";
    this.t = 0;
  }

  /** Stops moved (resize): keep a perched bird on its ledge. */
  relayout() {
    if (this.mode === "flight" || this.mode === "launch") return;
    const c = this.perchCentre(this.at, this.faceAnim, this.pose);
    this.x = c.x;
    this.y = c.y;
    this.scale = this.stops[this.at].scale;
  }

  private perchCentre(i: number, face: number, pose: Pose): Pt {
    const s = this.stops[i];
    return { x: s.x - face * MID * s.scale, y: s.y - feetOffset(pose).y * s.scale };
  }

  private enter(mode: Mode) {
    this.mode = mode;
    this.t = 0;
    this.from = this.pose;
  }

  private planPath(target: number, fromVel: Pt | null) {
    const stop = this.stops[target];
    const dx0 = stop.x - this.x;
    const dir: 1 | -1 = Math.abs(dx0) < 30 ? this.face : dx0 > 0 ? 1 : -1;
    const p0 = { x: this.x, y: this.y };
    const p1 = this.perchCentre(target, dir, PERCHED);
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const dist = Math.hypot(dx, dy);
    const T = Math.min(2.6, Math.max(1.05, 0.7 + dist / 1000));
    const c1 = fromVel
      ? { x: p0.x + (fromVel.x * T) / 3, y: p0.y + (fromVel.y * T) / 3 }
      : { x: p0.x + dir * Math.min(Math.abs(dx) * 0.3, 180), y: p0.y - (40 + Math.min(120, dist * 0.12)) };
    // Approach from a little below and behind, so the last stretch is a climb that bleeds off speed into the flare.
    const c2 = { x: p1.x - dir * Math.min(Math.abs(dx) * 0.35 + 40, 220), y: p1.y + 30 + Math.min(150, dist * 0.15) };
    this.path = { p0, c1, c2, p1, T, s0: this.scale, s1: stop.scale, dir };
    this.to = target;
    this.face = dir;
  }

  update(dt: number, target: number): RavenFrame {
    dt = Math.min(dt, 0.05);
    this.clock += dt;
    this.t += dt;
    let markAt: number | null = null;
    let markRy = 0;
    let visible = true;
    this.ry = 0;

    switch (this.mode) {
      case "mark": {
        visible = false;
        markAt = this.at;
        if (target !== this.at) this.enter("twistIn");
        break;
      }
      case "twistIn": {
        const u = this.t / TWIST;
        if (u < 0.5) {
          visible = false;
          markAt = this.at;
          markRy = 90 * sm(0, 0.5, u);
        } else this.ry = -90 * (1 - sm(0.5, 1, u));
        this.pose = this.idle(PERCHED);
        if (u >= 1) this.enter("perched");
        break;
      }
      case "twistOut": {
        const u = this.t / TWIST;
        if (u < 0.5) this.ry = 90 * sm(0, 0.5, u);
        else {
          visible = false;
          markAt = this.at;
          markRy = -90 * (1 - sm(0.5, 1, u));
        }
        if (u >= 1) this.enter("mark");
        break;
      }
      case "perched": {
        this.pose = this.idle(PERCHED);
        const here = this.stops[this.at];
        if (target !== this.at) {
          const dx = this.stops[target].x - this.x;
          const want: 1 | -1 = Math.abs(dx) < 30 ? this.face : dx > 0 ? 1 : -1;
          if (want !== this.face) this.enter("turn");
          else this.enter("launch");
        } else if (here.face !== this.face && this.t > 0.25) this.enter("turn");
        else if (here.mark && this.t > 0.2) this.enter("twistOut");
        break;
      }
      case "turn": {
        // A hop round: the body squashes through edge-on while it rises a little and drops back to the ledge.
        const u = this.t / TURN;
        const nf = -this.face as 1 | -1;
        this.faceAnim = this.face * Math.cos(Math.PI * Math.min(1, u));
        this.pose = { ...this.idle(PERCHED), crouch: 0.25 * Math.sin(Math.PI * Math.min(1, u)) };
        const c = this.perchCentre(this.at, this.faceAnim, this.pose);
        this.x = c.x;
        this.y = c.y - 7 * this.scale * Math.sin(Math.PI * Math.min(1, u));
        if (u >= 1) {
          this.face = nf;
          this.faceAnim = nf;
          this.enter("perched");
        }
        break;
      }
      case "launch": {
        // Crouch, then spring: wings come up from the flanks to the top of the first stroke.
        const u = Math.min(1, this.t / LAUNCH);
        const crouch = 0.75 * Math.sin(Math.PI * Math.min(1, u / 0.7));
        this.pose = { ...lerpPose(this.from, LAUNCH_TOP, sm(0.15, 1, u)), crouch };
        const c = this.perchCentre(this.at, this.face, this.pose);
        this.x = c.x;
        this.y = c.y - (u > 0.7 ? 10 * this.scale * sm(0.7, 1, u) : 0);
        if (u >= 1) {
          this.phase = 0;
          this.amp = 1;
          this.planPath(target, null);
          this.enter("flight");
        }
        break;
      }
      case "flight": {
        const path = this.path!;
        if (target !== this.to) {
          const u0 = this.t / path.T;
          if (u0 < 0.82) {
            const vel = this.velocity(path, u0);
            this.planPath(target, vel);
            this.t = 0;
            this.from = this.pose;
          }
        }
        const p = this.path!;
        const u = Math.min(1, this.t / p.T);
        const s = cyc(u);
        this.x = bez(p.p0.x, p.c1.x, p.c2.x, p.p1.x, s);
        this.y = bez(p.p0.y, p.c1.y, p.c2.y, p.p1.y, s);
        const ratio = p.s1 / p.s0;
        const bump = ratio > 0.6 && ratio < 1.7 ? 1 + 0.1 * Math.sin(Math.PI * s) : 1;
        this.scale = p.s0 * Math.pow(ratio, s) * bump;
        const v = this.velocity(p, u);
        const climbing = -v.y / Math.max(1, this.scale);

        // Wingbeat: hard on take-off and on the climb, a glide on the descent, quick braking beats on the flare.
        const wTake = 1 - sm(0.22, 0.38, u);
        const wLand = sm(0.66, 0.8, u);
        const aMid = clamp01(0.12 + climbing / 420);
        const aTarget = wTake + wLand * 0.85 + Math.max(0, 1 - wTake - wLand) * aMid;
        this.amp += (aTarget - this.amp) * Math.min(1, dt * 7);
        this.phase += dt * 2 * Math.PI * (3.1 + 1.3 * wLand);

        const pathPitch = Math.max(-0.5, Math.min(0.45, -Math.atan2(v.y, Math.abs(v.x) + 1) * 0.75));
        const base: Pose = {
          ...GLIDE,
          pitch: pathPitch + 0.3 * (1 - sm(0, 0.2, u)) + 0.72 * sm(0.74, 1, u),
          roll: 0.46 - 0.3 * wLand - 0.22 * wTake,
          sweep: 0.32 * sm(0.72, 1, u),
          tailFan: 0.3 + 0.7 * Math.max(wTake * (1 - sm(0, 0.3, u)), sm(0.7, 1, u)),
          tailPitch: 0.05 + 0.36 * sm(0.72, 1, u),
          legs: u < 0.5 ? 0.9 * (1 - sm(0.02, 0.22, u)) : 2 * sm(0.72, 0.94, u),
          head: -0.05,
        };
        let pose = flapPose(this.phase, this.amp, base);
        if (this.t < BLEND) pose = lerpPose(this.from, pose, sm(0, BLEND, this.t));
        this.pose = pose;
        this.y -= this.amp * 3.5 * this.scale * Math.sin(this.phase);
        if (u >= 1) {
          this.at = this.to;
          this.land = { x: this.x, y: this.y };
          this.enter("settle");
        }
        break;
      }
      case "settle": {
        // Touchdown: wings fold back onto the flanks, legs take the weight, the tail closes.
        const u = Math.min(1, this.t / SETTLE);
        this.pose = lerpPose(this.from, this.idle(PERCHED), sm(0, 1, u));
        const c = this.perchCentre(this.at, this.face, this.pose);
        const k = sm(0, 0.35, u);
        this.x = this.land.x + (c.x - this.land.x) * k;
        this.y = this.land.y + (c.y - this.land.y) * k;
        this.scale = this.stops[this.at].scale;
        if (u >= 1) this.enter("perched");
        break;
      }
    }

    return {
      x: this.x,
      y: this.y,
      scale: this.scale,
      face: this.mode === "turn" ? this.faceAnim : this.face,
      pose: this.pose,
      ry: this.ry,
      birdVisible: visible && this.mode !== "mark",
      markAt: markAt ?? (this.mode === "mark" ? this.at : null),
      markRy,
    };
  }

  /** Document-space velocity along the current path, px/s. */
  private velocity(p: NonNullable<RavenFlight["path"]>, u: number): Pt {
    const s = cyc(u);
    const k = cycD(u) / p.T;
    return { x: bezD(p.p0.x, p.c1.x, p.c2.x, p.p1.x, s) * k, y: bezD(p.p0.y, p.c1.y, p.c2.y, p.p1.y, s) * k };
  }

  /** Perched life: breathing, a blink every few seconds, small looks around. Never fidgety. */
  private idle(base: Pose): Pose {
    const c = this.clock;
    if (c > this.nextBlink + 0.16) this.nextBlink = c + 2.5 + ((c * 7.31) % 3);
    const blink = c > this.nextBlink ? Math.sin(Math.PI * Math.min(1, (c - this.nextBlink) / 0.16)) : 0;
    return {
      ...base,
      breathe: Math.sin(c * 1.7),
      blink,
      head: base.head + 0.05 * Math.sin(c * 0.43) + 0.03 * Math.sin(c * 1.13),
    };
  }
}
