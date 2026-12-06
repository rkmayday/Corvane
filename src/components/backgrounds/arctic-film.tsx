"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "motion/react";
import { pointer } from "@/design/pointer";

/**
 * The site's background: every page is a short arctic film you scroll through, after atlasmotion.com.
 *
 * Each page has a sequence of shots (real photographs, public/arctic, credits in its CREDITS.md). Scrolling moves
 * through them: each shot has its own slow camera move (push-in and drift), and the cut to the next (the last 38%
 * of a shot) assembles the new image like a puzzle: tiles slide into place one by one, their seams catching light. On top, always:
 * - snowfall in three depths, falling with the wind, streaking when you scroll fast;
 * - the aurora in the photographs ripples, as real aurora does;
 * - daylight shots are graded day-for-night, everything gets a cold film grade, grain and a vignette;
 * - the pointer adds a little parallax.
 * One full-screen shader at reduced resolution; a single still frame with reduced motion.
 */

type Shot = {
  src: string;
  /** 0: night photograph as shot, 1: daylight graded to night. */
  night: number;
  /** How much aurora there is to animate (0..1). */
  aurora: number;
  /** Base snowfall for this shot (0 none .. 1 blizzard). */
  snow: number;
  /** Exposure lift for dark originals (1 = as shot). */
  exp?: number;
  /** Camera at the start and end of the shot: zoom, x, y (fractions of the frame). */
  from: [number, number, number];
  to: [number, number, number];
};

const S = {
  alaska: "/arctic/aurora-alaska.jpg",
  lake: "/arctic/aurora-lake.jpg",
  arc: "/arctic/aurora-arc.jpg",
  birch: "/arctic/birch.jpg",
  tornetrask: "/arctic/tornetrask.jpg",
  teepee: "/arctic/teepee.jpg",
  strand: "/arctic/strand.jpg",
  camp: "/arctic/camp.jpg",
  teepees: "/arctic/teepees.jpg",
};

/**
 * Every shot is a real night photograph, as shot (no day-for-night). Each page opens on its own image; a few
 * reappear later in other films, like a recurring location.
 */
const FILMS: Record<string, Shot[]> = {
  home: [
    { src: S.alaska, night: 0, aurora: 1, snow: 0.22, from: [1.0, 0, 0], to: [1.16, 0.02, -0.03] },
    { src: S.birch, night: 0, aurora: 1, snow: 0.3, from: [1.14, 0.03, -0.02], to: [1.02, -0.02, 0] },
    { src: S.camp, night: 0, aurora: 1, snow: 0.15, from: [1.0, -0.03, 0.02], to: [1.18, 0.03, -0.02] },
    { src: S.teepees, night: 0, aurora: 1, snow: 0.25, from: [1.2, 0, -0.03], to: [1.04, 0, 0] },
  ],
  how: [
    { src: S.tornetrask, exp: 1.7, night: 0, aurora: 1, snow: 0.2, from: [1.05, 0.04, -0.06], to: [1.2, 0.0, -0.08] },
    { src: S.arc, exp: 3.2, night: 0, aurora: 1, snow: 0.3, from: [1.12, 0.02, 0], to: [1.0, -0.02, 0] },
  ],
  integrations: [
    { src: S.teepee, night: 0, aurora: 1, snow: 0.2, from: [1.0, 0.04, -0.06], to: [1.14, 0.02, -0.04] },
    { src: S.lake, exp: 3.4, night: 0, aurora: 1, snow: 0.25, from: [1.12, 0.02, 0], to: [1.0, -0.02, 0] },
  ],
  pricing: [
    { src: S.strand, exp: 2.4, night: 0, aurora: 1, snow: 0.18, from: [1.1, 0.12, -0.02], to: [1.3, 0.14, -0.06] },
    { src: S.camp, night: 0, aurora: 1, snow: 0.2, from: [1.16, 0, 0], to: [1.02, 0.02, 0] },
  ],
  legal: [
    { src: S.lake, exp: 3.4, night: 0, aurora: 1, snow: 0.25, from: [1.05, 0, 0], to: [1.18, 0.02, 0] },
    { src: S.strand, exp: 2.4, night: 0, aurora: 1, snow: 0.2, from: [1.2, 0.12, 0], to: [1.1, 0.1, 0] },
  ],
  login: [{ src: S.teepees, night: 0, aurora: 1, snow: 0.3, from: [1.05, 0, 0], to: [1.15, 0.02, -0.02] }],
  app: [{ src: S.strand, exp: 2.2, night: 0, aurora: 1, snow: 0.1, from: [1.15, 0.12, 0], to: [1.22, 0.13, 0] }],
};

