/**
 * A procedural common raven, drawn on canvas from a small 3D rig.
 *
 * Body space: x forward (toward the bill), y up, z toward the viewer (the near side). One unit is roughly a pixel at
 * scale 1; the bird is ~250 units from bill tip to tail tip and ~470 across the wings.
 *
 * The wing is a real chain: shoulder -> elbow -> wrist -> hand. Its plane rotates about the body's long axis
 * (`flap`), the hand has its own, lagging plane (`hand`), and `ext` folds the joints from fully spread (1) to tucked
 * along the flank (0). Every feather is a flat vane in its bone's plane; projecting it gives an exact affine map, so
 * each feather is drawn once in unit coordinates with ctx.setTransform. Shading uses the feather's true normal: black
 * keratin, diffuse barely there, a tight blue-violet gloss where it catches the light, greyer undersides.
 */

export type Pose = {
  /** Body pitch, radians, + = nose up. */
  pitch: number;
  /** Bank about the long axis, radians, + = back tilted toward us. Flying birds roll, which shows the wing surfaces. */
  roll: number;
  /** Arm plane angle about the body's long axis, radians: + raised, 0 level, about -1.3 folded down the flank. */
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
  /** 0 tucked under the tail, 1 standing, 2 reaching forward to land. */
  legs: number;
  /** Extra head pitch, radians. */
  head: number;
  /** How much the head cancels body pitch (birds hold the head level). */
  headStab: number;
  /** 0..1 knees bent before a leap. */
  crouch: number;
  /** 0 open, 1 closed. */
  blink: number;
  /** -1..1 breathing. */
  breathe: number;
};

export const PERCHED: Pose = {
  pitch: 0.6,
  roll: 0,
  flap: -1.36,
  hand: -1.36,
  ext: 0,
  sweep: 0,
  tailFan: 0,
  tailPitch: 0.22,
  legs: 1,
  head: -0.06,
  headStab: 0.95,
  crouch: 0,
  blink: 0,
  breathe: 0,
};

export const GLIDE: Pose = {
  pitch: 0,
  roll: 0.46,
  flap: 0.1,
  hand: 0.02,
  ext: 1,
  sweep: 0,
  tailFan: 0.3,
  tailPitch: 0.04,
  legs: 0,
  head: 0,
  headStab: 1,
  crouch: 0,
  blink: 0,
  breathe: 0,
};

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  const o = {} as Pose;
  for (const k of Object.keys(a) as (keyof Pose)[]) o[k] = a[k] + (b[k] - a[k]) * t;
  return o;
}

type V3 = [number, number, number];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sm = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

/**
 * Camera: a three-quarter view from slightly above and in front, so spread wings read as broad surfaces (the near
 * wing sweeps toward us, the far wing rises behind the back) instead of edge-on lines.
 */
const ELEV = 0.2;
const YAW = 0.12;
const COS_E = Math.cos(ELEV);
const SIN_E = Math.sin(ELEV);
const COS_Y = Math.cos(YAW);
const SIN_Y = Math.sin(YAW);
/** World point -> view space: x right, y up, z toward the camera. */
function view(p: V3): V3 {
  const x1 = p[0] * COS_Y + p[2] * SIN_Y;
  const z1 = -p[0] * SIN_Y + p[2] * COS_Y;
  return [x1, p[1] * COS_E - z1 * SIN_E, p[1] * SIN_E + z1 * COS_E];
}

// ---------- Anatomy (body space) ----------

const SHOULDER: [number, number, number] = [22, 15, 13];
const BONES = { humerus: 37, forearm: 47, hand: 36 };
const NECK: [number, number] = [44, 12];
const HIP: V3 = [-6, -20, 6];
const TAIL_BASE: V3 = [-56, 3, 0];
const TAIL_LEN = 80;

const PRIMARY_LEN = [64, 71, 78, 85, 91, 96, 100, 101, 97, 84];
const SECONDARY_N = 12;

type Shape = "flight" | "finger" | "covert" | "tail";

