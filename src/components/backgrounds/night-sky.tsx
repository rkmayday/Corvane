"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { useReducedMotion } from "motion/react";
import { pointer } from "@/design/pointer";

/**
 * The site's world, after Atlas Motion (atlasmotion.com): one full-screen shader behind every page, a different
 * night scene per page, each moved by scroll in its own way.
 *
 * Scenes
 * 0 Descent (home): fall through moonlit cloud decks and come out above a sea of cloud.
 * 1 High moon (pricing): a sea of cloud under a high moon that climbs as you scroll.
 * 2 Aurora (how it works): curtains of aurora that gather and brighten as you scroll.
 * 3 Cloud sea (integrations, legal): a sea of moonlit cloud flowing toward you as you scroll.
 * 4 Moonrise (login, sign-up): a huge moon rising out of the clouds.
 * 5 Dim (the app): a small moon in the corner over a calm cloud sea, dimmed behind the work.
 *
 * The moon is the real Moon: NASA's LRO colour and elevation maps (public/textures, public domain) wrapped onto a
 * lit sphere, with crater relief and the Moon's flat, retroreflective brightness, and a glint path on the clouds below.
 * Rendered at reduced resolution; a single still frame with reduced motion.
 */

const VS = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FS = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform float uDescent;
uniform float uPage;
uniform float uScene;
uniform vec2 uPointer;
uniform vec4 uMeteor;
uniform float uMeteorT;
uniform float uDim;
uniform vec3 uMoon;
uniform sampler2D uMoonCol;
uniform sampler2D uMoonH;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
const mat2 R = mat2(0.8, -0.6, 0.6, 0.8);
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = R * p * 2.03 + 11.7; a *= 0.5; }
  return v;
}
float billow(vec2 p) {
  float v = 0.0, a = 0.55;
  for (int i = 0; i < 5; i++) { v += a * (1.0 - abs(noise(p) * 2.0 - 1.0)); p = R * p * 2.07 + 5.3; a *= 0.48; }
  return v;
}
float rfbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { float n = 1.0 - abs(noise(p) * 2.0 - 1.0); v += a * n * n; p = R * p * 2.1 + 3.7; a *= 0.5; }
  return v;
}
float ridge(float x, float seed) {
  float h = 0.0, a = 0.55, f = 1.0;
  for (int i = 0; i < 7; i++) {
    float n = 1.0 - abs(noise(vec2(x * f + seed, seed * 3.1)) * 2.0 - 1.0);
    h += a * n * n;
    f *= 2.07; a *= 0.47;
  }
  return h;
}

vec4 moonDisc(vec2 p, vec3 moon) {
  vec2 d = (p - moon.xy) / moon.z;
  float r2 = dot(d, d);
  if (r2 >= 1.0) return vec4(0.0);
  vec3 n = vec3(d.x, d.y, sqrt(1.0 - r2));
  float lon = atan(n.x, n.z) + 0.12 * sin(uTime * 0.015);
  float lat = asin(clamp(n.y, -1.0, 1.0));
  vec2 uv = vec2(lon / 6.28318 + 0.5, lat / 3.14159 + 0.5);
  vec3 albedo = texture2D(uMoonCol, uv).rgb;
  float h = texture2D(uMoonH, uv).r;
  float hx = texture2D(uMoonH, uv + vec2(1.0 / 1024.0, 0.0)).r - h;
  float hy = texture2D(uMoonH, uv + vec2(0.0, 1.0 / 512.0)).r - h;
  vec3 t = normalize(vec3(n.z, 0.0, -n.x));
  vec3 b = cross(n, t);
  vec3 nn = normalize(n - (t * hx + b * hy) * 9.0);
  vec3 L = normalize(vec3(-0.42, 0.22, 0.88));
  float mu0 = max(dot(n, L), 0.0);
  float ls = 2.0 * mu0 / (mu0 + n.z + 0.001);
  float relief = 0.55 + 0.9 * max(dot(nn, L), 0.0);
  float term = smoothstep(-0.02, 0.12, dot(n, L));
  vec3 col = albedo * 1.7 * ls * relief * term;
  col = pow(col, vec3(0.9)) * vec3(1.0, 0.99, 0.96);
  float edge = smoothstep(1.0, 0.985, sqrt(r2));
  return vec4(col, edge);
}