function filmFor(path: string, app: boolean) {
  if (app) return "app";
  if (path === "/") return "home";
  if (path.startsWith("/how-it-works")) return "how";
  if (path.startsWith("/integrations")) return "integrations";
  if (path.startsWith("/pricing")) return "pricing";
  if (path.startsWith("/login") || path.startsWith("/signup") || path.startsWith("/auth")) return "login";
  return "legal";
}

const VS = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FS = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform float uVel;          // scroll speed, 0..1
uniform vec2 uPointer;
uniform float uDim;
uniform sampler2D uA;        // current shot
uniform sampler2D uB;        // next shot
uniform float uMix;          // crossfade A -> B
uniform float uSquall;       // 0..1, the snow squall at a cut
uniform vec2 uAspect;        // image aspects of A, B
uniform vec4 uCamA;          // zoom, x, y, unused
uniform vec4 uCamB;
uniform vec4 uFxA;           // night, aurora, snow, exposure
uniform vec4 uFxB;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}

// Cover-fit the image to the screen, then apply the shot's camera (zoom about the centre, drift) and parallax.
vec2 frameUv(vec2 uv, float imgAspect, vec4 cam) {
  float sa = uRes.x / uRes.y;
  vec2 s = sa > imgAspect ? vec2(1.0, imgAspect / sa) : vec2(sa / imgAspect, 1.0);
  vec2 c = (uv - 0.5) * s / cam.x + 0.5 + cam.yz + uPointer * 0.006;
  return c;
}

vec3 shot(sampler2D tex, vec2 uv, float imgAspect, vec4 cam, vec4 fx) {
  vec2 f = frameUv(uv, imgAspect, cam);
  vec3 c = texture2D(tex, f).rgb * fx.w;
  // Aurora ripples: where the photograph is green and bright, the light shimmers and drifts.
  float green = clamp((c.g - max(c.r, c.b)) * 4.0, 0.0, 1.0) * fx.y;
  if (green > 0.01) {
    vec2 w = vec2(fbm(f * vec2(6.0, 2.0) + uTime * 0.08), fbm(f * vec2(5.0, 2.5) - uTime * 0.06)) - 0.5;
    vec3 c2 = texture2D(tex, f + w * 0.012 * green).rgb * fx.w;
    c = mix(c, c2, green) * (1.0 + 0.18 * green * sin(uTime * 0.7 + f.x * 9.0 + fbm(f * 3.0) * 4.0));
  }
  // Day-for-night: daylight ice becomes cold blue night, keeping its form.
  float lum = dot(c, vec3(0.299, 0.587, 0.114));
  vec3 night = vec3(0.32, 0.46, 0.72) * pow(lum, 1.25) * 0.62 + vec3(0.0, 0.006, 0.02);
  c = mix(c, night, fx.x);
  return c;
}

// Snowfall: a layer of soft flakes at one depth, falling with the wind; streaks with scroll speed.
float flakes(vec2 uv, float depth, float density, float t) {
  float scale = mix(14.0, 60.0, depth);
  vec2 wind = vec2(0.18 + 0.12 * sin(t * 0.13 + depth * 3.0), -1.0);
  vec2 p = uv * vec2(uRes.x / uRes.y, 1.0) * scale - wind * t * mix(1.9, 0.9, depth) * (1.0 + uVel * 2.0);
  p.x += sin(p.y * 0.35 + t * 0.6 + depth * 7.0) * 0.35;
  vec2 cell = floor(p);
  vec2 f = fract(p) - 0.5;
  float h = hash(cell + depth * 17.0);
  if (h > density) return 0.0;
  vec2 o = vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5;
  vec2 d = f - o * 0.7;
  d.y /= 1.15 + uVel * 5.0 * (1.0 - depth);   // a little fall blur, a streak when you scroll fast
  float size = 0.4 + 0.9 * hash(cell + 11.3);
  float r = mix(0.075, 0.035, depth) * size;
  float soft = mix(0.05, 0.5, depth);          // near flakes are out of focus
  return smoothstep(r, r * soft, length(d)) * mix(0.55, 0.8, depth) * (0.5 + 0.5 * size);
}

