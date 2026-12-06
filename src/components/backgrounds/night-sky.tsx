"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "motion/react";
import { pointer } from "@/design/pointer";

/**
 * The site's world, after Atlas Motion's descent through painted clouds (atlasmotion.com), at night. Mounted by
 * the marketing layout and the app shell (dimmed there).
 *
 * One full-screen shader: a moonlit night sky with stars, a large moon, three decks of painterly clouds and three
 * mountain ridges. Scrolling through the hero and the [data-descent] section flies the camera down through the
 * cloud decks (they swell, part and slide past) until the clouds clear above moonlit ridges. The pointer adds a
 * little parallax; stars twinkle; now and then a meteor crosses. Rendered at reduced resolution (it is all soft
 * shapes) and once with reduced motion. Mounted at the back of <body>, under the pointer light and grain.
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
uniform float uDescent;  // 0 top of the page .. 1 below the clouds
uniform float uScroll;   // px, for gentle parallax after the descent
uniform vec2 uPointer;   // -1..1
uniform vec4 uMeteor;
uniform float uMeteorT;
uniform float uDim;      // 1 full, lower in the app so work UI stays calm
uniform vec3 uMoon;      // x, y (screen units, y up) and radius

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
// Billowy noise: puffy, rounded lobes like cumulus.
float billow(vec2 p) {
  float v = 0.0, a = 0.55;
  for (int i = 0; i < 5; i++) { v += a * (1.0 - abs(noise(p) * 2.0 - 1.0)); p = R * p * 2.07 + 5.3; a *= 0.48; }
  return v;
}
float ridge(float x, float seed) {
  float h = 0.0, a = 0.55, f = 1.0;
  for (int i = 0; i < 6; i++) {
    float n = 1.0 - abs(noise(vec2(x * f + seed, seed * 3.1)) * 2.0 - 1.0);
    h += a * n * n;
    f *= 2.07; a *= 0.47;
  }
  return h;
}

// Cloud density for a deck: big rounded masses with a soft base that lifts away as the camera descends.
float cloudDensity(vec2 p, float layer, float base) {
  vec2 q = p * (1.05 + layer * 0.45) + vec2(uTime * 0.005 * (1.0 + layer), layer * 9.1);
  float shape = billow(q * 0.75 + vec2(fbm(q * 0.6) * 0.8, 0.0));
  float floorMask = smoothstep(base - 0.15, base + 0.35, p.y + (fbm(vec2(p.x * 1.3, layer)) - 0.5) * 0.5);
  return smoothstep(0.5, 0.86, shape) * floorMask;
}

void main() {
  vec2 frag = vUv * uRes;
  vec2 p = (frag - 0.5 * uRes) / uRes.y; // y up, aspect-correct
  float d = uDescent;
  vec2 par = uPointer * 0.02;

  // Sky: deep blue night, luminous around the moon and toward the horizon haze.
  vec3 col = mix(vec3(0.06, 0.08, 0.15), vec3(0.012, 0.016, 0.035), smoothstep(-0.5, 0.75, p.y));

  // Moon: behind the raven on the home page, upper right elsewhere (placed from JS).
  vec2 moon = uMoon.xy + par * 0.4;
  float md = length(p - moon);
  float R0 = uMoon.z;
  col += vec3(0.2, 0.25, 0.4) * exp(-md * 2.6) * 0.55 + vec3(0.55, 0.6, 0.75) * exp(-md * 9.0) * 0.35;
  float disc = smoothstep(R0, R0 - 0.004, md);
  vec2 mp = (p - moon) / R0;
  float maria = smoothstep(0.45, 0.75, fbm(mp * 2.6 + 3.0)) * 0.22 + fbm(mp * 9.0) * 0.08;
  float limb = 1.0 - pow(clamp(length(mp), 0.0, 1.0), 6.0) * 0.25;
  col = mix(col, vec3(0.93, 0.94, 0.97) * (1.0 - maria) * limb, disc);

  // Stars: sparse, varied, twinkling; fade into the moon's glow.
  vec2 sp = (p + par * 0.3 + vec2(0.0, d * 0.2 + uScroll * 0.00003)) * 160.0;
  vec2 cell = floor(sp);
  float h = hash(cell);
  if (h > 0.991) {
    vec2 c = cell + vec2(hash(cell + 1.3), hash(cell + 7.1));
    float r = length(sp - c);
    float tw = 0.55 + 0.45 * sin(uTime * (0.8 + h * 4.0) + h * 70.0);
    float b = pow((h - 0.991) / 0.009, 3.0);
    col += vec3(0.82, 0.88, 1.0) * smoothstep(0.9, 0.0, r) * tw * (0.25 + 1.6 * b) * smoothstep(0.25, 0.45, md);
  }

  // Mountains: three ridges rise into view as the clouds clear. Moonlit faces, snow on the peaks, haze between.
  for (int k = 2; k >= 0; k--) {
    float fk = float(k);
    float base = mix(-1.05, -0.38 + fk * 0.12, smoothstep(0.3, 1.0, d)) - fk * 0.05;
    float x = p.x * (1.3 - fk * 0.25) + par.x * (1.5 + fk) + fk * 13.0;
    float top = base + ridge(x * 1.2, fk * 5.0) * (0.36 - fk * 0.08);
    if (p.y < top) {
      // Moonlit faces: diagonal strata running down from the ridge, lit on the side facing the moon.
      float side = sign(moon.x - p.x);
      float strata = fbm(vec2(x * 3.2 + (top - p.y) * 2.4 * side, (top - p.y) * 5.0 + fk * 3.0));
      float lit = smoothstep(0.48, 0.72, strata);
      float nearTop = smoothstep(top - 0.22, top, p.y);
      vec3 rock = mix(vec3(0.015, 0.02, 0.035), vec3(0.05, 0.06, 0.1), fk / 2.0);
      float snow = smoothstep(0.55, 0.75, fbm(vec2(x * 7.0, p.y * 11.0))) * nearTop;
      rock += vec3(0.45, 0.5, 0.68) * (lit * nearTop * 0.35 + snow * lit * 0.5) * (1.0 - fk * 0.25);
      rock = mix(rock, vec3(0.08, 0.1, 0.17), fk * 0.3);
      col = rock;
    }
  }
  col += vec3(0.1, 0.12, 0.2) * smoothstep(-0.25, -0.9, p.y) * smoothstep(0.4, 1.0, d) * 0.5;

  // Cloud decks, far to near. They fill the screen early in the descent and lift away; near decks move faster.
  vec2 toMoon = normalize(moon - p + 0.0001);
  for (int i = 2; i >= 0; i--) {
    float fi = float(i);
    float near = 2.0 - fi;
    // Thin around the hero so its copy stays clear, thickest just after it, then lifting away for the ridges.
    float base = -0.75 + max(0.0, d - 0.22) * (2.2 + near * 0.9) - fi * 0.05;
    vec2 cp = vec2(p.x, p.y - d * (0.4 + near * 0.35)) + par * (1.0 + near);
    float cover = mix(0.45, 1.0, smoothstep(0.02, 0.16, d));
    float dens = cloudDensity(cp, fi, base) * cover;
    if (dens > 0.001) {
      // Light marches toward the moon: thin edges facing it glow silver, thick cores stay deep indigo.
      float occ = 0.0;
      for (int s = 1; s <= 3; s++) occ += cloudDensity(cp + toMoon * 0.035 * float(s), fi, base);
      float light = exp(-occ * 1.1);
      float rim = smoothstep(0.35, 0.0, dens) * light;
      vec3 shade = mix(vec3(0.05, 0.06, 0.12), vec3(0.2, 0.23, 0.36), light);
      shade += vec3(0.62, 0.68, 0.85) * pow(light, 2.0) * 0.55 + vec3(0.75, 0.8, 0.95) * rim * 0.5;
      // Moonlight is stronger on clouds near the moon.
      shade *= 0.75 + 0.6 * exp(-length(cp - moon) * 1.6);
      // Painterly: dabs of slightly varied colour along short strokes.
      float stroke = noise(vec2(cp.x * 26.0 + cp.y * 6.0, cp.y * 60.0));
      shade *= 0.9 + 0.2 * stroke;
      shade += vec3(0.03, 0.0, 0.05) * (fbm(cp * 3.0) - 0.5);
      float pass = smoothstep(0.62 + fi * 0.12, 0.98, d);
      col = mix(col, shade, dens * (1.0 - pass) * (0.85 + 0.15 * near / 2.0));
    }
  }

  // Meteor.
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

/**
 * 0..1: how far the camera has descended. On a page with a [data-descent] section (home) it follows the scroll from
 * the top of the page to the end of that section. Elsewhere the camera has already landed below the clouds, with
 * the ridges in view, and drifts a little as you scroll.
 */
