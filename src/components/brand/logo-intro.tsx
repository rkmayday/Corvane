"use client";

import * as React from "react";
import { motion, useAnimate } from "motion/react";
import { OriginalLogo, RavenMark } from "./raven-mark";

export const INTRO_KEY = "corvane:intro-seen";

/**
 * Runs before first paint (inlined in <head>): turn the intro on only for the first load of a session,
 * and never for reduced-motion users. No flash either way.
 */
export const INTRO_BOOT_SCRIPT = `try{if(!sessionStorage.getItem("${INTRO_KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.intro="on"}}catch(e){}`;

const SIZE = 104;

/**
 * Load intro: the original logo pops up, frost sweeps across it and drains it to icy black, it turns into the
 * minimalist raven, and the raven flies up into the header logo's place. ~2.4s. Click or any key skips it.
 */
export function LogoIntro() {
  const [scope, animate] = useAnimate();
  const [active, setActive] = React.useState(false);

  React.useEffect(() => {
    if (document.documentElement.dataset.intro !== "on") return;
    setActive(true);
  }, []);

  React.useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const root = document.documentElement;
    const finish = () => {
      if (cancelled) return;
      cancelled = true;
      try {
        sessionStorage.setItem(INTRO_KEY, "1");
      } catch {
        // private mode: just don't remember
      }
      delete root.dataset.intro;
      setActive(false);
    };
    const skip = () => finish();
    window.addEventListener("keydown", skip);
    window.addEventListener("pointerdown", skip);

    (async () => {
      const ease = [0.16, 1, 0.3, 1] as const;
      // 1. The original logo pops up.
      await animate("[data-old]", { scale: [0.35, 1.06, 1], opacity: [0, 1, 1] }, { duration: 0.6, ease });
      if (cancelled) return;
      // 2. Frost sweeps across and the colour drains to icy black.
      animate("[data-frost]", { x: ["-120%", "120%"], opacity: [0, 1, 0] }, { duration: 0.7, ease: "easeInOut" });
      await animate("[data-old]", { filter: ["saturate(1) brightness(1)", "saturate(0) brightness(0.22)"] }, { duration: 0.55, delay: 0.1 });
      if (cancelled) return;
      // 3. It turns into the minimalist raven.
      animate("[data-old]", { opacity: 0, scale: 0.92, filter: "saturate(0) brightness(0.1) blur(6px)" }, { duration: 0.4 });
      await animate("[data-new]", { opacity: [0, 1], scale: [1.12, 1], filter: ["blur(8px)", "blur(0px)"] }, { duration: 0.5, ease });
      if (cancelled) return;
      await new Promise((r) => setTimeout(r, 220));
      // 4. The raven flies to the header logo and the curtain lifts.
      const target = document.querySelector<HTMLElement>("[data-logo-mark]");
      const from = (scope.current as HTMLElement).querySelector<HTMLElement>("[data-new]");
      animate(scope.current, { backgroundColor: "rgba(6,7,8,0)" }, { duration: 0.6, ease: "easeOut" });
      if (target && from) {
        const a = from.getBoundingClientRect();
        const b = target.getBoundingClientRect();
        await animate(
          from,
          { x: b.left + b.width / 2 - (a.left + a.width / 2), y: b.top + b.height / 2 - (a.top + a.height / 2), scale: b.width / a.width },
          { duration: 0.65, ease: [0.65, 0, 0.35, 1] },
        );
      } else {
        await animate(from ?? "[data-new]", { opacity: 0 }, { duration: 0.3 });
      }
      finish();
    })();

    const failsafe = setTimeout(finish, 4000);
    return () => {
      clearTimeout(failsafe);
      window.removeEventListener("keydown", skip);
      window.removeEventListener("pointerdown", skip);
    };
  }, [active, animate, scope]);

  if (!active) return <div className="intro-overlay fixed inset-0 z-[100] bg-[#060708]" aria-hidden />;

  return (
    <div ref={scope} className="intro-overlay fixed inset-0 z-[100] place-items-center bg-[#060708]" aria-hidden>
      <div className="relative grid place-items-center" style={{ width: SIZE, height: SIZE }}>
        <motion.div data-old className="relative overflow-hidden rounded-[22%]" style={{ opacity: 0 }}>
          <OriginalLogo size={SIZE} />
          <span
            data-frost
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,transparent_20%,rgba(230,246,255,0.85)_50%,transparent_80%)]"
            style={{ opacity: 0 }}
          />
        </motion.div>
        <motion.div data-new className="absolute inset-0 grid place-items-center" style={{ opacity: 0 }}>
          <RavenMark size={SIZE} />
        </motion.div>
      </div>
    </div>
  );
}