void main() {
  vec2 uv = vUv;
  vec3 a = shot(uA, uv, uAspect.x, uCamA, uFxA);
  // The cut: the next shot assembles like a puzzle. The frame is a grid of tiles; each, at its own moment, slides
  // a short way into place and settles, so the new image comes together piece by piece.
  vec2 grid = vec2(9.0, 5.0) * vec2(uRes.x / uRes.y / 1.6, 1.0);
  vec2 tile = floor(uv * grid);
  float order = hash(tile + 3.7) * 0.55 + (tile.x / grid.x) * 0.3 + (1.0 - tile.y / grid.y) * 0.15;
  float tt = smoothstep(order * 0.75, order * 0.75 + 0.25, uMix);
  vec2 dir = normalize(vec2(hash(tile + 1.1), hash(tile + 9.2)) - 0.5 + 0.0001);
  vec3 bt = shot(uB, uv + dir * (1.0 - tt) * 0.035, uAspect.y, uCamB, uFxB);
  vec3 col = mix(a, bt, tt);
  // Seams catch the light while the puzzle is forming.
  vec2 cellUv = fract(uv * grid);
  float seam = (1.0 - smoothstep(0.0, 0.012 * grid.x, min(min(cellUv.x, 1.0 - cellUv.x), min(cellUv.y, 1.0 - cellUv.y)) * 1.0));
  // Only a tile in motion shows its edge, like a piece clicking into place.
  col += vec3(0.78, 0.92, 1.0) * seam * tt * (1.0 - tt) * 4.0 * 0.22;

  // Cold film grade: slight S-curve, blue-teal shadows, a breath of contrast.
  col = col * col * (3.0 - 2.0 * col) * 0.35 + col * 0.65;
  col = mix(col, col * vec3(0.86, 0.97, 1.08), 0.5);

  // The squall at a cut: driven snow haze that whites the frame out, then clears.
  float squall = uSquall;

  // Snow in three depths.
  float snow = min(1.0, mix(uFxA.z, uFxB.z, uMix) + squall * 0.15);
  float t = uTime;
  float s = 0.0;
  s += flakes(uv, 0.0, 0.008 + 0.03 * snow, t);
  s += flakes(uv, 0.5, 0.06 + 0.2 * snow, t);
  s += flakes(uv, 1.0, 0.1 + 0.4 * snow, t);
  col += vec3(0.85, 0.9, 1.0) * s * (0.55 + 0.4 * snow);

  // Vignette, dim (the app), grain.
  vec2 v = uv - 0.5;
  col *= mix(1.0, smoothstep(0.95, 0.25, length(v * vec2(1.1, 1.0))), 0.75);
  col *= uDim;
  col += (hash(uv * uRes + fract(uTime) * 100.0) - 0.5) * 0.035;
  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

export function ArcticFilm({ dim = 1 }: { dim?: number }) {
  const reduce = useReducedMotion();
  const path = usePathname();
  const [host, setHost] = React.useState<HTMLElement | null>(null);
  const ref = React.useRef<HTMLCanvasElement>(null);
  const filmRef = React.useRef(FILMS[filmFor(path, dim < 1)]);
  filmRef.current = FILMS[filmFor(path, dim < 1)];

  React.useEffect(() => setHost(document.body), []);

  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let disposed = false;
    let cleanup = () => {};
    void import("three").then((THREE) => {
      if (disposed) return;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
      const scale = Math.min(1.25, window.devicePixelRatio || 1);
      renderer.setPixelRatio(scale);
      const scene = new THREE.Scene();
      const camera = new THREE.Camera();
      const loader = new THREE.TextureLoader();
      const cache = new Map<string, InstanceType<typeof THREE.Texture>>();
      const blank = new THREE.DataTexture(new Uint8Array([4, 6, 12, 255]), 1, 1);
      blank.needsUpdate = true;
      const tex = (src: string) => {
        let t = cache.get(src);
        if (!t) {
          t = loader.load(src, () => reduce && requestAnimationFrame(frame));
          t.colorSpace = THREE.SRGBColorSpace;
          t.minFilter = THREE.LinearMipmapLinearFilter;
          t.anisotropy = 4;
          cache.set(src, t);
        }
        return t;
      };
      const aspect = (t: InstanceType<typeof THREE.Texture>) => {
        const img = t.image as { width?: number; height?: number } | undefined;
        return img?.width && img?.height ? img.width / img.height : 1.5;
      };
      const uniforms = {
        uRes: { value: new THREE.Vector2(1, 1) },
        uTime: { value: 0 },
        uVel: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uDim: { value: dim },
        uA: { value: blank as InstanceType<typeof THREE.Texture> },
        uB: { value: blank as InstanceType<typeof THREE.Texture> },
        uMix: { value: 0 },
        uSquall: { value: 0 },
        uAspect: { value: new THREE.Vector2(1.5, 1.5) },
        uCamA: { value: new THREE.Vector4(1, 0, 0, 0) },
        uCamB: { value: new THREE.Vector4(1, 0, 0, 0) },
        uFxA: { value: new THREE.Vector4(0, 0, 0, 0) },
        uFxB: { value: new THREE.Vector4(0, 0, 0, 0) },
      };
      const mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms, depthTest: false, depthWrite: false });
      const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
      scene.add(quad);

      const resize = () => {
        renderer.setSize(window.innerWidth, window.innerHeight, false);
        uniforms.uRes.value.set(window.innerWidth * scale, window.innerHeight * scale);
      };
      resize();
      window.addEventListener("resize", resize);

      let raf = 0;
      let page = 0;
      let lastY = window.scrollY;
      let vel = 0;
      let px = 0;
      let py = 0;
      const t0 = performance.now();
      const cam = (shotDef: Shot, local: number, out: InstanceType<typeof THREE.Vector4>) => {
        const e = local * local * (3 - 2 * local);
        out.set(
          shotDef.from[0] + (shotDef.to[0] - shotDef.from[0]) * e,
          shotDef.from[1] + (shotDef.to[1] - shotDef.from[1]) * e,
          shotDef.from[2] + (shotDef.to[2] - shotDef.from[2]) * e,
          0,
        );
      };
      function frame(now: number) {
        const film = filmRef.current;
        const vh = window.innerHeight;
        const y = window.scrollY;
        const target = Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - vh));
        page += (target - page) * 0.1;
        vel += (Math.min(1, Math.abs(y - lastY) / 60) - vel) * 0.15;
        lastY = y;

        // Position in the film: shot i, with the last 30% of each shot spent cutting to the next.
        const n = film.length;
        const pos = Math.min(n - 1, page * (n - 1 + 0.0001) * 1.0);
        const i = Math.min(n - 1, Math.floor(pos));
        const j = Math.min(n - 1, i + 1);
        const local = pos - i;
        const cut = n > 1 && i < n - 1 ? Math.min(1, Math.max(0, (local - 0.62) / 0.38)) : 0;
        const A = film[i];
        const B = film[j];
        const ta = tex(A.src);
        const tb = tex(B.src);
        uniforms.uA.value = ta.image ? ta : blank;
        uniforms.uB.value = tb.image ? tb : blank;
        uniforms.uAspect.value.set(aspect(ta), aspect(tb));
        cam(A, Math.min(1, local), uniforms.uCamA.value);
        cam(B, Math.max(0, local - 0.62) * 0.3, uniforms.uCamB.value);
        uniforms.uFxA.value.set(A.night, A.aurora, A.snow, A.exp ?? 1);
        uniforms.uFxB.value.set(B.night, B.aurora, B.snow, B.exp ?? 1);
        uniforms.uMix.value = cut;
        uniforms.uSquall.value = Math.sin(Math.PI * cut) * (n > 1 ? 1 : 0);
        uniforms.uTime.value = (now - t0) / 1000;
        uniforms.uVel.value = vel;
        const tx = pointer.active ? (pointer.x / window.innerWidth) * 2 - 1 : 0;
        const ty = pointer.active ? (pointer.y / vh) * 2 - 1 : 0;
        px += (tx - px) * 0.05;
        py += (ty - py) * 0.05;
        uniforms.uPointer.value.set(px, py);
        // Preload the rest of the film.
        for (const s of film) tex(s.src);
        renderer.render(scene, camera);
        if (!reduce) raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
        mat.dispose();
        quad.geometry.dispose();
        cache.forEach((t) => t.dispose());
        blank.dispose();
        renderer.dispose();
      };
    });
    return () => {
      disposed = true;
      cleanup();
    };
  }, [host, reduce, dim]);

  if (!host) return null;
  return createPortal(
    <canvas ref={ref} aria-hidden className="pointer-events-none h-screen w-screen" style={{ position: "fixed", inset: 0, zIndex: -1 }} />,
    host,
  );
}
