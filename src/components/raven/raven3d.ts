import * as THREE from "three";
import { PERCHED, clamp01, type Pose } from "./pose";

/**
 * A common raven in real-time 3D.
 *
 * Bird space: x forward (toward the bill), y up, z toward the viewer's side. 1 unit = 1 CSS pixel at scale 1;
 * the bird is ~250 units bill to tail and ~470 across the wings.
 *
 * Anatomy, roughly back to front:
 * - a lofted body and head (superellipse sections) under the plumage, with a keeled, glossy bill and wet eyes;
 * - ~1,000 contour feathers laid over body and head like shingles, each a cambered vane;
 * - a wing skeleton (shoulder, elbow, wrist, hand) whose plane rotates on the beat, carrying 10 primaries (outer
 *   six emarginated: the raven's "fingers"), 12 secondaries, tertials, and three rows of coverts;
 * - a wedge tail of 12 rectrices, scaled legs and toes.
 * Every feather is textured with a generated vane (rachis, barbs, the odd split) and uses one physical material
 * with a cool, blue-violet sheen and tinted specular: black keratin whose gloss shifts as the light moves over it.
 */

type Sec = { x: number; top: number; bot: number; w: number };

const SHOULDER = new THREE.Vector3(22, 15, 17);
const BONES = { humerus: 40, forearm: 53, hand: 41 };
const NECK = new THREE.Vector3(44, 12, 0);
const HIP = new THREE.Vector3(-6, -20, 6);
const TAIL_BASE = new THREE.Vector3(-56, 3, 0);
const TAIL_LEN = 90;
const PRIMARY_LEN = [70, 78, 86, 94, 101, 107, 112, 113, 108, 92];
const N_SEC = 12;
const EYE = new THREE.Vector3(25, 14.5, 9.4);

const BODY: Sec[] = [
  { x: -65, top: 6, bot: 2, w: 1.1 },
  { x: -60, top: 11, bot: -6, w: 6.1 },
  { x: -50, top: 17, bot: -15, w: 11.4 },
  { x: -36, top: 22, bot: -24, w: 15.2 },
  { x: -18, top: 26, bot: -30, w: 17.5 },
  { x: 0, top: 28, bot: -32, w: 18.2 },
  { x: 18, top: 27, bot: -29, w: 16.7 },
  { x: 32, top: 25, bot: -21, w: 13.7 },
  { x: 42, top: 23, bot: -10, w: 10.6 },
  { x: 48, top: 20, bot: 0, w: 7.6 },
  { x: 52, top: 15, bot: 7, w: 2.3 },
];
const HEAD: Sec[] = [
  { x: -18, top: 10, bot: -18, w: 11 },
  { x: -6, top: 18, bot: -13, w: 12 },
  { x: 4, top: 22, bot: -9, w: 12.5 },
  { x: 14, top: 24.5, bot: -6, w: 12.5 },
  { x: 24, top: 23.5, bot: -2, w: 11 },
  { x: 31, top: 20, bot: 1.5, w: 8.5 },
  { x: 36, top: 16.5, bot: 3.5, w: 6 },
  { x: 39, top: 14, bot: 5, w: 2.5 },
];
const BILL: Sec[] = [
  { x: 33, top: 16.5, bot: 0, w: 6.2 },
  { x: 40, top: 16.8, bot: 0.4, w: 5.6 },
  { x: 48, top: 16.0, bot: 1.0, w: 4.6 },
  { x: 56, top: 13.4, bot: 1.8, w: 3.4 },
  { x: 62, top: 9.6, bot: 2.4, w: 2.2 },
  { x: 66.5, top: 5.8, bot: 2.9, w: 1.1 },
  { x: 69, top: 3.6, bot: 3.1, w: 0.3 },
];

// ---------- Deterministic randomness ----------

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---------- Sections ----------

/** Section at x, Catmull-Rom across the samples. */
function sectionAt(secs: Sec[], x: number): Sec {
  let i = 0;
  while (i < secs.length - 2 && x > secs[i + 1].x) i++;
  const a = secs[Math.max(0, i - 1)];
  const b = secs[i];
  const c = secs[i + 1];
  const d = secs[Math.min(secs.length - 1, i + 2)];
  const t = clamp01((x - b.x) / (c.x - b.x || 1));
  const cr = (p0: number, p1: number, p2: number, p3: number) =>
    0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  return { x, top: cr(a.top, b.top, c.top, d.top), bot: cr(a.bot, b.bot, c.bot, d.bot), w: Math.max(0.2, cr(a.w, b.w, c.w, d.w)) };
}

