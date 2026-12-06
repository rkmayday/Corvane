"use client";

import * as React from "react";

/** Session key: the preloader plays once per browser session. */
export const INTRO_KEY = "corvane:intro-seen";

/**
 * Set before first paint (inline in <head>): on a first visit in the session, without reduced motion, mark the
 * document so the preloader overlay shows from the very first frame (no flash of the page underneath).
 */
export const INTRO_BOOT_SCRIPT = `try{if(!sessionStorage.getItem("${INTRO_KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.intro="on"}}catch(e){}`;

const WORD = "CORVANE";
/** The opening photographs to have ready before the ice thaws. */
const PRELOAD = ["/arctic/aurora-alaska.jpg", "/arctic/birch.jpg", "/arctic/cave-figure.jpg"];
const THAW_MS = 1250;

const VERT = `attribute vec2 a;varying vec2 vUv;void main(){vUv=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;

/**
 * The opening frame: a sheet of black ice with hairline cracks. Frost crystals grow inside the wordmark (a soft,
 * blurred copy of the letters steers the growth; the crisp copy takes over at the end so it reads cleanly), with a
 * lit rim on the growing edge. The pointer is a torch: cracks and frost glint near it. Then the ice thaws outward
 * from the centre onto the site.
 */
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform vec2 uPtr;
uniform float uP;
uniform float uThaw;
uniform float uTime;
uniform float uHasMask;
uniform sampler2D uMask;
varying vec2 vUv;

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
vec2 hash2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.03;a*=.5;}return v;}
float cracks(vec2 p){vec2 i=floor(p),f=fract(p);float d1=8.,d2=8.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 r=g+hash2(i+g)-f;float d=dot(r,r);
    if(d<d1){d2=d1;d1=d;}else if(d<d2){d2=d;}}
  return sqrt(d2)-sqrt(d1);}

void main(){
  float asp=uRes.x/uRes.y;
  vec2 p=vec2(vUv.x*asp,vUv.y);
  vec2 ptr=vec2(uPtr.x*asp,uPtr.y);
  float n=fbm(p*4.+vec2(uTime*.03,-uTime*.02));
  vec3 frost=vec3(.95,.94,.90);
  vec3 teal=vec3(.37,.92,.83);

  // The sheet of ice.
  float c=cracks(p*5.5+n*1.6);
  float crack=1.-smoothstep(0.,.035,c);
  float fine=1.-smoothstep(0.,.02,cracks(p*17.+n*3.));
  float torch=exp(-length(p-ptr)*5.5);
  vec3 col=vec3(.016,.024,.043)+vec3(.02,.03,.04)*fbm(p*9.);
  col+=frost*(crack*.035+fine*.015);
  col+=frost*(crack*.5+fine*.22)*torch;

  // Frost crystallising inside the letters: a noisy front sweeps across the word, left to right.
  vec4 m=texture2D(uMask,vUv)*uHasMask;
  float crisp=m.r, soft=m.g;
  float grow=uP*1.4-(vUv.x*.6+.2)+(n-.5)*.32+soft*.12;
  float letter=crisp*smoothstep(0.,.04,grow);
  float rim=exp(-abs(grow)*30.)*smoothstep(.05,.6,soft)*(1.-smoothstep(.85,1.,uP));
  float crystal=.8+.2*fine+.1*fbm(p*30.);
  vec3 letterCol=frost*crystal*(1.+torch*.35);
  col+=frost*pow(soft,3.)*.035*smoothstep(0.,.3,grow);
  col=mix(col,letterCol,letter);
  col+=mix(frost,teal,.35)*rim*.7;

  // The thaw, outward from the centre.
  vec2 o=vec2(.5*asp,.5);
  float field=length(p-o)/length(vec2(.5*asp,.5))+(n-.5)*.38;
  float front=mix(-.22,1.24,uThaw);
  float s=field-front;
  float ice=smoothstep(0.,.014,s);
  float live=smoothstep(0.,.06,uThaw)*smoothstep(1.,.94,uThaw);
  float trim=exp(-abs(s)*70.)*live;
  col+=mix(frost,teal,.3)*trim*.95;
  float a=clamp(max(ice,trim*.95),0.,1.);
  gl_FragColor=vec4(col*a,a);
}`;