float deckDensity(vec2 p, float layer, float base) {
  vec2 q = p * (1.05 + layer * 0.45) + vec2(uTime * 0.005 * (1.0 + layer), layer * 9.1);
  float shape = billow(q * 0.75 + vec2(fbm(q * 0.6) * 0.8, 0.0));
  float floorMask = smoothstep(base - 0.15, base + 0.35, p.y + (fbm(vec2(p.x * 1.3, layer)) - 0.5) * 0.5);
  return smoothstep(0.5, 0.86, shape) * floorMask;
}
vec3 shadeCloud(float light, float dens, vec2 cp, vec2 moon) {
  float rim = smoothstep(0.35, 0.0, dens) * light;
  vec3 c = mix(vec3(0.05, 0.06, 0.12), vec3(0.2, 0.23, 0.36), light);
  c += vec3(0.62, 0.68, 0.85) * pow(light, 2.0) * 0.55 + vec3(0.75, 0.8, 0.95) * rim * 0.5;
  c *= 0.75 + 0.6 * exp(-length(cp - moon) * 1.6);
  c *= 0.9 + 0.2 * noise(vec2(cp.x * 26.0 + cp.y * 6.0, cp.y * 60.0));
  return c;
}

vec3 aurora(vec2 p, float strength) {
  vec3 acc = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float band = 0.06 + fi * 0.09 + 0.1 * sin(p.x * 1.2 + uTime * 0.04 + fi * 2.1) + (fbm(vec2(p.x * 1.4 + fi * 3.0, uTime * 0.03)) - 0.5) * 0.3;
    float d = p.y - band;
    float curtain = smoothstep(-0.01, 0.025, d) * exp(-max(d, 0.0) * (3.2 + fi * 1.5));
    float rays = 0.35 + 0.65 * fbm(vec2(p.x * 28.0 + fi * 7.0 + uTime * 0.08, d * 0.6));
    vec3 c = mix(vec3(0.15, 0.95, 0.62), vec3(0.5, 0.32, 0.95), clamp(d * 2.6, 0.0, 1.0));
    acc += c * curtain * rays * (0.55 - fi * 0.13);
  }
  return acc * strength;
}

