"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { BASE_PATH } from "@/lib/paths";

/**
 * Page transitions as a WebGL freeze-and-thaw, after the shader cuts on atlasmotion.com and Lusion's sites.
 *
 * Clicking an internal link freezes the screen from the click point outward: a noisy front of black ice with a lit
 * frost rim and hairline cracks spreads until it covers everything, the destination's name surfaces in the middle,
 * the route changes underneath, and the ice thaws away from the same point onto the new page.
 *
 * - Intercepts same-origin, same-tab, unmodified clicks on <a> in the capture phase (next/link then skips its own
 *   navigation because the event is defaultPrevented) and calls router.push itself.
 * - The canvas only draws while a transition runs; otherwise it is idle and click-through.
 * - Reduced motion, no WebGL, or `data-no-transition` on a link: normal navigation.
 * - Back/forward are left alone (the page-enter cut still plays).
 */

const NAMES: Record<string, string> = {
  "/": "Home",
  "/how-it-works": "How it works",
  "/integrations": "Integrations",
  "/pricing": "Pricing",
  "/legal": "Legal & Trust",
  "/login": "Log in",
  "/signup": "Sign up",
  "/new": "New build",
  "/projects": "Projects",
  "/approvals": "Approvals",
  "/logs": "Execution log",
  "/vault": "Vault",
  "/billing": "Billing",
  "/settings": "Settings",
};

const COVER_MS = 620;
const REVEAL_MS = 820;
const MAX_HOLD_MS = 6000;

const VERT = `attribute vec2 a;varying vec2 vUv;void main(){vUv=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform vec2 uOrigin;
uniform float uP;
uniform float uMode;
uniform float uTime;
varying vec2 vUv;

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 hash2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.03;a*=.5;}return v;}
// Distance to the nearest Voronoi edge: hairline cracks in the ice.
float cracks(vec2 p){vec2 i=floor(p),f=fract(p);float d1=8.,d2=8.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 r=g+hash2(i+g)-f;float d=dot(r,r);
    if(d<d1){d2=d1;d1=d;}else if(d<d2){d2=d;}}
  return sqrt(d2)-sqrt(d1);}

void main(){
  float asp=uRes.x/uRes.y;
  vec2 p=vec2(vUv.x*asp,vUv.y);
  vec2 o=vec2(uOrigin.x*asp,uOrigin.y);
  float diag=length(vec2(max(o.x,asp-o.x),max(o.y,1.-o.y)));
  float n=fbm(p*3.2+vec2(uTime*.04,0.));
  float field=length(p-o)/diag+(n-.5)*.38;
  float front=mix(-.22,1.24,uP);
  // Freeze: ice behind the front. Thaw: ice ahead of it (it melts outward from the click).
  float s=uMode<.5?front-field:field-front;
  float ice=smoothstep(0.,.014,s);
  float live=smoothstep(0.,.06,uP)*smoothstep(1.,.94,uP);
  float rim=exp(-abs(s)*70.)*live;
  float halo=exp(-abs(s)*14.)*live*.35;
  float c=cracks(p*5.5+n*1.6);
  float crack=1.-smoothstep(0.,.035,c);
  float fine=1.-smoothstep(0.,.02,cracks(p*17.+n*3.));
  vec3 base=vec3(.016,.024,.043)+vec3(.02,.03,.04)*fbm(p*9.);
  vec3 frost=vec3(.95,.94,.90);
  vec3 teal=vec3(.37,.92,.83);
  vec3 col=base;
  col+=frost*crack*.035*ice;
  col+=frost*fine*.018*ice;
  // Cracks catch the light right behind the moving front.
  col+=frost*crack*.55*exp(-max(s,0.)*22.)*ice*live;
  col+=mix(frost,teal,.3)*rim*.95+teal*halo*.18;
  float a=clamp(max(ice,rim*.95+halo*.4),0.,1.);
  gl_FragColor=vec4(col*a,a);
}`;

type Phase = "idle" | "cover" | "hold" | "reveal";

