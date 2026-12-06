"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { useReducedMotion } from "motion/react";
import { pointer } from "@/design/pointer";

/**
 * A night sky behind the page: a deep blue-black gradient, a faint Milky Way band with dust lanes, three depths of
 * stars that twinkle, drift with scroll (near stars faster: parallax) and lean away from the cursor, which also
 * wakes the stars around it. Every few seconds a meteor crosses. Rendered once per frame in WebGL; a static frame
 * with reduced motion. Mounted at the back of <body> so the pointer light and grain still sit on top.
 */

const QUAD_VS = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const QUAD_FS = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;
uniform vec4 uMeteor;   // start x, y (px, top-left origin), direction x, y
uniform float uMeteorT; // 0..1 progress, < 0 when none
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}
void main() {
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  // Sky: deep night blue at the top, near-black lower down.
  vec3 col = mix(vec3(0.028, 0.036, 0.075), vec3(0.008, 0.01, 0.018), smoothstep(0.0, 1.0, vUv.y * -1.0 + 1.0));
  // Milky Way: a soft diagonal band with dust lanes, drifting slowly with scroll.
  vec2 q = px / uRes.y;
  q.y += uScroll / uRes.y * 0.06;
  float band = exp(-pow((q.y * 0.9 - q.x * 0.42 - 0.12) * 3.2, 2.0));
  float n = fbm(q * 3.0 + vec2(0.0, uTime * 0.004));
  float dust = smoothstep(0.45, 0.8, fbm(q * 6.0 + 4.0));
  float glow = band * (0.55 * n + 0.25) * (1.0 - 0.7 * dust);
  col += glow * mix(vec3(0.10, 0.09, 0.20), vec3(0.06, 0.16, 0.17), n) * 0.55;
  // Meteor: a bright head with a fading tail.
  if (uMeteorT >= 0.0) {
    vec2 dir = normalize(uMeteor.zw);
    vec2 head = uMeteor.xy + dir * uMeteorT * 520.0;
    vec2 d = px - head;
    float along = dot(d, -dir);
    float across = abs(dot(d, vec2(-dir.y, dir.x)));
    float tail = smoothstep(220.0, 0.0, along) * step(0.0, along) * smoothstep(1.6, 0.0, across);
    float fade = sin(3.14159 * uMeteorT);
    col += vec3(0.75, 0.85, 1.0) * tail * fade * 0.9;
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

const STAR_VS = /* glsl */ `
attribute vec2 aPos;
attribute float aSize;
attribute float aDepth;
attribute vec3 aColor;
attribute vec2 aTw;
uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;
uniform float uDpr;
uniform vec2 uPointer;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 p = aPos * uRes;
  p.y = mod(p.y - uScroll * aDepth * 0.35, uRes.y + 40.0) - 20.0;
  vec2 m = uPointer;
  p += (m - uRes * 0.5) * aDepth * -0.02;
  // Near the cursor, stars brighten and lean away a little.
  vec2 d = p - m;
  float near = uPointer.x < 0.0 ? 0.0 : smoothstep(170.0, 0.0, length(d));
  p += normalize(d + 0.0001) * near * 10.0 * aDepth;
  float tw = 0.68 + 0.32 * sin(uTime * aTw.x + aTw.y);
  vAlpha = tw * (0.55 + 0.45 * aDepth) + near * 0.8;
  vColor = aColor;
  gl_PointSize = aSize * uDpr * (1.0 + near * 0.9);
  gl_Position = vec4(p.x / uRes.x * 2.0 - 1.0, 1.0 - p.y / uRes.y * 2.0, 0.0, 1.0);
}
`;

const STAR_FS = /* glsl */ `
precision highp float;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  float core = smoothstep(0.5, 0.0, r);
  float a = pow(core, 2.4) * vAlpha;
  if (a < 0.003) discard;
  gl_FragColor = vec4(vColor * a, a);
}
`;

export function NightSky() {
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
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "low-power" });
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      renderer.setPixelRatio(dpr);
      const scene = new THREE.Scene();
      const camera = new THREE.Camera();
      const uniforms = {
        uRes: { value: new THREE.Vector2(1, 1) },
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uDpr: { value: dpr },
        uPointer: { value: new THREE.Vector2(-1, -1) },
        uMeteor: { value: new THREE.Vector4(0, 0, 1, 0.4) },
        uMeteorT: { value: -1 },
      };
      const quad = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({ vertexShader: QUAD_VS, fragmentShader: QUAD_FS, uniforms, depthWrite: false, depthTest: false }),
      );
      scene.add(quad);

      // Stars: far (many, faint), mid, near (few, bright). Colours from cool blue-white to warm.
      let seed = 1234;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const layers = [
        { n: 2600, size: [0.9, 1.7], depth: 0.25 },
        { n: 700, size: [1.6, 2.6], depth: 0.6 },
        { n: 110, size: [2.6, 4.2], depth: 1 },
      ];
      const total = layers.reduce((s, l) => s + l.n, 0);
      const pos = new Float32Array(total * 2);
      const size = new Float32Array(total);
      const depth = new Float32Array(total);
      const color = new Float32Array(total * 3);
      const tw = new Float32Array(total * 2);
      let i = 0;
      for (const l of layers) {
        for (let k = 0; k < l.n; k++, i++) {
          // Denser along the Milky Way band.
          let x = rnd();
          let y = rnd();
          if (rnd() < 0.35) {
            const t = rnd();
            x = t;
            y = Math.min(1, Math.max(0, 0.12 / 0.9 + (t * 0.42 * (16 / 9)) / 0.9 * 0.55 + (rnd() - 0.5) * 0.22));
          }
          pos[i * 2] = x;
          pos[i * 2 + 1] = y;
          size[i] = l.size[0] + rnd() * (l.size[1] - l.size[0]);
          depth[i] = l.depth;
          const warm = rnd();
          const c = warm < 0.7 ? [0.82, 0.88, 1] : warm < 0.9 ? [1, 0.97, 0.9] : [1, 0.84, 0.7];
          color.set(c, i * 3);
          tw[i * 2] = 0.6 + rnd() * 2.4;
          tw[i * 2 + 1] = rnd() * Math.PI * 2;
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(total * 3), 3));
      geo.setAttribute("aPos", new THREE.BufferAttribute(pos, 2));
      geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
      geo.setAttribute("aDepth", new THREE.BufferAttribute(depth, 1));
      geo.setAttribute("aColor", new THREE.BufferAttribute(color, 3));
      geo.setAttribute("aTw", new THREE.BufferAttribute(tw, 2));
      const stars = new THREE.Points(
        geo,
        new THREE.ShaderMaterial({
          vertexShader: STAR_VS,
          fragmentShader: STAR_FS,
          uniforms,
          transparent: true,
          depthWrite: false,
          depthTest: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      stars.frustumCulled = false;
      scene.add(stars);

      const resize = () => {
        renderer.setSize(window.innerWidth, window.innerHeight, false);
        uniforms.uRes.value.set(window.innerWidth, window.innerHeight);
      };
      resize();
      window.addEventListener("resize", resize);

      let raf = 0;
      let nextMeteor = 2.5;
      let meteorStart = -1;
      const t0 = performance.now();
      const frame = (now: number) => {
        const t = (now - t0) / 1000;
        uniforms.uTime.value = t;
        uniforms.uScroll.value = window.scrollY;
        uniforms.uPointer.value.set(pointer.active ? pointer.x : -1, pointer.active ? pointer.y : -1);
        if (meteorStart < 0 && t > nextMeteor) {
          meteorStart = t;
          const w = window.innerWidth;
          uniforms.uMeteor.value.set(w * (0.2 + Math.random() * 0.7), window.innerHeight * Math.random() * 0.35, -0.8 - Math.random() * 0.4, 0.45);
        }
        if (meteorStart >= 0) {
          const p = (t - meteorStart) / 0.9;
          uniforms.uMeteorT.value = p;
          if (p >= 1) {
            meteorStart = -1;
            uniforms.uMeteorT.value = -1;
            nextMeteor = t + 4 + Math.random() * 6;
          }
        }
        renderer.render(scene, camera);
        if (!reduce) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
        geo.dispose();
        renderer.dispose();
      };
    });
    return () => {
      disposed = true;
      cleanup();
    };
  }, [host, reduce]);

  if (!host) return null;
  return createPortal(
    <canvas ref={ref} aria-hidden className="pointer-events-none h-screen w-screen" style={{ position: "fixed", inset: 0, zIndex: -1 }} />,
    host,
  );
}