/** Canonical vanes in unit space: u 0..1 root to tip, v across (+ leading side). */
function shapePath(c: CanvasRenderingContext2D, kind: Shape) {
  c.beginPath();
  if (kind === "flight") {
    c.moveTo(0, 0.1);
    c.quadraticCurveTo(0.42, 0.42, 0.84, 0.3);
    c.quadraticCurveTo(1.0, 0.22, 1.0, -0.02);
    c.quadraticCurveTo(0.99, -0.56, 0.8, -0.86);
    c.quadraticCurveTo(0.44, -1.02, 0.08, -0.62);
  } else if (kind === "finger") {
    // Emarginated outer primary: the vane narrows two-thirds out, which opens the "fingers" of a raven's wingtip.
    c.moveTo(0, 0.1);
    c.quadraticCurveTo(0.34, 0.4, 0.58, 0.3);
    c.lineTo(0.93, 0.16);
    c.quadraticCurveTo(1.03, 0.02, 0.96, -0.17);
    c.lineTo(0.6, -0.42);
    c.quadraticCurveTo(0.48, -0.98, 0.22, -0.96);
    c.quadraticCurveTo(0.06, -0.8, 0.02, -0.4);
  } else if (kind === "tail") {
    c.moveTo(0, 0.36);
    c.quadraticCurveTo(0.6, 0.62, 0.95, 0.42);
    c.quadraticCurveTo(1.04, 0.0, 0.95, -0.42);
    c.quadraticCurveTo(0.6, -0.62, 0, -0.36);
  } else {
    c.moveTo(0, 0.42);
    c.quadraticCurveTo(0.58, 0.8, 0.96, 0.26);
    c.quadraticCurveTo(1.06, -0.24, 0.86, -0.66);
    c.quadraticCurveTo(0.5, -0.98, 0, -0.46);
  }
  c.closePath();
}

// ---------- Projection ----------

type Ctx = {
  c: CanvasRenderingContext2D;
  ox: number;
  oy: number;
  s: number;
  m: number;
  cp: number;
  sp: number;
  cr: number;
  sr: number;
  dpr: number;
  light: V3;
  half: V3;
};

/** Body space -> world: roll about the long axis, then pitch. */
function pitchRot(k: Ctx, p: V3): V3 {
  const y1 = p[1] * k.cr - p[2] * k.sr;
  const z1 = p[1] * k.sr + p[2] * k.cr;
  return [p[0] * k.cp - y1 * k.sp, p[0] * k.sp + y1 * k.cp, z1];
}
/** World (already pitched) point -> canvas device pixels. */
function W(k: Ctx, p: V3): [number, number] {
  const v = view(p);
  return [k.ox + k.m * k.s * v[0], k.oy - k.s * v[1]];
}
/** Body point -> canvas. */
function P(k: Ctx, p: V3) {
  return W(k, pitchRot(k, p));
}
/** Body direction -> view-space unit vector (x right on screen, y up, z toward camera). */
function viewDir(k: Ctx, d: V3): V3 {
  const v = view(pitchRot(k, d));
  return norm([k.m * v[0], v[1], v[2]]);
}

type Tone = { base: number; under: number; gloss: number; dim: number };

function featherColour(k: Ctx, top: V3, tone: Tone, jitter = 0) {
  let n = viewDir(k, jitter ? norm([top[0] + jitter, top[1], top[2] - jitter * 0.6]) : top);
  const seenTop = n[2] >= 0;
  if (!seenTop) n = mul(n, -1);
  const diff = Math.max(0, n[0] * k.light[0] + n[1] * k.light[1] + n[2] * k.light[2]) * (seenTop ? 1 : 0.35);
  const spec = Math.pow(Math.max(0, n[0] * k.half[0] + n[1] * k.half[1] + n[2] * k.half[2]), 12);
  const b = seenTop ? tone.base : tone.under;
  const g = spec * tone.gloss * (seenTop ? 1 : 0.3);
  const r = (b + diff * 7 + g * 27) * tone.dim;
  const gg = (b + 1 + diff * 8 + g * 32) * tone.dim;
  const bb = (b + 4 + diff * 10 + g * 58) * tone.dim;
  return { r, g: gg, b: bb, spec };
}

