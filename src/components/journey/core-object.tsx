"use client";

import * as React from "react";
import { useReducedMotion } from "motion/react";
import { pointer } from "@/design/pointer";
import { TOOLS } from "@/lib/tools";
import type { ToolId } from "@/lib/events";

/**
 * The Corvane core, after the drone and the exploded motor on atlasmotion.com: a machined object that holds the
 * centre of the screen while the page moves past it.
 *
 * - Descent ([data-descent]): it rises into view and turns with the scroll, assembled.
 * - Steps ([data-hscroll]): it keeps turning, a little smaller, between each step's text and numeral.
 * - Exploded ([data-exploded]): it comes apart. Nine modules, one per AI Corvane routes to, slide out from the core
 *   along their mounting axes and their names appear beside them; scroll back and it reassembles.
 *
 * Built in three.js: a clear-coated dark-metal core with a teal seam, a brushed ring, and nine anodised modules with
 * an LED strip in each tool's colour. The pointer tilts it slightly. Off with reduced motion.
 */

const MODULES: ToolId[] = ["figma", "lovable", "base44", "cursor", "claude-code", "windsurf", "openai", "gemini", "oss"];

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
function sectionProgress(sel: string) {
  const el = document.querySelector<HTMLElement>(sel);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { q: clamp01(-r.top / Math.max(1, r.height - window.innerHeight)), top: r.top, bottom: r.bottom };
}