function descentProgress() {
  const el = document.querySelector<HTMLElement>("[data-descent]");
  if (!el) return 0.9 + 0.06 * Math.min(1, window.scrollY / (window.innerHeight * 3));
  const end = el.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
  return Math.min(1, Math.max(0, window.scrollY / Math.max(1, end)));
}

export function NightSky({ dim = 1 }: { dim?: number }) {
  const reduce = useReducedMotion();
  const [host, setHost] = React.useState<HTMLElement | null>(null);
  const ref = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => setHost(document.body), []);

  React.useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let disposed = false;
    let cleanup = () => {};
    void import("three").then((THREE) => {
      if (disposed) return;
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
      // Soft shapes only: render at reduced resolution and let the browser upscale.
      const scale = Math.min(1, (window.devicePixelRatio || 1) * 0.7);
      renderer.setPixelRatio(scale);
      const scene = new THREE.Scene();
      const camera = new THREE.Camera();
      const uniforms = {
        uRes: { value: new THREE.Vector2(1, 1) },
        uTime: { value: 0 },
        uDescent: { value: 0 },
        uScroll: { value: 0 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uMeteor: { value: new THREE.Vector4(0, 0, 1, 0.4) },
        uMeteorT: { value: -1 },
        uDim: { value: dim },
        uMoon: { value: new THREE.Vector3(0, 0, 0.15) },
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
      const t0 = performance.now();
      const frame = (now: number) => {
        const t = (now - t0) / 1000;
        uniforms.uTime.value = t;
        const d = descentProgress();
        uniforms.uDescent.value = d;
        // Home: the moon sits behind the centre, where the raven flies, rising as we descend. Other pages: upper
        // right, clear of the headlines. App: smaller, tucked further into the corner.
        const aspect = window.innerWidth / window.innerHeight;
        const fit = Math.min(1, aspect / 1.2);
        if (document.querySelector("[data-descent]")) uniforms.uMoon.value.set(0.02, 0.06 + d * 0.3, 0.155 * fit);
        else if (dim < 1) uniforms.uMoon.value.set(aspect * 0.5 - 0.03, 0.47, 0.085);
        else {
          // Rises out of view as you scroll, so it never sits behind content further down.
          const rise = (window.scrollY / window.innerHeight) * 0.85;
          uniforms.uMoon.value.set(aspect < 1 ? 0.12 : aspect * 0.5 - 0.3, (aspect < 1 ? 0.36 : 0.26) + rise, 0.13 * fit);
        }
        uniforms.uScroll.value = window.scrollY;
        const tx = pointer.active ? (pointer.x / window.innerWidth) * 2 - 1 : 0;
        const ty = pointer.active ? -((pointer.y / window.innerHeight) * 2 - 1) : 0;
        px += (tx - px) * 0.05;
        py += (ty - py) * 0.05;
        uniforms.uPointer.value.set(px, py);
        if (meteorStart < 0 && t > nextMeteor) {
          meteorStart = t;
          uniforms.uMeteor.value.set(
            window.innerWidth * scale * (0.3 + Math.random() * 0.6),
            window.innerHeight * scale * Math.random() * 0.3,
            -0.8 - Math.random() * 0.4,
            0.45,
          );
        }
        if (meteorStart >= 0) {
          const p = (t - meteorStart) / 0.9;
          uniforms.uMeteorT.value = p;
          if (p >= 1) {
            meteorStart = -1;
            uniforms.uMeteorT.value = -1;
            nextMeteor = t + 5 + Math.random() * 7;
          }
        }
        renderer.render(scene, camera);
        if (!reduce) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
        mat.dispose();
        quad.geometry.dispose();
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