void main() {
  vec2 frag = vUv * uRes;
  vec2 p = (frag - 0.5 * uRes) / uRes.y;
  float d = uDescent;
  float q = uPage;
  vec2 par = uPointer * 0.02;
  int scene = int(uScene + 0.5);

  vec3 col = mix(vec3(0.06, 0.08, 0.15), vec3(0.012, 0.016, 0.035), smoothstep(-0.5, 0.75, p.y));
  if (scene == 2) col = mix(vec3(0.02, 0.06, 0.08), vec3(0.008, 0.012, 0.03), smoothstep(-0.3, 0.7, p.y));

  vec2 moon = uMoon.xy + par * 0.4;
  float md = length(p - moon);
  col += vec3(0.2, 0.25, 0.4) * exp(-md / uMoon.z * 0.42) * 0.45 + vec3(0.55, 0.6, 0.75) * exp(-md / uMoon.z * 1.4) * 0.3;

  vec2 sp = (p + par * 0.3 + vec2(0.0, d * 0.2 + q * 0.15)) * 160.0;
  vec2 cell = floor(sp);
  float h = hash(cell);
  if (h > 0.991) {
    vec2 c = cell + vec2(hash(cell + 1.3), hash(cell + 7.1));
    float r = length(sp - c);
    float tw = 0.55 + 0.45 * sin(uTime * (0.8 + h * 4.0) + h * 70.0);
    float b = pow((h - 0.991) / 0.009, 3.0);
    col += vec3(0.82, 0.88, 1.0) * smoothstep(0.9, 0.0, r) * tw * (0.25 + 1.6 * b) * smoothstep(uMoon.z * 1.4, uMoon.z * 2.6, md);
  }

  if (scene == 2) col += aurora(p + par * 0.5, 0.55 + 0.75 * q);

  vec4 m = moonDisc(p, vec3(moon, uMoon.z));
  col = mix(col, m.rgb, m.a);

  // Below the horizon: a moonlit sea of cloud in perspective (no mountains). It flows toward you as you scroll.
  // On the descent it only appears once the camera is through the cloud decks.
  float horizon = (scene == 0 ? mix(-0.9, -0.12, smoothstep(0.45, 1.0, d)) : (scene == 4 ? -0.3 : -0.16)) + par.y;
  if (p.y < horizon) {
    float z = 0.28 / (horizon - p.y + 0.015);
    vec2 w = vec2(p.x * z + par.x * 2.0, z + q * 6.0 + d * 3.0 + uTime * 0.025);
    float b0 = billow(w * 0.55);
    float dens = smoothstep(0.38, 0.82, b0);
    float lit = clamp(billow(w * 0.55 + vec2(-0.06, 0.1)) - b0 + 0.55, 0.0, 1.0);
    float glint = exp(-abs(p.x - moon.x) * (2.5 + z * 0.1)) * smoothstep(20.0, 3.0, z);
    vec3 sea = mix(vec3(0.04, 0.05, 0.1), vec3(0.5, 0.56, 0.74), lit * 0.65);
    sea *= 0.65 + 0.7 * glint;
    sea = mix(sea, vec3(0.09, 0.11, 0.19), smoothstep(5.0, 24.0, z));
    float fade = smoothstep(0.0, 0.05, horizon - p.y);
    col = mix(col, sea, mix(0.7, 1.0, dens) * fade);
  }

  if (scene == 0) {
    vec2 toMoon = normalize(moon - p + 0.0001);
    for (int i = 2; i >= 0; i--) {
      float fi = float(i);
      float near = 2.0 - fi;
      float base = -0.75 + max(0.0, d - 0.22) * (2.2 + near * 0.9) - fi * 0.05;
      vec2 cp = vec2(p.x, p.y - d * (0.4 + near * 0.35)) + par * (1.0 + near);
      float cover = mix(0.45, 1.0, smoothstep(0.02, 0.16, d));
      float dens = deckDensity(cp, fi, base) * cover;
      if (dens > 0.001) {
        float occ = 0.0;
        for (int s = 1; s <= 3; s++) occ += deckDensity(cp + toMoon * 0.035 * float(s), fi, base);
        vec3 c = shadeCloud(exp(-occ * 1.1), dens, cp, moon);
        float pass = smoothstep(0.62 + fi * 0.12, 0.98, d);
        col = mix(col, c, dens * (1.0 - pass) * (0.85 + 0.15 * near / 2.0));
      }
    }
  }

  if (uMeteorT >= 0.0) {
    vec2 dir = normalize(uMeteor.zw);
    vec2 head = uMeteor.xy + dir * uMeteorT * 520.0;
    vec2 dd = vec2(frag.x, uRes.y - frag.y) - head;
    float along = dot(dd, -dir);
    float across = abs(dot(dd, vec2(-dir.y, dir.x)));
    float tail = smoothstep(220.0, 0.0, along) * step(0.0, along) * smoothstep(1.6, 0.0, across);
    col += vec3(0.75, 0.85, 1.0) * tail * sin(3.14159 * uMeteorT) * 0.8;
  }

  float vig = smoothstep(1.3, 0.3, length(p * vec2(0.8, 1.0)));
  col *= (0.6 + 0.4 * vig) * uDim;
  col += (hash(frag + uTime) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;

/** Which scene each page shows. */
function sceneFor(path: string, app: boolean) {
  if (app) return 5;
  if (path === "/") return 0;
  if (path.startsWith("/pricing")) return 1;
  if (path.startsWith("/how-it-works")) return 2;
  if (path.startsWith("/login") || path.startsWith("/signup") || path.startsWith("/auth")) return 4;
  return 3;
}

/** 0..1 descent for the home page: from the top of the page to the end of the [data-descent] section. */
function descentProgress() {
  const el = document.querySelector<HTMLElement>("[data-descent]");
  if (!el) return 0.95;
  const end = el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
  return Math.min(1, Math.max(0, window.scrollY / Math.max(1, end)));
}

export function NightSky({ dim = 1 }: { dim?: number }) {
  const reduce = useReducedMotion();
  const path = usePathname();
  const [host, setHost] = React.useState<HTMLElement | null>(null);
  const ref = React.useRef<HTMLCanvasElement>(null);
  const sceneRef = React.useRef(sceneFor(path, dim < 1));
  sceneRef.current = sceneFor(path, dim < 1);

  React.useEffect(() => setHost(document.body), []);

  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let disposed = false;
    let cleanup = () => {};
    void import("three").then((THREE) => {
      if (disposed) return;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
      const scale = Math.min(1, (window.devicePixelRatio || 1) * 0.72);
      renderer.setPixelRatio(scale);
      const scene = new THREE.Scene();
      const camera = new THREE.Camera();
      const loader = new THREE.TextureLoader();
      const moonCol = loader.load("/textures/moon-color.jpg", () => reduce && requestAnimationFrame(frame));
      moonCol.colorSpace = THREE.SRGBColorSpace;
      const moonH = loader.load("/textures/moon-height.jpg");
      for (const t of [moonCol, moonH]) {
        t.wrapS = THREE.RepeatWrapping;
        t.anisotropy = 4;
      }
      const uniforms = {
        uRes: { value: new THREE.Vector2(1, 1) },
        uTime: { value: 0 },
        uDescent: { value: 0 },
        uPage: { value: 0 },
        uScene: { value: sceneRef.current },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uMeteor: { value: new THREE.Vector4(0, 0, 1, 0.4) },
        uMeteorT: { value: -1 },
        uDim: { value: dim },
        uMoon: { value: new THREE.Vector3(0, 0, 0.15) },
        uMoonCol: { value: moonCol },
        uMoonH: { value: moonH },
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
      let nextMeteor = 3;
      let meteorStart = -1;
      let px = 0;
      let py = 0;
      let page = 0;
      const t0 = performance.now();
      function frame(now: number) {
        const t = (now - t0) / 1000;
        const vh = window.innerHeight;
        const aspect = window.innerWidth / vh;
        const fit = Math.min(1, aspect / 1.2);
        const sceneId = sceneRef.current;
        const target = Math.min(1, window.scrollY / Math.max(1, document.documentElement.scrollHeight - vh));
        page += (target - page) * 0.12;
        const d = sceneId === 0 ? descentProgress() : 0.95;
        uniforms.uTime.value = t;
        uniforms.uDescent.value = d;
        uniforms.uPage.value = page;
        uniforms.uScene.value = sceneId;
        const edge = (r: number) => Math.max(0, aspect * 0.5 - r - 0.08);
        switch (sceneId) {
          case 0:
            uniforms.uMoon.value.set(0.02, 0.06 + d * 0.3, 0.155 * fit);
            break;
          case 1:
            uniforms.uMoon.value.set(-edge(0.09) * 0.75, 0.32 + page * 0.2, 0.09 * fit);
            break;
          case 2:
            uniforms.uMoon.value.set(edge(0.06), 0.36 + page * 0.25, 0.06 * fit);
            break;
          case 3:
            uniforms.uMoon.value.set(edge(0.11) * 0.8, 0.24 + page * 0.2, 0.11 * fit);
            break;
          case 4:
            uniforms.uMoon.value.set(aspect > 1 ? aspect * 0.5 - 0.08 : 0, -0.12 + page * 0.25 + Math.min(0.12, t * 0.01), 0.4 * fit);
            break;
          default:
            uniforms.uMoon.value.set(aspect * 0.5 - 0.03, 0.47, 0.085);
        }
        const tx = pointer.active ? (pointer.x / window.innerWidth) * 2 - 1 : 0;
        const ty = pointer.active ? -((pointer.y / vh) * 2 - 1) : 0;
        px += (tx - px) * 0.05;
        py += (ty - py) * 0.05;
        uniforms.uPointer.value.set(px, py);
        if (meteorStart < 0 && t > nextMeteor) {
          meteorStart = t;
          uniforms.uMeteor.value.set(window.innerWidth * scale * (0.3 + Math.random() * 0.6), vh * scale * Math.random() * 0.3, -0.8 - Math.random() * 0.4, 0.45);
        }
        if (meteorStart >= 0) {
          const pr = (t - meteorStart) / 0.9;
          uniforms.uMeteorT.value = pr;
          if (pr >= 1) {
            meteorStart = -1;
            uniforms.uMeteorT.value = -1;
            nextMeteor = t + 5 + Math.random() * 7;
          }
        }
        renderer.render(scene, camera);
        if (!reduce) raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
        mat.dispose();
        quad.geometry.dispose();
        moonCol.dispose();
        moonH.dispose();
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