export function CoreObject() {
  const reduce = useReducedMotion();
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const labelsRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (reduce) return;
    const canvas = canvasRef.current;
    const labels = labelsRef.current;
    if (!canvas || !labels) return;
    let disposed = false;
    let cleanup = () => {};
    void Promise.all([import("three"), import("three/examples/jsm/geometries/RoundedBoxGeometry.js"), import("@/components/raven/stage")]).then(
      ([THREE, { RoundedBoxGeometry }, { createStage }]) => {
        if (disposed) return;
        const stage = createStage(canvas);
        stage.scene.environmentIntensity = 0.55;
        const resize = () => stage.resize(window.innerWidth, window.innerHeight);
        resize();

        const root = new THREE.Group();
        const spin = new THREE.Group();
        root.add(spin);
        stage.scene.add(root);

        const metal = new THREE.MeshPhysicalMaterial({ color: 0x0c0e13, metalness: 1, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 });
        const brushed = new THREE.MeshPhysicalMaterial({ color: 0x8b93a6, metalness: 1, roughness: 0.38 });
        const anodised = new THREE.MeshPhysicalMaterial({ color: 0x15181f, metalness: 0.85, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.3 });
        const seam = new THREE.MeshBasicMaterial({ color: 0x7fd9cc });

        const core = new THREE.Mesh(new THREE.SphereGeometry(70, 96, 64), metal);
        spin.add(core);
        const seamRing = new THREE.Mesh(new THREE.TorusGeometry(70.6, 0.9, 12, 160), seam);
        seamRing.rotation.x = Math.PI / 2;
        spin.add(seamRing);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(118, 3.2, 24, 200), brushed);
        ring.rotation.x = Math.PI / 2.3;
        spin.add(ring);

        // Modules on a Fibonacci sphere, each facing out along its mounting axis.
        const modGeo = new RoundedBoxGeometry(58, 38, 20, 5, 5);
        const ledGeo = new THREE.BoxGeometry(36, 2.4, 2);
        const mods = MODULES.map((tool, i) => {
          const y = 1 - ((i + 0.5) / MODULES.length) * 2;
          const r = Math.sqrt(1 - y * y);
          const th = i * 2.39996;
          const axis = new THREE.Vector3(Math.cos(th) * r, y * 0.8, Math.sin(th) * r).normalize();
          const g = new THREE.Group();
          const body = new THREE.Mesh(modGeo, anodised);
          const led = new THREE.Mesh(ledGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(TOOLS[tool].color) }));
          led.position.set(0, -9, 10.5);
          g.add(body, led);
          g.lookAt(axis);
          spin.add(g);
          return { tool, axis, g, led };
        });

        const labelEls = [...labels.children] as HTMLElement[];
        const v = new THREE.Vector3();
        let raf = 0;
        let tiltX = 0;
        let tiltY = 0;
        let last = performance.now();
        let turn = 0;
        let lastScroll = window.scrollY;

        const frame = (now: number) => {
          raf = requestAnimationFrame(frame);
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          const vw = window.innerWidth;
          const vh = window.innerHeight;
          const ds = sectionProgress("[data-descent]");
          const hs = sectionProgress("[data-hscroll]");
          const ex = sectionProgress("[data-exploded]");
          // Visible from the start of the descent until the exploded section leaves.
          const appear = ds ? smooth(vh * 0.9, vh * 0.1, ds.top) : 1;
          const leave = ex ? smooth(vh * 0.15, vh * 0.75, ex.bottom) : 1;
          const show = appear * leave;
          canvas.style.opacity = show.toFixed(3);
          labels.style.opacity = show.toFixed(3);
          if (show <= 0.001) {
            stage.renderer.clear();
            return;
          }

          // Turn with the scroll, plus a slow idle drift; the faster you scroll, the faster it turns.
          const dy = window.scrollY - lastScroll;
          lastScroll = window.scrollY;
          const explode = ex ? smooth(0.12, 0.55, ex.q) : 0;
          turn += dy * 0.0028 * (1 - explode * 0.7) + dt * 0.08;
          if (pointer.active) {
            tiltX += ((pointer.y / vh - 0.5) * 0.35 - tiltX) * Math.min(1, dt * 3);
            tiltY += ((pointer.x / vw - 0.5) * 0.5 - tiltY) * Math.min(1, dt * 3);
          }
          spin.rotation.set(0.25 + tiltX + Math.sin(turn * 0.4) * 0.12, turn + tiltY, Math.sin(turn * 0.3) * 0.06);

          // Size: large in the descent, smaller beside the steps, large again for the exploded view.
          const base = Math.min(vw, vh * 1.3);
          const inSteps = hs ? smooth(vh * 0.6, 0, hs.top) * (1 - smooth(vh * 0.2, -vh * 0.2, hs.bottom - vh)) : 0;
          const s = (base / 720) * (1 - 0.25 * inSteps) * (1 - 0.18 * explode);
          root.scale.setScalar(s);
          root.position.copy(stage.toWorld(vw / 2, vh * (0.5 + 0.015 * Math.sin(now / 1600))));

          // Explode: modules slide out along their axes, the ring lifts and widens, the seam brightens.
          mods.forEach(({ axis, g }, i) => {
            const k = smooth(i * 0.03, 0.6 + i * 0.03, explode);
            g.position.copy(axis).multiplyScalar(96 + 140 * k);
          });
          ring.scale.setScalar(1 + explode * 0.9);
          ring.position.y = explode * 40;
          (seam.color as InstanceType<typeof THREE.Color>).setRGB(0.5 + explode * 0.3, 0.85, 0.8);

          stage.render();

          // Labels beside each module once it's out.
          stage.scene.updateMatrixWorld();
          mods.forEach(({ g }, i) => {
            const el = labelEls[i];
            g.getWorldPosition(v);
            v.project(stage.camera);
            const x = (v.x * 0.5 + 0.5) * vw;
            const y = (-v.y * 0.5 + 0.5) * vh;
            const o = smooth(0.35 + i * 0.03, 0.6 + i * 0.03, explode);
            el.style.opacity = o.toFixed(3);
            el.style.transform = `translate3d(${(x + 34).toFixed(1)}px, ${(y - 10).toFixed(1)}px, 0)`;
          });
        };
        raf = requestAnimationFrame(frame);
        window.addEventListener("resize", resize);
        cleanup = () => {
          cancelAnimationFrame(raf);
          window.removeEventListener("resize", resize);
          stage.scene.traverse((o) => {
            const m = o as InstanceType<typeof THREE.Mesh>;
            if (m.isMesh) {
              m.geometry.dispose();
              (m.material as InstanceType<typeof THREE.Material>).dispose();
            }
          });
          stage.dispose();
        };
      },
    );
    return () => {
      disposed = true;
      cleanup();
    };
  }, [reduce]);

  if (reduce) return null;
  return (
    <>
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-screen w-screen opacity-0" />
      <div ref={labelsRef} aria-hidden className="pointer-events-none fixed inset-0 z-20 opacity-0">
        {MODULES.map((t) => (
          <span key={t} className="absolute left-0 top-0 flex items-center gap-2 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.12em] text-[#f3efe6]/85" style={{ opacity: 0 }}>
            <span className="h-px w-6 bg-[#f3efe6]/40" />
            {TOOLS[t].label}
          </span>
        ))}
      </div>
    </>
  );
}
