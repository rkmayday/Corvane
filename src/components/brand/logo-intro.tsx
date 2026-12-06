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
/** The opening photographs to have ready before the curtain lifts. */
const PRELOAD = ["/arctic/aurora-alaska.jpg", "/arctic/birch.jpg", "/arctic/cave-figure.jpg"];

/**
 * The preloader, after the film-title openings on atlasmotion.com and Lusion's sites: a counter runs 000 to 100
 * while the opening photographs load, the wordmark rises letter by letter over a hairline, then the black splits
 * like a curtain (top half up, bottom half down) onto the film. Click or any key skips it. At most ~2.4 s.
 */
export function LogoIntro() {
  const [phase, setPhase] = React.useState<"idle" | "count" | "lift" | "done">("idle");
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
    const t0 = performance.now();
    let raf = 0;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      setPhase("lift");
      try {
        sessionStorage.setItem(INTRO_KEY, "1");
      } catch {}
      setTimeout(() => {
        delete document.documentElement.dataset.intro;
        setPhase("done");
      }, 1100);
    };
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      // Time runs the counter to 85; the last stretch waits for the photographs (or gives up at 2.4 s).
      const timePart = Math.min(0.85, t / 1.2);
      const loadPart = loaded / PRELOAD.length;
      const p = t > 2.4 ? 1 : timePart < 0.85 ? timePart : 0.85 + 0.15 * loadPart;
      if (countRef.current) countRef.current.textContent = String(Math.round(p * 100)).padStart(3, "0");
      if (barRef.current) barRef.current.style.transform = `scaleX(${p.toFixed(3)})`;
      if (p >= 1) finish();
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const skip = () => finish();
    window.addEventListener("pointerdown", skip, { once: true });
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, []);

  if (phase === "done") return null;
  const lifting = phase === "lift";
  const curtain = "absolute inset-x-0 bg-[#04060b] transition-transform duration-[1000ms] ease-[cubic-bezier(0.76,0,0.24,1)]";
  return (
    <div aria-hidden className="intro-overlay pointer-events-auto fixed inset-0 z-[70] overflow-hidden">
      <div className={curtain} style={{ top: 0, height: "50.5%", transform: lifting ? "translate3d(0,-100%,0)" : "none" }} />
      <div className={curtain} style={{ bottom: 0, height: "50.5%", transform: lifting ? "translate3d(0,100%,0)" : "none" }} />
      <div
        className="absolute inset-0 flex flex-col items-center justify-center transition-opacity duration-500"
        style={{ opacity: lifting ? 0 : 1 }}
      >
        <p className="flex overflow-hidden text-[clamp(2.4rem,7vw,6rem)] font-semibold tracking-[0.18em] text-[#f3efe6]">
          {[...WORD].map((c, i) => (
            <span key={i} className="intro-letter inline-block" style={{ animationDelay: `${120 + i * 70}ms` }}>
              {c}
            </span>
          ))}
        </p>
        <p className="mt-4 font-[family-name:var(--font-display)] text-xl italic text-[#f3efe6]/60">one goal in, the flock builds it</p>
      </div>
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