const rgb = (r: number, g: number, b: number, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

/** One vane: root R, axis A (unit), leading side B (unit), all in body space, plus its top-surface normal. */
let jitterSeed = 0;
function feather(k: Ctx, R: V3, A: V3, B: V3, len: number, wid: number, kind: Shape, top: V3, tone: Tone, shaft = false) {
  jitterSeed = (jitterSeed * 9301 + 49297) % 233280;
  const c = k.c;
  const r = P(k, R);
  const t = P(k, add(R, mul(A, len)));
  const w = P(k, add(R, mul(B, wid)));
  const ax = t[0] - r[0];
  const ay = t[1] - r[1];
  const bx = w[0] - r[0];
  const by = w[1] - r[1];
  const det = Math.abs(ax * by - ay * bx);
  const area = Math.hypot(ax, ay) * Math.hypot(bx, by);
  if (det < area * 0.012) return; // edge-on: nothing to see
  const sliver = det < area * 0.16; // nearly edge-on: fill only, no edge or shaft lines
  // Each vane curves a little differently, so neighbours catch the light differently: that banding is what makes
  // black plumage read as feathers rather than a flat shape.
  const col = featherColour(k, top, tone, (jitterSeed / 233280 - 0.5) * 0.22);
  c.setTransform(ax, ay, bx, by, r[0], r[1]);
  shapePath(c, kind);
  const grad = c.createLinearGradient(0, 0, 1, 0);
  grad.addColorStop(0, rgb(col.r * 0.55, col.g * 0.55, col.b * 0.6));
  grad.addColorStop(0.6, rgb(col.r, col.g, col.b));
  grad.addColorStop(1, rgb(col.r * 1.05 + 1, col.g * 1.05 + 1, col.b * 1.05 + 2));
  c.fillStyle = grad;
  c.fill();
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (sliver) return;
  // Hairline edge in device pixels so overlapping vanes read as separate feathers.
  c.lineWidth = Math.max(0.5, 0.7 * k.dpr * Math.min(1, k.s));
  c.strokeStyle = "rgba(0,0,0,0.55)";
  c.stroke();
  if (shaft && k.s > 0.35) {
    c.beginPath();
    c.moveTo(r[0] + ax * 0.05, r[1] + ay * 0.05);
    c.lineTo(r[0] + ax * 0.94 + bx * 0.04, r[1] + ay * 0.94 + by * 0.04);
    c.strokeStyle = rgb(150 + col.spec * 80, 160 + col.spec * 80, 190 + col.spec * 60, 0.08 + col.spec * 0.3);
    c.lineWidth = Math.max(0.4, 0.5 * k.dpr * Math.min(1, k.s));
    c.stroke();
  }
}

/** Unit direction in a plane spanned by u (outward) and v (forward). */
const inPlane = (u: V3, v: V3, th: number): V3 => add(mul(u, Math.cos(th)), mul(v, Math.sin(th)));

// ---------- Wing ----------

function wing(k: Ctx, pose: Pose, side: 1 | -1) {
  const e = clamp01(pose.ext);
  const eP = sm(e * 1.15 - 0.1); // primaries open last
  // A folded wing is a closed, matte panel; spread, its vanes show the gloss.
  const gl = 0.45 + 0.55 * e;
  const tone: Tone = side === 1 ? { base: 10, under: 17, gloss: gl, dim: 1 } : { base: 7, under: 13, gloss: gl * 0.6, dim: 0.78 };
  const covTone: Tone = { ...tone, under: tone.under * 0.62 };
  const fwd: V3 = [1, 0, 0];
  const uArm: V3 = [0, Math.sin(pose.flap), side * Math.cos(pose.flap)];
  const uHand: V3 = [0, Math.sin(pose.hand), side * Math.cos(pose.hand)];
  const nArm: V3 = side === 1 ? cross(uArm, fwd) : cross(fwd, uArm);
  const nHand: V3 = side === 1 ? cross(uHand, fwd) : cross(fwd, uHand);
  const sw = pose.sweep;

  // Joint angles in the wing plane: 0 = straight out, + forward, - back. Folded: humerus back, forearm forward,
  // hand back again, so the whole wing lies along the flank.
  const th1 = lerp(-1.45, 0.28, e) + sw;
  const th2 = lerp(1.45, -0.06, e) + sw;
  const th3 = lerp(-1.6, -0.2, e) + sw * 0.6;
  const S: V3 = [SHOULDER[0], SHOULDER[1], SHOULDER[2] * side];
  const d1 = inPlane(uArm, fwd, th1);
  const elbow = add(S, mul(d1, BONES.humerus));
  const d2 = inPlane(uArm, fwd, th2);
  const wrist = add(elbow, mul(d2, BONES.forearm));
  const d3 = inPlane(uHand, fwd, th3);
  const tip = add(wrist, mul(d3, BONES.hand));

  // Flight feathers. Draw outer to inner so inner ones lap over, as on a real wing seen from above.
  for (let i = 9; i >= 0; i--) {
    const f = i / 9;
    const root = add(wrist, mul(d3, BONES.hand * (0.08 + 0.92 * f)));
    const thE = lerp(-1.5, -0.1, Math.pow(f, 0.85)) + sw * 0.5;
    const thF = -1.6 + 0.012 * i;
    const th = lerp(thF, thE, eP);
    const A = inPlane(uHand, fwd, th);
    const B = inPlane(uHand, fwd, th + Math.PI / 2);
    feather(k, root, A, B, PRIMARY_LEN[i], lerp(11, 8.5, f), i >= 5 ? "finger" : "flight", nHand, tone, true);
  }
  for (let j = SECONDARY_N - 1; j >= 0; j--) {
    const f = j / (SECONDARY_N - 1);
    const root = add(wrist, mul(d2, -BONES.forearm * f * 0.98));
    const th = lerp(lerp(-1.18, -1.48, f), lerp(-1.52, -1.86, f) + sw * 0.25, e);
    const A = inPlane(uArm, fwd, th);
    const B = inPlane(uArm, fwd, th + Math.PI / 2);
    feather(k, root, A, B, lerp(57, 51, f), 13.5, "flight", nArm, tone, true);
  }
  // Tertials, at the elbow, covering the gap to the body.
  for (let j = 0; j < 3; j++) {
    const root = add(elbow, mul(d1, -BONES.humerus * (0.15 + 0.22 * j)));
    const th = lerp(-1.5, -2.05 - 0.08 * j, e);
    const A = inPlane(uArm, fwd, th);
    const B = inPlane(uArm, fwd, th + Math.PI / 2);
    feather(k, root, A, B, 48 - j * 4, 13, "flight", nArm, tone);
  }
  // Primary coverts on the hand, greater and median coverts on the forearm, lesser coverts on the leading edge.
  for (let i = 8; i >= 0; i--) {
    const f = i / 8;
    const root = add(wrist, mul(d3, BONES.hand * (0.02 + 0.8 * f)));
    const th = lerp(-1.6, lerp(-1.4, -0.5, f), eP);
    const A = inPlane(uHand, fwd, th);
    feather(k, add(root, mul(A, -3)), A, inPlane(uHand, fwd, th + Math.PI / 2), 31, 8.5, "covert", nHand, covTone);
  }
  for (const [len, back, n, wid] of [
    [32, 5, 11, 10.5],
    [20, 13, 10, 9],
    [12, 19, 12, 7],
  ] as const) {
    for (let j = n - 1; j >= 0; j--) {
      const f = j / (n - 1);
      const along = len === 12 ? lerp(-0.05, 1.25, f) : f;
      const root =
        along <= 1 ? add(wrist, mul(d2, -BONES.forearm * along)) : add(elbow, mul(d1, -BONES.humerus * (along - 1) * 2.4));
      const wob = Math.sin(j * 12.9898 + len * 78.233) * 0.5;
      const th = lerp(lerp(-1.25, -1.5, f), lerp(-1.5, -1.9, f), e) + wob * 0.12;
      const A = inPlane(uArm, fwd, th);
      feather(k, add(root, mul(A, -back * 0.25)), A, inPlane(uArm, fwd, th + Math.PI / 2), len * (1 + wob * 0.22), wid, "covert", nArm, covTone);
    }
  }
  // Leading edge (patagium): shoulder to wrist, a smooth dark membrane over the bones.
  const lead = (p: V3, th: number, d: number) => add(p, mul(inPlane(uArm, fwd, th + Math.PI / 2), d));
  const pts = [S, lead(S, th1, 5), lead(elbow, th2, 7), lead(wrist, th3, 5), wrist, elbow].map((p) => P(k, p));
  const c = k.c;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  const lc = featherColour(k, nArm, covTone);
  c.fillStyle = rgb(lc.r, lc.g, lc.b);
  c.fill();
  // Alula at the wrist.
  for (let a = 0; a < 3; a++) {
    const th = th3 + 0.55 - a * 0.14;
    const A = inPlane(uHand, fwd, th);
    feather(k, add(wrist, mul(A, -2)), A, inPlane(uHand, fwd, th + Math.PI / 2), 18 - a * 3, 5, "covert", nHand, covTone);
  }
  return { tip, wrist };
}

// ---------- Tail ----------

function tail(k: Ctx, pose: Pose) {
  const tp = pose.tailPitch;
  const back: V3 = [-Math.cos(tp), -Math.sin(tp), 0];
  // Closed, the tail feathers stack into a shallow V, so the tail has some depth seen from the side.
  const out: V3 = norm([0, -0.7 * (1 - clamp01(pose.tailFan)), 1]);
  const top = norm(cross(back, out)) as V3;
  const topUp: V3 = top[1] < 0 ? mul(top, -1) : top;
  const spread = lerp(0.07, 0.62, clamp01(pose.tailFan));
  const order = Array.from({ length: 12 }, (_, i) => i).sort((a, b) => Math.abs(b - 5.5) - Math.abs(a - 5.5));
  const tone: Tone = { base: 9, under: 16, gloss: 0.6, dim: 1 };
  for (const i of order) {
    const off = (i - 5.5) / 5.5;
    const a = off * spread;
    const A = add(mul(back, Math.cos(a)), mul(out, Math.sin(a)));
    const B = add(mul(out, Math.cos(a)), mul(back, -Math.sin(a)));
    // Wedge-shaped: the central pair is longest, a raven's tell.
    const len = TAIL_LEN - 26 * Math.pow(Math.abs(off), 1.35);
    feather(k, add(TAIL_BASE, [0, 0, off * 3]), A, B, len, 11, "tail", topUp, { ...tone, dim: off < 0 ? 0.85 : 1 }, true);
  }
  // Upper tail coverts.
  for (let i = 4; i >= 0; i--) {
    const off = (i - 2) / 2;
    const a = off * spread * 0.6;
    const A = add(mul(back, Math.cos(a)), mul(out, Math.sin(a)));
    feather(k, add(TAIL_BASE, [8, 3, off * 3]), A, add(mul(out, Math.cos(a)), mul(back, -Math.sin(a))), 34, 10, "covert", topUp, tone);
  }
}

// ---------- Legs ----------

/** Foot position in world (pitched) space for a pose; also used to stand the bird on a ledge. */
function footWorld(pose: Pose, side: 1 | -1): V3 {
  const cp = Math.cos(pose.pitch);
  const sp = Math.sin(pose.pitch);
  const cr = Math.cos(pose.roll);
  const sr = Math.sin(pose.roll);
  const rot = (p: V3): V3 => {
    const y1 = p[1] * cr - p[2] * sr;
    return [p[0] * cp - y1 * sp, p[0] * sp + y1 * cp, p[1] * sr + p[2] * cr];
  };
  const hip: V3 = [HIP[0], HIP[1], HIP[2] * side];
  const hipW = rot(hip);
  const tucked = rot([hip[0] - 34, hip[1] - 6, hip[2]]);
  const stand: V3 = [hipW[0] + 6 + side * 2, hipW[1] - 46 + pose.crouch * 14, hipW[2]];
  const reach = add(rot([hip[0] + 28, hip[1] - 30, hip[2]]), [0, -6, 0]);
  const l = pose.legs;
  if (l <= 1) {
    const t = sm(l);
    return [lerp(tucked[0], stand[0], t), lerp(tucked[1], stand[1], t), lerp(tucked[2], stand[2], t)];
  }
  const t = sm(l - 1);
  return [lerp(stand[0], reach[0], t), lerp(stand[1], reach[1], t), lerp(stand[2], reach[2], t)];
}

/** Where the feet are relative to the body centre, in canvas units at scale 1 (x unmirrored, y down). */
export function feetOffset(pose: Pose): { x: number; y: number } {
  const f = footWorld(pose, 1);
  const g = footWorld(pose, -1);
  const v = view([(f[0] + g[0]) / 2, (f[1] + g[1]) / 2, 0]);
  return { x: v[0], y: -v[1] };
}

function leg(k: Ctx, pose: Pose, side: 1 | -1) {
  const c = k.c;
  const hipW = pitchRot(k, [HIP[0], HIP[1], HIP[2] * side]);
  const foot = footWorld(pose, side);
  const ankle: V3 = [lerp(hipW[0], foot[0], 0.32), lerp(hipW[1], foot[1], 0.32), hipW[2]];
  const dim = side === 1 ? 1 : 0.7;
  const h = W(k, hipW);
  const a = W(k, ankle);
  const f = W(k, foot);
  c.setTransform(1, 0, 0, 1, 0, 0);
  // Feathered thigh ("trousers").
  c.beginPath();
  c.ellipse((h[0] + a[0]) / 2, (h[1] + a[1]) / 2, 9 * k.s, 6 * k.s, Math.atan2(a[1] - h[1], a[0] - h[0]), 0, Math.PI * 2);
  c.fillStyle = rgb(9 * dim, 10 * dim, 12 * dim);
  c.fill();
  // Scaled tarsus.
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(a[0], a[1]);
  c.lineTo(f[0], f[1]);
  c.strokeStyle = rgb(20 * dim, 21 * dim, 25 * dim);
  c.lineWidth = 3.6 * k.s;
  c.stroke();
  c.strokeStyle = rgb(70 * dim, 74 * dim, 88 * dim, 0.35);
  c.lineWidth = 1 * k.s;
  c.stroke();
  // Toes: three forward, one back. Standing they wrap the ledge; tucked they curl; landing they open.
  const open = pose.legs > 1 ? sm(pose.legs - 1) : 0;
  const curl = 1 - sm(pose.legs);
  c.strokeStyle = rgb(18 * dim, 19 * dim, 23 * dim);
  c.lineWidth = 2.4 * k.s;
  const toe = (ang: number, len: number, bend: number) => {
    const ex = f[0] + k.m * Math.cos(ang) * len * k.s;
    const ey = f[1] - Math.sin(ang) * len * k.s;
    c.beginPath();
    c.moveTo(f[0], f[1]);
    c.quadraticCurveTo((f[0] + ex) / 2, (f[1] + ey) / 2 - bend * k.s, ex, ey + bend * 0.6 * k.s);
    c.stroke();
  };
  const fwdA = lerp(lerp(-0.12, 0.3, open), -2.3, curl);
  toe(fwdA - 0.18 * side, 13, -1.5);
  toe(fwdA, 15, -1.5);
  toe(fwdA + 0.18 * side, 12, -1.2);
  toe(lerp(Math.PI + 0.1, 0.9, curl), 10, 1);
}

// ---------- Body and head ----------

/** Body-contour feathers: fixed layout inside the torso. */
const CONTOUR: { x: number; y: number; a: number; l: number }[] = (() => {
  const out: { x: number; y: number; a: number; l: number }[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let x = -54; x <= 44; x += 7.5) {
    for (let y = -30; y <= 28; y += 6.5) {
      const ex = (x + 6) / 54;
      const ey = y / (x > 20 ? 24 : 29);
      if (ex * ex + ey * ey > 0.92) continue;
      out.push({ x: x + (rnd() - 0.5) * 4, y: y + (rnd() - 0.5) * 3, a: Math.PI + (y < -10 ? 0.35 : 0.08) + (rnd() - 0.5) * 0.25, l: 9 + rnd() * 4 });
    }
  }
  return out;
})();

function body(k: Ctx, pose: Pose) {
  const c = k.c;
  const o = P(k, [0, 0, 0]);
  const breathe = 1 + 0.012 * pose.breathe;
  const ex = P(k, [1, 0, 0]);
  const ey = P(k, [0, breathe, 0]);
  const ax = ex[0] - o[0];
  const ay = ex[1] - o[1];
  const bx = ey[0] - o[0];
  const by = ey[1] - o[1];
  const setBody = () => c.setTransform(ax, ay, bx, by, o[0], o[1]);
  // The back and flanks have width: from above we see a broad dorsal surface, so draw it (x-z plane) first.
  const bo = P(k, [-6, 16, 0]);
  const bxv = P(k, [-5, 16, 0]);
  const bzv = P(k, [-6, 16, 1]);
  c.setTransform(bxv[0] - bo[0], bxv[1] - bo[1], bzv[0] - bo[0], bzv[1] - bo[1], bo[0], bo[1]);
  c.beginPath();
  c.ellipse(0, 0, 50, 15, 0, 0, Math.PI * 2);
  const dg = c.createLinearGradient(0, -15, 0, 15);
  dg.addColorStop(0, "rgb(8,9,11)");
  dg.addColorStop(1, "rgb(30,33,50)");
  c.fillStyle = dg;
  c.fill();
  setBody();
  const outline = () => {
    c.beginPath();
    c.moveTo(42, 24);
    c.bezierCurveTo(22, 32, -24, 28, -56, 13);
    c.bezierCurveTo(-64, 9, -64, -2, -58, -6);
    c.bezierCurveTo(-42, -28, -4, -36, 26, -26);
    c.bezierCurveTo(44, -18, 52, -2, 50, 10);
    c.bezierCurveTo(49, 17, 46, 21, 42, 24);
    c.closePath();
  };
  outline();
  const g = c.createLinearGradient(0, 32, 0, -34);
  g.addColorStop(0, "rgb(40,44,66)");
  g.addColorStop(0.22, "rgb(16,17,23)");
  g.addColorStop(1, "rgb(6,7,9)");
  c.fillStyle = g;
  c.fill();
  // Contour feathers, clipped to the body: tiny vanes with dark edges give the plumage its texture.
  c.save();
  c.clip();
  for (const f of CONTOUR) {
    setBody();
    const ca = Math.cos(f.a);
    const sa = Math.sin(f.a);
    c.transform(ca * f.l, sa * f.l, -sa * f.l * 0.62, ca * f.l * 0.62, f.x, f.y);
    shapePath(c, "covert");
    const lift = clamp01((f.y + 30) / 60);
    c.fillStyle = `rgba(${90 + lift * 40},${100 + lift * 40},${150 + lift * 60},${0.012 + lift * lift * 0.05})`;
    c.fill();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.lineWidth = Math.max(0.4, 0.5 * k.dpr * Math.min(1, k.s));
    c.strokeStyle = "rgba(0,0,0,0.22)";
    c.stroke();
  }
  c.restore();
}

function head(k: Ctx, pose: Pose) {
  const c = k.c;
  const rel = pose.pitch * (1 - pose.headStab) + pose.head - pose.pitch;
  const o = P(k, [NECK[0], NECK[1], 0]);
  const cr = Math.cos(rel);
  const sr = Math.sin(rel);
  const ex = P(k, [NECK[0] + cr, NECK[1] + sr, 0]);
  const ey = P(k, [NECK[0] - sr, NECK[1] + cr, 0]);
  c.setTransform(ex[0] - o[0], ex[1] - o[1], ey[0] - o[0], ey[1] - o[1], o[0], o[1]);

  // Neck and head as one smooth mass (no hackle beard), rooted inside the body.
  c.beginPath();
  c.moveTo(-20, -18);
  c.bezierCurveTo(-18, 2, -10, 18, 4, 23);
  c.bezierCurveTo(14, 27, 27, 26, 33, 19);
  c.bezierCurveTo(36, 16, 38, 14, 40, 13);
  c.lineTo(40, 3);
  c.bezierCurveTo(32, -2, 24, -5, 16, -9);
  c.bezierCurveTo(6, -14, -6, -20, -20, -18);
  c.closePath();
  const g = c.createLinearGradient(0, 27, 0, -14);
  g.addColorStop(0, "rgb(44,49,74)");
  g.addColorStop(0.3, "rgb(15,16,22)");
  g.addColorStop(1, "rgb(7,8,10)");
  c.fillStyle = g;
  c.fill();
  // Crown gloss.
  const rg = c.createRadialGradient(18, 22, 0, 18, 22, 16);
  rg.addColorStop(0, "rgba(130,140,210,0.22)");
  rg.addColorStop(1, "rgba(130,140,210,0)");
  c.fillStyle = rg;
  c.fill();

  // The heavy bill: upper mandible arched along the culmen, lower straighter.
  c.beginPath();
  c.moveTo(37, 14);
  c.bezierCurveTo(47, 17, 60, 14, 68, 6);
  c.bezierCurveTo(69.5, 4, 68.5, 2.4, 66, 2.6);
  c.bezierCurveTo(57, 4, 47, 5, 38, 5);
  c.closePath();
  const bg = c.createLinearGradient(0, 17, 0, 2);
  bg.addColorStop(0, "rgb(38,40,48)");
  bg.addColorStop(0.45, "rgb(17,18,22)");
  bg.addColorStop(1, "rgb(8,8,10)");
  c.fillStyle = bg;
  c.fill();
  c.beginPath();
  c.moveTo(38, 5);
  c.bezierCurveTo(47, 4.4, 57, 3.6, 64, 2.6);
  c.bezierCurveTo(57, 0.4, 47, -0.6, 38, 0.6);
  c.closePath();
  c.fillStyle = "rgb(11,11,14)";
  c.fill();
  // Culmen highlight and gape line.
  c.beginPath();
  c.moveTo(39, 14.6);
  c.bezierCurveTo(48, 17, 59, 14, 66.5, 6.5);
  c.strokeStyle = "rgba(170,180,215,0.28)";
  c.lineWidth = 0.9;
  c.stroke();
  c.beginPath();
  c.moveTo(36, 5.4);
  c.bezierCurveTo(46, 5, 56, 4, 65.5, 2.8);
  c.strokeStyle = "rgba(0,0,0,0.8)";
  c.lineWidth = 0.8;
  c.stroke();
  // Nasal bristles over the base of the bill.
  c.strokeStyle = "rgba(24,26,32,0.95)";
  c.lineWidth = 1.1;
  for (let i = 0; i < 7; i++) {
    c.beginPath();
    c.moveTo(31 + i * 0.6, 18 - i * 1.3);
    c.quadraticCurveTo(38 + i, 16 - i * 0.9, 45 + i * 0.4, 13.5 - i * 0.9);
    c.stroke();
  }
  // Eye: dark iris, a ring of skin, one catchlight.
  const blink = clamp01(pose.blink);
  c.beginPath();
  c.ellipse(25, 14.5, 3.1, 3.1, 0, 0, Math.PI * 2);
  c.fillStyle = "rgb(30,26,24)";
  c.fill();
  c.beginPath();
  c.ellipse(25.3, 14.5, 1.8, 1.8, 0, 0, Math.PI * 2);
  c.fillStyle = "rgb(3,3,4)";
  c.fill();
  c.beginPath();
  c.ellipse(26.3, 15.6, 0.8, 0.8, 0, 0, Math.PI * 2);
  c.fillStyle = "rgba(235,242,255,0.9)";
  c.fill();
  if (blink > 0.02) {
    c.beginPath();
    c.ellipse(25, 14.5, 3.4, 3.4 * blink, 0, 0, Math.PI * 2);
    c.fillStyle = "rgb(18,19,24)";
    c.fill();
  }
}

// ---------- Scapulars (back feathers over the wing roots) ----------

function scapulars(k: Ctx, side: 1 | -1) {
  const tone: Tone = { base: 11, under: 18, gloss: 1, dim: side === 1 ? 1 : 0.8 };
  for (let i = 0; i < 5; i++) {
    const root: V3 = [26 - i * 7, 18 - i * 0.6, side * (6 + i)];
    const A = norm([-1, -0.08, side * 0.12]);
    const B = norm([0, 0.2, side * 1]);
    feather(k, root, A, B, 34 - i * 2, 10, "covert", [0, 1, 0], tone);
  }
}

// ---------- Public API ----------

export type DrawOpts = { x: number; y: number; scale: number; face: number; dpr: number };

/**
 * Draw the raven with its body centre at (x, y) in canvas CSS pixels. `face` is 1 facing right, -1 left
 * (values between squash it through a turn).
 */
export function drawRaven(c: CanvasRenderingContext2D, pose: Pose, o: DrawOpts) {
  // Light is in screen space (normals are mirrored with the bird), so it always comes from the upper right.
  const light = norm([0.34, 0.86, 0.24]);
  const half = norm([light[0], light[1], light[2] + 1]);
  const k: Ctx = {
    c,
    ox: o.x * o.dpr,
    oy: o.y * o.dpr,
    s: o.scale * o.dpr,
    m: o.face,
    cp: Math.cos(pose.pitch),
    sp: Math.sin(pose.pitch),
    cr: Math.cos(pose.roll),
    sr: Math.sin(pose.roll),
    dpr: o.dpr,
    light: [light[0], light[1], light[2]],
    half: [half[0], half[1], half[2]],
  };
  jitterSeed = 1;
  c.save();
  wing(k, pose, -1);
  leg(k, pose, -1);
  tail(k, pose);
  body(k, pose);
  scapulars(k, -1);
  leg(k, pose, 1);
  head(k, pose);
  wing(k, pose, 1);
  scapulars(k, 1);
  c.restore();
  c.setTransform(1, 0, 0, 1, 0, 0);
}

/** Horizontal extent of the perched bird (bill tip to tail tip) at scale 1, for fitting it to a perch. */
export const PERCHED_SIZE = (() => {
  const p = PERCHED;
  const cp = Math.cos(p.pitch);
  const sp = Math.sin(p.pitch);
  const rot = (x: number, y: number) => [x * cp - y * sp, x * sp + y * cp];
  const rel = p.pitch * (1 - p.headStab) + p.head - p.pitch;
  const bill = rot(NECK[0] + Math.cos(rel) * 68 - Math.sin(rel) * 4, NECK[1] + Math.sin(rel) * 68 + Math.cos(rel) * 4);
  const tp = p.tailPitch;
  const tailTip = rot(TAIL_BASE[0] - Math.cos(tp) * TAIL_LEN, TAIL_BASE[1] - Math.sin(tp) * TAIL_LEN);
  const crown = rot(NECK[0] + 18, NECK[1] + 27);
  const feet = feetOffset(p);
  const vb = view([bill[0], bill[1], 0]);
  const vt = view([tailTip[0], tailTip[1], 0]);
  const vc = view([crown[0], crown[1], 0]);
  return { width: vb[0] - vt[0], height: feet.y + vc[1], left: vt[0], right: vb[0] };
})();

let buffer: HTMLCanvasElement | null = null;

/**
 * Draw the raven with a back-light: the bird is drawn once to a buffer, then composited with a tight, offset
 * light "shadow", so its upper-right edges catch a thin cold rim and the silhouette separates from an obsidian
 * page the way the brand mark's rim does.
 */
export function paintRaven(c: CanvasRenderingContext2D, pose: Pose, o: DrawOpts) {
  const cv = c.canvas;
  buffer ??= document.createElement("canvas");
  if (buffer.width !== cv.width || buffer.height !== cv.height) {
    buffer.width = cv.width;
    buffer.height = cv.height;
  }
  const b = buffer.getContext("2d")!;
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.clearRect(0, 0, buffer.width, buffer.height);
  drawRaven(b, pose, o);
  const px = o.dpr * Math.max(0.35, Math.min(1.3, o.scale));
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.shadowColor = "rgba(206,222,255,0.7)";
  c.shadowBlur = 1.2 * px;
  c.shadowOffsetX = 1 * px;
  c.shadowOffsetY = -1 * px;
  c.drawImage(buffer, 0, 0);
  c.restore();
}