/**
 * The preloader. A counter runs 000 to 100 while the opening photographs load and frost grows the CORVANE wordmark
 * out of black ice (WebGL); then the ice thaws outward onto the film. Click or any key skips it. At most ~2.4 s plus
 * the thaw. Without WebGL it falls back to letters rising and a curtain split.
 */
export function LogoIntro() {
  const [phase, setPhase] = React.useState<"idle" | "count" | "lift" | "done">("idle");
  const [gl, setGl] = React.useState<"pending" | "on" | "off">("pending");
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const countRef = React.useRef<HTMLSpanElement>(null);
  const barRef = React.useRef<HTMLSpanElement>(null);

  React.useEffect(() => {
    if (document.documentElement.dataset.intro !== "on") return;
    setPhase("count");
    let loaded = 0;
    for (const src of PRELOAD) {
      const img = new Image();
      img.onload = img.onerror = () => (loaded += 1);
      img.src = src;
    }

    // --- WebGL setup (falls back to the DOM letters if anything fails) ---
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    let draw: ((p: number, thaw: number, time: number) => void) | null = null;
    let disposeGl = () => {};
    const ptr = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    if (ctx) {
      const g = ctx;
      const sh = (type: number, src: string) => {
        const s = g.createShader(type)!;
        g.shaderSource(s, src);
        g.compileShader(s);
        return g.getShaderParameter(s, g.COMPILE_STATUS) ? s : null;
      };
      const vs = sh(g.VERTEX_SHADER, VERT);
      const fs = sh(g.FRAGMENT_SHADER, FRAG);
      const prog = g.createProgram()!;
      if (vs && fs) {
        g.attachShader(prog, vs);
        g.attachShader(prog, fs);
        g.linkProgram(prog);
      }
      if (vs && fs && g.getProgramParameter(prog, g.LINK_STATUS)) {
        g.useProgram(prog);
        const buf = g.createBuffer();
        g.bindBuffer(g.ARRAY_BUFFER, buf);
        g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
        const loc = g.getAttribLocation(prog, "a");
        g.enableVertexAttribArray(loc);
        g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
        const u = (n: string) => g.getUniformLocation(prog, n);
        const uRes = u("uRes"), uPtr = u("uPtr"), uP = u("uP"), uThaw = u("uThaw"), uTime = u("uTime"), uHasMask = u("uHasMask");
        const tex = g.createTexture();
        g.bindTexture(g.TEXTURE_2D, tex);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
        let hasMask = 0;

        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.round(window.innerWidth * dpr);
        canvas.height = Math.round(window.innerHeight * dpr);
        g.viewport(0, 0, canvas.width, canvas.height);

        // The wordmark mask: red = crisp letters, green = a soft blurred copy that steers the frost.
        const buildMask = () => {
          const w = canvas.width, h = canvas.height;
          const mc = document.createElement("canvas");
          mc.width = w;
          mc.height = h;
          const c2 = mc.getContext("2d")!;
          // Opaque base: otherwise near-transparent blur fringe gets un-premultiplied to full strength on upload.
          c2.fillStyle = "#000";
          c2.fillRect(0, 0, w, h);
          const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-schibsted").trim() || "system-ui, sans-serif";
          const size = Math.min(w * 0.13, h * 0.2);
          c2.font = `600 ${size}px ${fam}`;
          c2.textAlign = "center";
          c2.textBaseline = "middle";
          (c2 as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${(size * 0.06).toFixed(1)}px`;
          const y = h * 0.47;
          c2.filter = `blur(${Math.round(size * 0.12)}px)`;
          c2.fillStyle = "rgb(0,255,0)";
          c2.fillText(WORD, w / 2, y);
          c2.filter = "none";
          c2.globalCompositeOperation = "lighter";
          c2.fillStyle = "rgb(255,0,0)";
          c2.fillText(WORD, w / 2, y);
          g.bindTexture(g.TEXTURE_2D, tex);
          g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
          g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, mc);
          hasMask = 1;
        };
        Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 700))]).then(buildMask);

        draw = (p, thaw, time) => {
          ptr.x += (ptr.tx - ptr.x) * 0.08;
          ptr.y += (ptr.ty - ptr.y) * 0.08;
          g.uniform2f(uRes, canvas.width, canvas.height);
          g.uniform2f(uPtr, ptr.x, ptr.y);
          g.uniform1f(uP, p);
          g.uniform1f(uThaw, thaw);
          g.uniform1f(uTime, time);
          g.uniform1f(uHasMask, hasMask);
          g.clearColor(0, 0, 0, 0);
          g.clear(g.COLOR_BUFFER_BIT);
          g.drawArrays(g.TRIANGLES, 0, 3);
        };
        disposeGl = () => g.getExtension("WEBGL_lose_context")?.loseContext();
      }
    }
    setGl(draw ? "on" : "off");
    const onMove = (e: PointerEvent) => {
      ptr.tx = e.clientX / window.innerWidth;
      ptr.ty = 1 - e.clientY / window.innerHeight;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const t0 = performance.now();
    let raf = 0;
    let liftAt = 0;
    let p = 0;
    const finish = () => {
      if (liftAt) return;
      liftAt = performance.now();
      setPhase("lift");
      try {
        sessionStorage.setItem(INTRO_KEY, "1");
      } catch {}
      setTimeout(() => {
        delete document.documentElement.dataset.intro;
        setPhase("done");
      }, draw ? THAW_MS : 1100);
    };
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      if (!liftAt) {
        // Time runs the counter to 85; the last stretch waits for the photographs (or gives up at 2.4 s).
        const timePart = Math.min(0.85, t / 1.2);
        const loadPart = loaded / PRELOAD.length;
        p = t > 2.4 ? 1 : timePart < 0.85 ? timePart : 0.85 + 0.15 * loadPart;
        if (countRef.current) countRef.current.textContent = String(Math.round(p * 100)).padStart(3, "0");
        if (barRef.current) barRef.current.style.transform = `scaleX(${p.toFixed(3)})`;
        if (p >= 1) finish();
      }
      const thawK = liftAt ? Math.min(1, (now - liftAt) / THAW_MS) : 0;
      draw?.(liftAt ? 1 : p, 1 - Math.pow(1 - thawK, 2.4), t);
      if (thawK < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const skip = () => finish();
    window.addEventListener("pointerdown", skip, { once: true });
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
      disposeGl();
    };
  }, []);

  if (phase === "done") return null;
  const lifting = phase === "lift";
  const curtain = "absolute inset-x-0 bg-[#04060b] transition-transform duration-[1000ms] ease-[cubic-bezier(0.76,0,0.24,1)]";
  return (
    <div aria-hidden className="intro-overlay pointer-events-auto fixed inset-0 z-[70] overflow-hidden">
      {/* Curtains: the cover under the ice until it starts to thaw, and the whole exit when there is no WebGL. */}
      {(gl !== "on" || !lifting) && (
        <>
          <div className={curtain} style={{ top: 0, height: "50.5%", transform: lifting ? "translate3d(0,-100%,0)" : "none" }} />
          <div className={curtain} style={{ bottom: 0, height: "50.5%", transform: lifting ? "translate3d(0,100%,0)" : "none" }} />
        </>
      )}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {gl === "off" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center transition-opacity duration-500" style={{ opacity: lifting ? 0 : 1 }}>
          <p className="flex overflow-hidden text-[clamp(2.4rem,7vw,6rem)] font-semibold tracking-[0.18em] text-[#f3efe6]">
            {[...WORD].map((c, i) => (
              <span key={i} className="intro-letter inline-block" style={{ animationDelay: `${120 + i * 70}ms` }}>
                {c}
              </span>
            ))}
          </p>
        </div>
      )}
      <p
        className="absolute inset-x-0 text-center font-[family-name:var(--font-display)] text-xl italic text-[#f3efe6]/60 transition-opacity duration-500"
        style={{ top: "calc(47% + min(13vw, 20vh) * 0.62)", opacity: lifting ? 0 : 1 }}
      >
        one goal in, the flock builds it
      </p>
      <div className="absolute inset-x-6 bottom-8 flex items-center gap-4 transition-opacity duration-500 md:inset-x-10" style={{ opacity: lifting ? 0 : 1 }}>
        <span ref={countRef} className="font-mono text-xs tabular-nums tracking-[0.2em] text-[#f3efe6]/80">
          000
        </span>
        <span className="relative h-px flex-1 overflow-hidden bg-white/10">
          <span ref={barRef} className="absolute inset-0 origin-left bg-[#f3efe6]/70" style={{ transform: "scaleX(0)" }} />
        </span>
        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#f3efe6]/50">Arctic films</span>
      </div>
    </div>
  );
}