export function FrostTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const labelRef = React.useRef<HTMLDivElement>(null);
  const [label, setLabel] = React.useState("");
  const st = React.useRef({
    phase: "idle" as Phase,
    t0: 0,
    origin: [0.5, 0.5] as [number, number],
    target: "",
    from: "",
    draw: null as null | ((p: number, mode: number, time: number) => void),
    raf: 0,
    hold: 0 as ReturnType<typeof setTimeout> | 0,
  });

  // Set up GL once; `draw` stays null when WebGL or motion is unavailable, which disables the whole thing.
  React.useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = canvasRef.current!;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT);
    const fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uRes = u("uRes"), uOrigin = u("uOrigin"), uP = u("uP"), uMode = u("uMode"), uTime = u("uTime");

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);

    st.current.draw = (p, mode, time) => {
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uOrigin, st.current.origin[0], st.current.origin[1]);
      gl.uniform1f(uP, p);
      gl.uniform1f(uMode, mode);
      gl.uniform1f(uTime, time);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    return () => {
      window.removeEventListener("resize", resize);
      st.current.draw = null;
    };
  }, []);

  const loop = React.useCallback(() => {
    const s = st.current;
    const canvas = canvasRef.current!;
    const lab = labelRef.current!;
    const now = performance.now();
    const time = now / 1000;
    const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    if (s.phase === "cover") {
      const k = Math.min(1, (now - s.t0) / COVER_MS);
      s.draw?.(ease(k), 0, time);
      lab.style.opacity = String(Math.max(0, (k - 0.55) / 0.45));
      lab.style.transform = `translate3d(0, ${((1 - k) * 24).toFixed(1)}px, 0)`;
      if (k >= 1) {
        s.phase = "hold";
        router.push(s.target);
        s.hold = setTimeout(() => startReveal(), MAX_HOLD_MS);
      }
    } else if (s.phase === "hold") {
      s.draw?.(1, 0, time);
    } else if (s.phase === "reveal") {
      const k = Math.min(1, (now - s.t0) / REVEAL_MS);
      s.draw?.(1 - Math.pow(1 - k, 3), 1, time);
      lab.style.opacity = String(Math.max(0, 1 - k * 3));
      lab.style.transform = `translate3d(0, ${(-k * 30).toFixed(1)}px, 0)`;
      if (k >= 1) {
        s.phase = "idle";
        canvas.style.visibility = "hidden";
        canvas.parentElement!.style.pointerEvents = "none";
        return;
      }
    } else return;
    s.raf = requestAnimationFrame(loop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const startReveal = React.useCallback(() => {
    const s = st.current;
    if (s.phase !== "hold") return;
    if (s.hold) clearTimeout(s.hold);
    s.hold = 0;
    s.phase = "reveal";
    s.t0 = performance.now();
  }, []);

  // The route has changed underneath the ice: give the new page a beat to paint, then thaw.
  React.useEffect(() => {
    const s = st.current;
    if (s.phase === "hold" && pathname !== s.from) {
      const t = setTimeout(startReveal, 90);
      return () => clearTimeout(t);
    }
  }, [pathname, startReveal]);

  React.useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const s = st.current;
      if (!s.draw || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.hasAttribute("download") || a.dataset.noTransition !== undefined) return;
      if (a.target && a.target !== "_self") return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname) return; // same page (or a #hash): let it be
      e.preventDefault();
      if (s.phase !== "idle") return;
      s.origin = [e.clientX / window.innerWidth || 0.5, 1 - (e.clientY / window.innerHeight || 0.5)];
      // Link hrefs carry the base path (the GitHub Pages copy); the router adds it back itself.
      const path = BASE_PATH && url.pathname.startsWith(BASE_PATH) ? url.pathname.slice(BASE_PATH.length) || "/" : url.pathname;
      s.target = path + url.search + url.hash;
      s.from = location.pathname;
      s.phase = "cover";
      s.t0 = performance.now();
      window.dispatchEvent(new Event("corvane:frost"));
      setLabel(NAMES[path] ?? (a.textContent?.trim().slice(0, 32) || ""));
      const canvas = canvasRef.current!;
      canvas.style.visibility = "visible";
      canvas.parentElement!.style.pointerEvents = "auto";
      cancelAnimationFrame(s.raf);
      s.raf = requestAnimationFrame(loop);
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [loop]);

  React.useEffect(() => () => cancelAnimationFrame(st.current.raf), []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[65]">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" style={{ visibility: "hidden" }} />
      <div ref={labelRef} className="absolute inset-0 flex flex-col items-center justify-center opacity-0 will-change-transform">
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#f3efe6]/55">Corvane</span>
        <span className="mt-3 font-[family-name:var(--font-display)] text-[clamp(2.6rem,7vw,6rem)] italic leading-none text-[#f3efe6]">{label}</span>
      </div>
    </div>
  );
}