const spow = (v: number, p: number) => Math.sign(v) * Math.pow(Math.abs(v), p);

/** Point and outward normal on a superellipse section at angle `a` (0 = toward +z, PI/2 = top). */
function onSection(s: Sec, a: number, e: number) {
  const cy = (s.top + s.bot) / 2;
  const h = (s.top - s.bot) / 2;
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const p = 2 / e;
  const y = cy + h * spow(sa, p);
  const z = s.w * spow(ca, p);
  const n = new THREE.Vector3(0, (y - cy) / (h * h || 1), z / (s.w * s.w || 1)).normalize();
  return { p: new THREE.Vector3(s.x, y, z), n };
}

function loft(secs: Sec[], e: number, nAlong = 56, nRing = 32): THREE.BufferGeometry {
  const x0 = secs[0].x;
  const x1 = secs[secs.length - 1].x;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= nAlong; i++) {
    const s = sectionAt(secs, x0 + ((x1 - x0) * i) / nAlong);
    for (let j = 0; j <= nRing; j++) {
      const { p } = onSection(s, (j / nRing) * Math.PI * 2, e);
      pos.push(p.x, p.y, p.z);
      uv.push(i / nAlong, j / nRing);
    }
  }
  for (let i = 0; i < nAlong; i++) {
    for (let j = 0; j < nRing; j++) {
      const a = i * (nRing + 1) + j;
      const b = a + nRing + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// ---------- Feather textures and geometry ----------

/**
 * Paint a feather vane on a canvas: x runs root -> tip, y from the leading edge (top) to the trailing edge.
 * Base keratin black, fine barbs angled toward the tip, a tapering rachis, the occasional split in the vane, and
 * (contour feathers) a downy, broken base.
 */
function featherCanvas(kind: "flight" | "finger" | "contour"): HTMLCanvasElement {
  const W = kind === "contour" ? 256 : 512;
  const H = kind === "contour" ? 192 : 128;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const c = cv.getContext("2d")!;
  const r = rng(kind === "flight" ? 11 : kind === "finger" ? 23 : 37);
  const shaft = kind === "contour" ? H * 0.5 : H * 0.34;

  c.beginPath();
  if (kind === "flight") {
    c.moveTo(0, shaft - 3);
    c.bezierCurveTo(W * 0.3, shaft - H * 0.3, W * 0.8, shaft - H * 0.3, W * 0.97, shaft - H * 0.12);
    c.quadraticCurveTo(W * 1.0, shaft + H * 0.04, W * 0.96, shaft + H * 0.2);
    c.bezierCurveTo(W * 0.86, H * 0.99, W * 0.4, H * 0.99, W * 0.06, H * 0.72);
    c.lineTo(0, shaft + 6);
  } else if (kind === "finger") {
    c.moveTo(0, shaft - 3);
    c.bezierCurveTo(W * 0.25, shaft - H * 0.3, W * 0.5, shaft - H * 0.28, W * 0.6, shaft - H * 0.2);
    c.lineTo(W * 0.95, shaft - H * 0.07);
    c.quadraticCurveTo(W * 1.0, shaft + H * 0.02, W * 0.95, shaft + H * 0.12);
    c.lineTo(W * 0.62, shaft + H * 0.24);
    c.bezierCurveTo(W * 0.5, H * 0.98, W * 0.25, H * 0.98, W * 0.05, H * 0.74);
    c.lineTo(0, shaft + 6);
  } else {
    c.moveTo(W * 0.02, shaft - H * 0.12);
    c.bezierCurveTo(W * 0.35, H * 0.02, W * 0.85, H * 0.02, W * 0.98, shaft);
    c.bezierCurveTo(W * 0.85, H * 0.98, W * 0.35, H * 0.98, W * 0.02, shaft + H * 0.12);
  }
  c.closePath();
  c.save();
  c.clip();
  c.fillStyle = "#0b0c10";
  c.fillRect(0, 0, W, H);
  // Barbs: fine parallel lines leaving the rachis toward the tip on both vanes.
  const step = kind === "contour" ? 2.4 : 2.1;
  for (let x = -H; x < W + H; x += step) {
    const shade = 34 + r() * 26;
    c.strokeStyle = `rgba(${shade},${shade + 4},${shade + 16},${0.4 + r() * 0.35})`;
    c.lineWidth = 0.8 + r() * 0.5;
    const lead = kind === "contour" ? 0.75 : 0.55;
    c.beginPath();
    c.moveTo(x, shaft);
    c.lineTo(x + shaft * lead, 0);
    c.moveTo(x, shaft);
    c.lineTo(x + (H - shaft) * lead, H);
    c.stroke();
    // A split in the vane now and then.
    if (r() < 0.035) {
      c.strokeStyle = "rgba(0,0,0,0.95)";
      c.lineWidth = 1.6;
      c.beginPath();
      const up = r() < 0.4;
      c.moveTo(x + 6, shaft + (up ? -4 : 4));
      c.lineTo(x + 6 + (up ? shaft : H - shaft) * lead, up ? 0 : H);
      c.stroke();
    }
  }
  // Soft darkening toward the edges, as barbules thin out.
  const eg = c.createLinearGradient(0, 0, 0, H);
  eg.addColorStop(0, "rgba(0,0,0,0.45)");
  eg.addColorStop(shaft / H, "rgba(0,0,0,0)");
  eg.addColorStop(1, "rgba(0,0,0,0.5)");
  c.fillStyle = eg;
  c.fillRect(0, 0, W, H);
  c.restore();
  // Rachis: tapering, slightly lighter, with a thin highlight.
  c.beginPath();
  c.moveTo(0, shaft - 2.6);
  c.lineTo(W * 0.97, shaft - 0.4);
  c.lineTo(W * 0.97, shaft + 0.4);
  c.lineTo(0, shaft + 2.6);
  c.closePath();
  c.fillStyle = "#23262f";
  c.fill();
  c.strokeStyle = "rgba(120,130,160,0.35)";
  c.lineWidth = 0.7;
  c.beginPath();
  c.moveTo(0, shaft - 1.6);
  c.lineTo(W * 0.95, shaft - 0.3);
  c.stroke();
  if (kind === "contour") {
    // Downy base: break up the root third so overlapping feathers blend instead of showing hard edges.
    c.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 260; i++) {
      const x = r() * W * 0.32;
      const y = r() * H;
      c.fillStyle = `rgba(0,0,0,${0.5 + r() * 0.5})`;
      c.fillRect(x, y, 1 + r() * 3, 1 + r() * 2);
    }
    c.globalCompositeOperation = "source-over";
  }
  return cv;
}

function texture(cv: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A vane: u 0..1 root to tip (x), v -1..1 across (y, + leading side), cambered along its normal (z). */
function vaneGeometry(camber: number, droop: number, segU = 10, segV = 4) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segU; i++) {
    const u = i / segU;
    for (let j = 0; j <= segV; j++) {
      const v = -1 + (2 * j) / segV;
      const z = camber * (1 - v * v) * Math.sin(Math.PI * Math.min(1, u * 1.05)) - droop * u * u;
      pos.push(u, v, z);
      uv.push(u, (v + 1) / 2);
    }
  }
  for (let i = 0; i < segU; i++) {
    for (let j = 0; j < segV; j++) {
      const a = i * (segV + 1) + j;
      const b = a + segV + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function plumage(map: THREE.Texture) {
  return new THREE.MeshPhysicalMaterial({
    map,
    // The barbs double as relief, so light rakes across them like real vanes.
    bumpMap: map,
    bumpScale: 0.6,
    alphaTest: 0.45,
    alphaToCoverage: true,
    side: THREE.DoubleSide,
    roughness: 0.56,
    metalness: 0,
    // Night: feathers reflect only a little of the (studio) environment, or undersides go pale grey.
    envMapIntensity: 0.25,
    // Raven gloss is blue-violet. A tinted, weak specular plus a blue sheen gives it from every angle; thin-film
    // iridescence was tried and flares pale or orange at grazing angles, so it is not used.
    specularIntensity: 0.3,
    specularColor: new THREE.Color(0x8c93d6),
    sheen: 0.42,
    sheenColor: new THREE.Color(0x2a2c66),
    sheenRoughness: 0.45,
  });
}

// ---------- Small vector helpers ----------

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const inPlane = (u: THREE.Vector3, v: THREE.Vector3, th: number) => u.clone().multiplyScalar(Math.cos(th)).addScaledVector(v, Math.sin(th));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const sm = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

const _m = new THREE.Matrix4();
const _n = new THREE.Vector3();
/**
 * Matrix mapping the unit vane onto a feather: root R, axis A (unit), leading side B (unit). The third axis is
 * always A x B, so every instance matrix is right-handed (a mirrored instance would light inside out).
 */
function vaneMatrix(R: THREE.Vector3, A: THREE.Vector3, B: THREE.Vector3, _top: THREE.Vector3, len: number, wid: number) {
  const N = _n.copy(A).cross(B).normalize();
  return _m.set(
    A.x * len, B.x * wid, N.x * wid, R.x,
    A.y * len, B.y * wid, N.y * wid, R.y,
    A.z * len, B.z * wid, N.z * wid, R.z,
    0, 0, 0, 1,
  );
}

// ---------- The bird ----------

export class Raven3D {
  /** Position and scale go here. */
  readonly root = new THREE.Group();
  /** Facing: rotation.y 0 = facing right, PI = facing left. Also the twist into/out of the logo. */
  readonly yaw = new THREE.Group();
  private view = new THREE.Group();
  private body = new THREE.Group();
  private head = new THREE.Group();
  private bodyMesh: THREE.Mesh;
  private flight: THREE.InstancedMesh;
  private fingers: THREE.InstancedMesh;
  private coverts: THREE.InstancedMesh;
  private eyes: THREE.Mesh[] = [];
  private legParts: THREE.Mesh[] = [];
  private markers = { feet: new THREE.Object3D(), bill: new THREE.Object3D(), tail: new THREE.Object3D(), crown: new THREE.Object3D() };
  private disposables: { dispose(): void }[] = [];

  constructor() {
    this.root.add(this.view);
    // A constant three-quarter view: we look a little down on the bird and a little from in front.
    this.view.rotation.set(0.2, -0.14, 0);
    this.view.add(this.yaw);
    this.yaw.add(this.body);

    const flightTex = texture(featherCanvas("flight"));
    const fingerTex = texture(featherCanvas("finger"));
    const contourTex = texture(featherCanvas("contour"));
    const flightMat = plumage(flightTex);
    const fingerMat = plumage(fingerTex);
    const contourMat = plumage(contourTex);
    const skin = new THREE.MeshPhysicalMaterial({
      color: 0x07080b,
      roughness: 0.5,
      specularColor: new THREE.Color(0x6f84ff),
      sheen: 0.6,
      sheenColor: new THREE.Color(0x222c5c),
      sheenRoughness: 0.45,
    });
    const keratin = new THREE.MeshPhysicalMaterial({ color: 0x0b0c0f, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.22 });
    const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x050403, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 });
    const legMat = new THREE.MeshPhysicalMaterial({ color: 0x0e0f12, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.5 });
    const flightGeo = vaneGeometry(0.16, 0.06);
    const contourGeo = vaneGeometry(0.1, 0.05, 6, 4);
    this.disposables.push(flightTex, fingerTex, contourTex, flightMat, fingerMat, contourMat, skin, keratin, eyeMat, legMat, flightGeo, contourGeo);

    // Body and head under the plumage.
    const bodyGeo = loft(BODY, 2.3);
    this.bodyMesh = new THREE.Mesh(bodyGeo, skin);
    this.body.add(this.bodyMesh);
    this.head.position.copy(NECK);
    this.body.add(this.head);
    const headGeo = loft(
      HEAD.map((s) => ({ ...s })),
      2.2,
    );
    const billGeo = loft(BILL, 1.55, 40, 24);
    this.head.add(new THREE.Mesh(headGeo, skin));
    this.head.add(new THREE.Mesh(billGeo, keratin));
    this.disposables.push(bodyGeo, headGeo, billGeo);
    const eyeGeo = new THREE.SphereGeometry(3.1, 20, 14);
    this.disposables.push(eyeGeo);
    for (const side of [1, -1]) {
      const e = new THREE.Mesh(eyeGeo, eyeMat);
      e.position.set(EYE.x, EYE.y, EYE.z * side);
      this.head.add(e);
      this.eyes.push(e);
    }
    this.markers.bill.position.set(69, 3.4, 0);
    this.markers.crown.position.set(14, 25, 0);
    this.head.add(this.markers.bill, this.markers.crown);

    // Contour feathers over body and head: static, laid back like shingles.
    this.body.add(this.contourLayer(contourGeo, contourMat, BODY, 2.3, 1500, 41, (x) => {
      return { len: x > 38 ? 13 : 21, skip: false };
    }, 0.05));
    this.head.add(this.contourLayer(contourGeo, contourMat, HEAD, 2.2, 330, 77, (x, a) => {
      const p = onSection(sectionAt(HEAD, x), a, 2.2).p;
      const nearEye = Math.hypot(p.x - EYE.x, p.y - EYE.y) < 5.5 && Math.abs(p.z) > 5;
      return { len: x > 26 ? 6.5 : 9, skip: nearEye || x > 34 };
    }, 0.02));
    // Nasal bristles: short feathers lying forward over the base of the bill.
    {
      const n = 26;
      const mesh = new THREE.InstancedMesh(contourGeo, contourMat, n);
      const r = rng(5);
      for (let i = 0; i < n; i++) {
        const a = 0.5 + r() * 2.1;
        const x = 30 + r() * 6;
        const { p, n: nn } = onSection(sectionAt(HEAD, x), a, 2.2);
        const A = V(1, -0.18, 0).normalize();
        const B = nn.clone().cross(A).normalize();
        mesh.setMatrixAt(i, vaneMatrix(p.addScaledVector(nn, 0.3), A, B, nn, 9 + r() * 3, 2.2));
      }
      mesh.frustumCulled = false;
      this.head.add(mesh);
    }

    // Wings and tail: rebuilt every pose.
    this.flight = new THREE.InstancedMesh(flightGeo, flightMat, 2 * (4 + N_SEC + 3) + 12);
    this.fingers = new THREE.InstancedMesh(flightGeo, fingerMat, 2 * 6);
    this.coverts = new THREE.InstancedMesh(contourGeo, contourMat, 2 * (9 + 11 + 10 + 12 + 3 + 5) + 5);
    for (const m of [this.flight, this.fingers, this.coverts]) {
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      this.body.add(m);
    }

    // Legs: thigh, tarsus, three forward toes and a hind toe, per side.
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 10, 1);
    const thighGeo = new THREE.SphereGeometry(1, 14, 10);
    this.disposables.push(cyl, thighGeo);
    for (let s = 0; s < 2; s++) {
      const thigh = new THREE.Mesh(thighGeo, skin);
      this.yaw.add(thigh);
      this.legParts.push(thigh);
      for (let k = 0; k < 9; k++) {
        const seg = new THREE.Mesh(cyl, legMat);
        this.yaw.add(seg);
        this.legParts.push(seg);
      }
    }
    this.yaw.add(this.markers.feet);
    this.body.add(this.markers.tail);
    this.setPose(PERCHED);
  }

  private contourLayer(
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    secs: Sec[],
    e: number,
    count: number,
    seed: number,
    pick: (x: number, a: number) => { len: number; skip: boolean },
    tilt: number,
  ) {
    const r = rng(seed);
    const x0 = secs === HEAD ? -6 : secs[0].x + 3;
    const x1 = secs[secs.length - 1].x - 2;
    const mats: THREE.Matrix4[] = [];
    for (let tries = 0; mats.length < count && tries < count * 4; tries++) {
      const x = x0 + r() * (x1 - x0);
      const a = r() * Math.PI * 2;
      const { len, skip } = pick(x, a);
      if (skip) continue;
      const { p, n } = onSection(sectionAt(secs, x), a, e);
      // Lie back along the body, tips lifted a touch so each feather overlaps the one behind it.
      const A = V(-1, 0, 0).addScaledVector(n, tilt).normalize();
      const B = n.clone().cross(A).normalize();
      const N = A.clone().cross(B).normalize();
      const l = len * (0.85 + r() * 0.35);
      mats.push(vaneMatrix(p.addScaledVector(n, -0.2), A, B, N, l, l * 0.34).clone());
    }
    const mesh = new THREE.InstancedMesh(geo, mat, mats.length);
    mats.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.frustumCulled = false;
    return mesh;
  }

  /** Feet, bill tip, tail tip and crown in root space, for standing the bird on a ledge and fitting it to a perch. */
  measure() {
    this.root.updateMatrixWorld(true);
    const inv = this.root.matrixWorld.clone().invert();
    const get = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
    return { feet: get(this.markers.feet), bill: get(this.markers.bill), tail: get(this.markers.tail), crown: get(this.markers.crown) };
  }

  setPose(p: Pose) {
    this.body.rotation.set(p.roll, 0, p.pitch, "ZXY");
    const br = 1 + 0.012 * p.breathe;
    this.bodyMesh.scale.set(1, br, br);
    const rel = p.pitch * (1 - p.headStab) + p.head - p.pitch;
    this.head.rotation.set(0, p.headYaw, rel, "YZX");
    const blink = 1 - 0.9 * clamp01(p.blink);
    for (const e of this.eyes) e.scale.set(1, blink, 1);

    let fi = 0;
    let gi = 0;
    let ci = 0;
    const put = (mesh: THREE.InstancedMesh, i: number, R: THREE.Vector3, A: THREE.Vector3, B: THREE.Vector3, N: THREE.Vector3, len: number, wid: number, lift: number) => {
      // Each vane sits at its own slight twist about its shaft, so neighbours catch the light differently and the
      // wing reads as overlapping feathers, not one sheet.
      const twist = Math.sin((i + 1) * 91.7 + (mesh === this.coverts ? 3.1 : 0)) * 0.11;
      const Bt = B.clone().applyAxisAngle(A, twist);
      mesh.setMatrixAt(i, vaneMatrix(R.clone().addScaledVector(N, lift), A, Bt, N, len, wid));
    };

    for (const side of [1, -1] as const) {
      const e = clamp01(p.ext);
      const eP = sm(e * 1.15 - 0.1);
      const fwd = V(1, 0, 0);
      const uArm = V(0, Math.sin(p.flap), side * Math.cos(p.flap));
      const uHand = V(0, Math.sin(p.hand), side * Math.cos(p.hand));
      const nArm = side === 1 ? uArm.clone().cross(fwd) : fwd.clone().cross(uArm);
      const nHand = side === 1 ? uHand.clone().cross(fwd) : fwd.clone().cross(uHand);
      nArm.normalize();
      nHand.normalize();
      const sw = p.sweep;
      const th1 = lerp(-1.45, 0.28, e) + sw;
      const th2 = lerp(1.45, -0.06, e) + sw;
      const th3 = lerp(-1.6, -0.2, e) + sw * 0.6;
      const S = V(SHOULDER.x, SHOULDER.y, SHOULDER.z * side);
      const d1 = inPlane(uArm, fwd, th1);
      const elbow = S.clone().addScaledVector(d1, BONES.humerus);
      const d2 = inPlane(uArm, fwd, th2);
      const wrist = elbow.clone().addScaledVector(d2, BONES.forearm);
      const d3 = inPlane(uHand, fwd, th3);

      for (let i = 9; i >= 0; i--) {
        const f = i / 9;
        const root = wrist.clone().addScaledVector(d3, BONES.hand * (0.08 + 0.92 * f));
        const splay = i >= 5 ? (i - 4) * 0.045 + Math.sin(i * 7.3) * 0.03 : 0;
        const th = lerp(-1.6 + 0.012 * i, lerp(-1.5, -0.1, Math.pow(f, 0.85)) + sw * 0.5 + splay, eP);
        const A = inPlane(uHand, fwd, th);
        const B = inPlane(uHand, fwd, th + Math.PI / 2);
        const len = PRIMARY_LEN[i];
        const wid = lerp(11, 8.5, f);
        if (i >= 4) put(this.fingers, gi++, root, A, B, nHand, len, wid, 0.12 * (9 - i));
        else put(this.flight, fi++, root, A, B, nHand, len, wid, 0.12 * (9 - i));
      }
      for (let j = N_SEC - 1; j >= 0; j--) {
        const f = j / (N_SEC - 1);
        const root = wrist.clone().addScaledVector(d2, -BONES.forearm * f * 0.98);
        const th = lerp(lerp(-1.18, -1.48, f), lerp(-1.52, -1.86, f) + sw * 0.25, e);
        put(this.flight, fi++, root, inPlane(uArm, fwd, th), inPlane(uArm, fwd, th + Math.PI / 2), nArm, lerp(62, 55, f), 14, 1.4 + 0.1 * (N_SEC - j));
      }
      for (let j = 0; j < 3; j++) {
        const root = elbow.clone().addScaledVector(d1, -BONES.humerus * (0.15 + 0.22 * j));
        const th = lerp(-1.5, -2.05 - 0.08 * j, e);
        put(this.flight, fi++, root, inPlane(uArm, fwd, th), inPlane(uArm, fwd, th + Math.PI / 2), nArm, 48 - j * 4, 13, 3 + j * 0.3);
      }
      // Primary coverts (hand), then greater, median and lesser coverts (arm), then the alula.
      for (let i = 8; i >= 0; i--) {
        const f = i / 8;
        const root = wrist.clone().addScaledVector(d3, BONES.hand * (0.02 + 0.8 * f));
        const th = lerp(-1.6, lerp(-1.4, -0.5, f), eP);
        const A = inPlane(uHand, fwd, th);
        put(this.coverts, ci++, root.addScaledVector(A, -3), A, inPlane(uHand, fwd, th + Math.PI / 2), nHand, 31, 9, 2.6);
      }
      const rows = [
        [32, 5, 11, 4.2],
        [20, 13, 10, 5],
        [12, 19, 12, 5.8],
      ] as const;
      for (const [len, back, n, lift] of rows) {
        for (let j = n - 1; j >= 0; j--) {
          const f = j / (n - 1);
          const along = len === 12 ? lerp(-0.05, 1.25, f) : f;
          const root =
            along <= 1 ? wrist.clone().addScaledVector(d2, -BONES.forearm * along) : elbow.clone().addScaledVector(d1, -BONES.humerus * (along - 1) * 2.4);
          const wob = Math.sin(j * 12.9898 + len * 78.233) * 0.5;
          const th = lerp(lerp(-1.25, -1.5, f), lerp(-1.5, -1.9, f), e) + wob * 0.12;
          const A = inPlane(uArm, fwd, th);
          put(this.coverts, ci++, root.addScaledVector(A, -back * 0.25), A, inPlane(uArm, fwd, th + Math.PI / 2), nArm, len * (1 + wob * 0.22), len * 0.42, lift);
        }
      }
      for (let a = 0; a < 3; a++) {
        const th = th3 + 0.55 - a * 0.14;
        const A = inPlane(uHand, fwd, th);
        put(this.coverts, ci++, wrist.clone().addScaledVector(A, -2), A, inPlane(uHand, fwd, th + Math.PI / 2), nHand, 18 - a * 3, 5, 3.2);
      }
      // Scapulars over the wing root.
      for (let i = 0; i < 5; i++) {
        const R = V(26 - i * 7, 19 - i * 0.6, side * (6 + i));
        const A = V(-1, -0.08, side * 0.12).normalize();
        const B = V(0, 0.2, side).normalize();
        const N = side === 1 ? A.clone().cross(B).normalize() : B.clone().cross(A).normalize();
        put(this.coverts, ci++, R, A, B, N, 34 - i * 2, 11, 0.5);
      }
    }

    // Tail: wedge-shaped, central pair longest; closed it folds into a shallow V.
    const tp = p.tailPitch;
    const back = V(-Math.cos(tp), -Math.sin(tp), 0);
    const out = V(0, -0.7 * (1 - clamp01(p.tailFan)), 1).normalize();
    const top = back.clone().cross(out).normalize();
    if (top.y < 0) top.negate();
    const spread = lerp(0.07, 0.62, clamp01(p.tailFan));
    const order = Array.from({ length: 12 }, (_, i) => i).sort((a, b) => Math.abs(b - 5.5) - Math.abs(a - 5.5));
    order.forEach((i, rank) => {
      const off = (i - 5.5) / 5.5;
      const a = off * spread;
      const A = back.clone().multiplyScalar(Math.cos(a)).addScaledVector(out, Math.sin(a));
      const B = out.clone().multiplyScalar(Math.cos(a)).addScaledVector(back, -Math.sin(a));
      put(this.flight, fi++, TAIL_BASE.clone().addScaledVector(out, off * 3), A, B, top, TAIL_LEN - 36 * Math.pow(Math.abs(off), 1.25), 11, 0.15 * rank);
    });
    for (let i = 4; i >= 0; i--) {
      const off = (i - 2) / 2;
      const a = off * spread * 0.6;
      const A = back.clone().multiplyScalar(Math.cos(a)).addScaledVector(out, Math.sin(a));
      const B = out.clone().multiplyScalar(Math.cos(a)).addScaledVector(back, -Math.sin(a));
      put(this.coverts, ci++, TAIL_BASE.clone().add(V(10, 4, off * 3)), A, B, top, 34, 12, 2.2);
    }
    this.markers.tail.position.copy(TAIL_BASE).addScaledVector(back, TAIL_LEN);

    this.flight.count = fi;
    this.fingers.count = gi;
    this.coverts.count = ci;
    this.flight.instanceMatrix.needsUpdate = true;
    this.fingers.instanceMatrix.needsUpdate = true;
    this.coverts.instanceMatrix.needsUpdate = true;

    this.legs(p);
  }

  private legs(p: Pose) {
    const cp = Math.cos(p.pitch);
    const sp = Math.sin(p.pitch);
    const cr = Math.cos(p.roll);
    const sr = Math.sin(p.roll);
    const rot = (v: THREE.Vector3) => {
      const y1 = v.y * cr - v.z * sr;
      return V(v.x * cp - y1 * sp, v.x * sp + y1 * cp, v.y * sr + v.z * cr);
    };
    const feet = V();
    let k = 0;
    for (const side of [1, -1] as const) {
      const hip = V(HIP.x, HIP.y, HIP.z * side);
      const hipW = rot(hip);
      const tucked = rot(hip.clone().add(V(-34, -6, 0)));
      const stand = V(hipW.x + 6 + side * 2, hipW.y - 46 + p.crouch * 14, hipW.z);
      const reach = rot(hip.clone().add(V(28, -30, 0))).add(V(0, -6, 0));
      const foot = p.legs <= 1 ? tucked.clone().lerp(stand, sm(p.legs)) : stand.clone().lerp(reach, sm(p.legs - 1));
      feet.add(foot);
      const ankle = hipW.clone().lerp(foot, 0.32);
      const thigh = this.legParts[k++];
      thigh.position.copy(hipW).lerp(ankle, 0.45);
      thigh.scale.set(10, 7, 7);
      thigh.rotation.set(0, 0, Math.atan2(ankle.y - hipW.y, ankle.x - hipW.x));
      this.segment(this.legParts[k++], ankle, foot, 1.9);
      const open = p.legs > 1 ? sm(p.legs - 1) : 0;
      const curl = 1 - sm(p.legs);
      const fa = lerp(lerp(-0.12, 0.3, open), -2.3, curl);
      const toes = [
        [fa - 0.25, 13, 0.35],
        [fa, 15, 0],
        [fa + 0.25, 12, -0.35],
        [lerp(Math.PI + 0.1, 0.9, curl), 10, 0],
      ];
      for (const [ang, len, spread] of toes) {
        const mid = foot.clone().add(V(Math.cos(ang) * len * 0.55, Math.sin(ang) * len * 0.55, spread * 6));
        const tip = foot.clone().add(V(Math.cos(ang) * len, Math.sin(ang) * len - 2.5, spread * 9));
        this.segment(this.legParts[k++], foot, mid, 1.3);
        this.segment(this.legParts[k++], mid, tip, 0.9);
      }
    }
    this.markers.feet.position.copy(feet.multiplyScalar(0.5));
  }

  private segment(m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, r: number) {
    const d = b.clone().sub(a);
    const len = d.length() || 0.001;
    m.position.copy(a).addScaledVector(d, 0.5);
    m.scale.set(r, len, r);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.multiplyScalar(1 / len));
  }

  dispose() {
    for (const d of this.disposables) d.dispose();
    this.flight.dispose();
    this.fingers.dispose();
    this.coverts.dispose();
  }
}
