"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { X } from "lucide-react";
import { TOOLS } from "@/lib/tools";
import type { ToolId } from "@/lib/events";
import { cn } from "@/lib/utils";

/** The nine AIs, where each sits in the view, and what each is for. */
const FLOCK: { tool: ToolId; at: [number, number]; role: string; best: string; connect: string; free: boolean }[] = [
  { tool: "figma", at: [16, 24], role: "Design system and screens", best: "Wireframes, components and design tokens that the builders read straight from the file.", connect: "OAuth", free: true },
  { tool: "lovable", at: [31, 15], role: "Full-stack app scaffolds", best: "Fast React and Supabase scaffolds that sync to GitHub, ready for the coders to extend.", connect: "OAuth or platform credits", free: true },
  { tool: "base44", at: [45, 30], role: "Data-backed internal apps", best: "MVPs with auth and data built in, when the brief is an internal tool.", connect: "OAuth or platform credits", free: true },
  { tool: "claude-code", at: [59, 17], role: "Repo-wide changes and tests", best: "Refactors across a whole repository, integrations, and running tests and git in a sandbox.", connect: "Your key or platform credits", free: false },
  { tool: "cursor", at: [73, 28], role: "Precise in-editor edits", best: "Small, exact changes inside files the other agents already wrote.", connect: "Your key", free: true },
  { tool: "windsurf", at: [87, 16], role: "Agentic refactors", best: "Multi-step flows with deep awareness of how the codebase fits together.", connect: "Your key", free: true },
  { tool: "openai", at: [24, 46], role: "Planning and review", best: "Turning the goal into a plan, translating briefs between tools, and second-opinion reviews.", connect: "Your key or platform credits", free: true },
  { tool: "gemini", at: [55, 48], role: "Long-context code review", best: "Reading the whole project at once to catch what file-by-file reviews miss.", connect: "Your key or platform credits", free: true },
  { tool: "oss", at: [80, 45], role: "Free-tier drafts", best: "First drafts and cheap retries on open models, so Free Only builds still move.", connect: "Platform (free) or your own host", free: true },
];

const PHOTO = "/arctic/sea-aurora.jpg";
const FROST = "/arctic/frost-c.jpg";
const MW = 320;
const MH = 180;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

const VERT = `attribute vec2 a;varying vec2 vUv;void main(){vUv=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;

/**
 * Real photographs only: the night view (sharp) behind a pane of real frost (a macro photo of ice crystals). Where
 * the glass is frosted, the view is blurred and bent through the crystals and the frost catches the light; where it
 * has been wiped, the view is sharp, with a wet, slightly refracting rim at the edge of the clear patch.
 */
const FRAG = `
precision highp float;
uniform sampler2D uPhoto;
uniform sampler2D uFrost;
uniform sampler2D uMask;
uniform vec2 uRes;
uniform float uPhotoAsp;
uniform float uFrostAsp;
uniform float uThaw;
uniform float uZoom;
varying vec2 vUv;

vec2 cover(vec2 uv,float texAsp,float scrAsp){
  vec2 s=scrAsp>texAsp?vec2(1.,texAsp/scrAsp):vec2(scrAsp/texAsp,1.);
  return (uv-.5)*s+.5;
}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}

void main(){
  float asp=uRes.x/uRes.y;
  vec2 puv=cover((vUv-.5)/uZoom+.5,uPhotoAsp,asp);
  vec2 fuv=cover(vUv,uFrostAsp,asp);
  float m=texture2D(uMask,vUv).r;
  float clear=clamp(m+uThaw,0.,1.);
  float frost=1.-smoothstep(.06,.5,clear);
  // Real window frost grows from the frame inward: thick at the edges, thinner across the middle.
  vec2 c=abs(vUv-.5)*2.;
  float edge=smoothstep(.35,1.,max(c.x,c.y*.9));
  float thick=mix(.62,1.,edge);

  // Light bends through the crystals: offset by the frost texture's gradient.
  vec2 e=vec2(1.5/uRes.x,1.5/uRes.y);
  float f=lum(texture2D(uFrost,fuv).rgb);
  float fx=lum(texture2D(uFrost,fuv+vec2(e.x,0.)).rgb)-lum(texture2D(uFrost,fuv-vec2(e.x,0.)).rgb);
  float fy=lum(texture2D(uFrost,fuv+vec2(0.,e.y)).rgb)-lum(texture2D(uFrost,fuv-vec2(0.,e.y)).rgb);
  vec2 bend=vec2(fx,fy)*.05;

  // The frosted view: a soft disc blur of the photo, through the bend.
  float r=.012*frost*thick;
  vec3 blur=vec3(0.);
  for(int i=0;i<12;i++){
    float a=float(i)*2.39996;
    float rr=r*sqrt((float(i)+.5)/12.);
    blur+=texture2D(uPhoto,puv+bend*frost+vec2(cos(a),sin(a))*rr*vec2(1.,asp)).rgb;
  }
  blur/=12.;
  // Frost lit by the scene behind it: bright crystals pick up the colour of what they cover.
  vec3 lit=mix(vec3(.72,.8,.9),blur*2.2+.08,.45);
  vec3 frosted=blur*.82+lit*pow(f,1.5)*.62*thick+vec3(.05,.06,.08)*thick;

  // The wiped view, sharp, with a wet rim that refracts a little more and catches a highlight.
  float rim=smoothstep(.1,.38,clear)*(1.-smoothstep(.38,.72,clear));
  vec3 sharp=texture2D(uPhoto,puv+bend*rim*2.5).rgb;
  // Clear glass: the night as it is, a touch deeper and crisper than the frost around it.
  sharp=pow(sharp,vec3(1.18))*1.02;
  sharp+=vec3(.9,.95,1.)*rim*.06;

  vec3 col=mix(sharp,frosted,frost);
  // Gentle vignette, like looking out through a window.
  vec2 q=vUv-.5;
  col*=1.-dot(q,q)*.55;
  gl_FragColor=vec4(col,1.);
}`;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * "Wipe the glass": a pinned section with a real aurora photograph seen through a frosted window. The cursor (or a
 * finger) wipes the frost away; it slowly freezes back. Scrolling on thaws the whole pane, so the view clears even
 * without wiping. The nine AIs wait in the sky behind the frost: a marker sharpens once its patch is clear, and
 * clicking it opens what that AI does. Rendering pauses off screen. Reduced motion or no WebGL: the clear photo
 * with every marker shown.
 */
export function FrostWindow() {
  const sectionRef = React.useRef<HTMLElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const markersRef = React.useRef<(HTMLButtonElement | null)[]>([]);
  const foundRef = React.useRef<HTMLSpanElement>(null);
  const hintRef = React.useRef<HTMLParagraphElement>(null);
  const [mode, setMode] = React.useState<"gl" | "static">("gl");
  const [open, setOpen] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setMode("static");
      return;
    }
    const section = sectionRef.current!;
    const canvas = canvasRef.current!;
    const gl = (canvas.getContext("webgl", { antialias: false, alpha: false }) as WebGLRenderingContext | null) ?? null;
    if (!gl) {
      setMode("static");
      return;
    }

    // --- program ---
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT);
    const fs = sh(gl.FRAGMENT_SHADER, FRAG);
    const prog = gl.createProgram()!;
    if (!vs || !fs) {
      setMode("static");
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setMode("static");
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = u("uRes"), uPhotoAsp = u("uPhotoAsp"), uFrostAsp = u("uFrostAsp"), uThaw = u("uThaw"), uZoom = u("uZoom");
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

    const makeTex = (unit: number, name: string) => {
      const t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([6, 10, 18, 255]));
      gl.uniform1i(u(name), unit);
      return t;
    };
    const tPhoto = makeTex(0, "uPhoto");
    const tFrost = makeTex(1, "uFrost");
    const tMask = makeTex(2, "uMask");
    let photoAsp = 1.5;
    let frostAsp = 1.78;
    let ready = 0;

    // --- the wipe mask: white = clear glass. Lives on a small 2D canvas, uploaded each frame. ---
    const mask = document.createElement("canvas");
    mask.width = MW;
    mask.height = MH;
    const mc = mask.getContext("2d", { willReadFrequently: true })!;
    mc.fillStyle = "#000";
    mc.fillRect(0, 0, MW, MH);

    let raf = 0;
    let visible = false;
    let cancelled = false;
    let frame = 0;
    let found = new Array(FLOCK.length).fill(false);
    let lastP: { x: number; y: number } | null = null;

    const fit = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    fit();

    Promise.all([loadImage(PHOTO), loadImage(FROST)])
      .then(([p, f]) => {
        if (cancelled) return;
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tPhoto);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, tFrost);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, f);
        photoAsp = p.naturalWidth / p.naturalHeight;
        frostAsp = f.naturalWidth / f.naturalHeight;
        ready = 1;
        kick();
      })
      .catch(() => setMode("static"));

    const wipe = (x: number, y: number, r: number) => {
      const g = mc.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.6, "rgba(255,255,255,0.8)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      mc.fillStyle = g;
      mc.beginPath();
      mc.arc(x, y, r, 0, Math.PI * 2);
      mc.fill();
    };

    const draw = () => {
      raf = 0;
      if (!visible) return;
      frame++;
      const r = section.getBoundingClientRect();
      const q = clamp01(-r.top / Math.max(1, r.height - window.innerHeight));
      // The pane slowly refreezes (about half in 3 s): fade the mask toward black. Done in bigger steps every 8th
      // frame, because tiny per-frame fades round to nothing in an 8-bit canvas and leave ghost trails.
      if (frame % 8 === 0) {
        mc.fillStyle = "rgba(0,0,0,0.03)";
        mc.fillRect(0, 0, MW, MH);
      }
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, tMask);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
      // Scroll thaws the whole pane in the last stretch, so the view clears even without wiping.
      const thaw = clamp01((q - 0.45) / 0.45) * 0.95;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uPhotoAsp, photoAsp);
      gl.uniform1f(uFrostAsp, frostAsp);
      gl.uniform1f(uThaw, thaw);
      gl.uniform1f(uZoom, 1.04 + q * 0.08);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // Every few frames, check which markers sit on clear glass.
      if (frame % 6 === 0) {
        const data = mc.getImageData(0, 0, MW, MH).data;
        let count = 0;
        FLOCK.forEach((f, i) => {
          const px = Math.min(MW - 1, Math.round((f.at[0] / 100) * MW));
          const py = Math.min(MH - 1, Math.round((f.at[1] / 100) * MH));
          const v = data[(py * MW + px) * 4] / 255 + thaw;
          const clearHere = v > 0.32;
          if (clearHere) found[i] = true;
          if (found[i]) count++;
          const el = markersRef.current[i];
          if (el) el.dataset.state = clearHere ? "clear" : found[i] ? "found" : "hidden";
        });
        if (foundRef.current) foundRef.current.textContent = String(count).padStart(2, "0");
      }
      if (hintRef.current) hintRef.current.style.opacity = String(1 - clamp01((q - 0.5) / 0.2));
      raf = requestAnimationFrame(draw);
    };
    const kick = () => {
      if (!raf && visible && ready) raf = requestAnimationFrame(draw);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        kick();
      },
      { rootMargin: "100px 0px" },
    );
    io.observe(section);
    window.addEventListener("resize", fit);

    const toMask = (e: PointerEvent) => {
      const rc = canvas.getBoundingClientRect();
      return { x: ((e.clientX - rc.left) / rc.width) * MW, y: ((e.clientY - rc.top) / rc.height) * MH };
    };
    const onMove = (e: PointerEvent) => {
      const p = toMask(e);
      const rad = MW * (e.pointerType === "mouse" ? 0.07 : 0.1);
      if (lastP) {
        const dx = p.x - lastP.x;
        const dy = p.y - lastP.y;
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (rad * 0.35)));
        for (let s = 1; s <= steps; s++) wipe(lastP.x + (dx * s) / steps, lastP.y + (dy * s) / steps, rad);
      } else wipe(p.x, p.y, rad);
      lastP = p;
    };
    const onLeave = () => (lastP = null);
    const onDown = (e: PointerEvent) => {
      lastP = null;
      onMove(e);
    };
    const surface = canvas.parentElement!;
    surface.addEventListener("pointermove", onMove);
    surface.addEventListener("pointerdown", onDown);
    surface.addEventListener("pointerleave", onLeave);

    return () => {
      cancelled = true;
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
      surface.removeEventListener("pointermove", onMove);
      surface.removeEventListener("pointerdown", onDown);
      surface.removeEventListener("pointerleave", onLeave);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      found = [];
    };
  }, []);

  React.useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const detail = open !== null ? FLOCK[open] : null;

  return (
    <section ref={sectionRef} aria-label="Wipe the glass: the nine AIs behind the frost" className="relative" style={{ height: mode === "gl" ? "260svh" : "auto" }}>
      <div className={cn("frost-window relative h-[100svh] overflow-hidden", mode === "gl" && "sticky top-0")} data-cursor="Wipe" style={{ touchAction: "pan-y" }}>
        {mode === "gl" ? (
          <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- static fallback
          <img src={PHOTO} alt="" className="absolute inset-0 h-full w-full object-cover" />
        )}

        {/* The nine, waiting in the sky. */}
        {FLOCK.map((f, i) => (
          <button
            key={f.tool}
            ref={(el) => {
              markersRef.current[i] = el;
            }}
            type="button"
            data-state={mode === "gl" ? "hidden" : "clear"}
            onClick={() => setOpen(i)}
            className="frost-marker group absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${f.at[0]}%`, top: `${f.at[1]}%` }}
            aria-label={`${TOOLS[f.tool].label}: ${f.role}`}
          >
            <span className="frost-marker-dot relative grid size-9 place-items-center rounded-full border border-[#f3efe6]/50 font-mono text-[10px] text-[#f3efe6]">
              <span aria-hidden className="absolute inset-0 rounded-full opacity-40" style={{ boxShadow: `0 0 24px 2px ${TOOLS[f.tool].color}` }} />
              {TOOLS[f.tool].short}
            </span>
            <span className="frost-marker-label pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap text-center">
              <span className="block font-[family-name:var(--font-display)] text-base italic leading-none text-[#f3efe6] sm:text-lg">{TOOLS[f.tool].label}</span>
              <span className="mt-1 hidden font-mono text-[9px] uppercase tracking-[0.16em] text-[#f3efe6]/60 sm:block">{f.role}</span>
            </span>
          </button>
        ))}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#03050a]/85 via-[#03050a]/40 to-transparent pb-10 pt-40">
          <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-6 px-4 md:px-6">
            <div>
              <p className="eyebrow">The flock, behind the frost</p>
              <h2 className="mt-4 text-[clamp(2.6rem,6.4vw,5.8rem)] font-semibold uppercase leading-[0.9] tracking-[-0.05em] text-[#f3efe6]">
                Wipe
                <span className="font-[family-name:var(--font-display)] font-normal normal-case italic tracking-[-0.02em] text-[#f3efe6]/90"> the glass.</span>
              </h2>
            </div>
            <div className="text-right">
              <p ref={hintRef} className="max-w-[16rem] text-[15px] leading-snug text-[#f3efe6]/70">
                {mode === "gl" ? "Move across the window to clear the frost. Nine AIs wait in the sky; click one to meet it." : "Nine AIs wait in the sky. Click one to meet it."}
              </p>
              {mode === "gl" && (
                <p className="mt-3 font-mono text-xs tabular-nums text-[#f3efe6]/80">
                  Found <span ref={foundRef}>00</span> / 09
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {detail &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={TOOLS[detail.tool].label}
            data-lenis-prevent
            className="fixed inset-0 z-[60] flex items-end justify-center overflow-y-auto overscroll-contain bg-[#03050a]/70 p-4 backdrop-blur-md md:items-center"
            onClick={(e) => e.target === e.currentTarget && setOpen(null)}
          >
            <div className="frost-panel relative w-full max-w-3xl overflow-hidden rounded-[26px] border border-white/10 bg-[#070b12]/90 p-8 md:p-12">
              <span aria-hidden className="absolute -right-24 -top-24 size-72 rounded-full opacity-25 blur-3xl" style={{ background: TOOLS[detail.tool].color }} />
              <button
                type="button"
                onClick={() => setOpen(null)}
                aria-label="Close"
                className="absolute right-5 top-5 grid size-9 place-items-center rounded-full border border-white/15 text-[#f3efe6]/70 transition-colors hover:text-[#f3efe6]"
              >
                <X className="size-4" />
              </button>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#f3efe6]/50">
                {String(open! + 1).padStart(2, "0")} / 09 · {TOOLS[detail.tool].kind}
              </p>
              <h3 className="mt-5 text-[clamp(2.6rem,6vw,4.8rem)] font-semibold uppercase leading-[0.9] tracking-[-0.05em] text-[#f3efe6]">{TOOLS[detail.tool].label}</h3>
              <p className="mt-2 font-[family-name:var(--font-display)] text-2xl italic text-[#f3efe6]/75">{detail.role}</p>
              <p className="mt-8 max-w-xl text-[17px] leading-relaxed text-[#f3efe6]/75">{detail.best}</p>
              <dl className="mt-10 grid grid-cols-2 border-t border-white/10 pt-6 md:grid-cols-3">
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/45">Connects with</dt>
                  <dd className="mt-2 text-[15px] text-[#f3efe6]">{detail.connect}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/45">Free tier</dt>
                  <dd className={cn("mt-2 text-[15px]", detail.free ? "text-accent" : "text-[#f3efe6]/70")}>{detail.free ? "Yes" : "Paid only"}</dd>
                </div>
                <div className="col-span-2 mt-6 flex items-end gap-3 md:col-span-1 md:mt-0 md:justify-end">
                  <button
                    type="button"
                    onClick={() => setOpen(((open ?? 0) + 1) % FLOCK.length)}
                    className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/60 hover:text-[#f3efe6]"
                  >
                    Next →
                  </button>
                  <Link href="/integrations" className="font-mono text-[10px] uppercase tracking-[0.16em] text-accent hover:underline">
                    All integrations
                  </Link>
                </div>
              </dl>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
