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
 * Load intro: the original teal logo pops up, twists edge-on in 3D as its colour drains, and comes round the other
 * side as the black raven silhouette, which then flies into the header logo's place. ~2.6s. Click or key skips.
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
      // 1. The original teal logo pops up.
      await animate("[data-old]", { scale: [0.35, 1.06, 1], opacity: [0, 1, 1] }, { duration: 0.6, ease });
      if (cancelled) return;
      // 2. It twists: turns edge-on in 3D while the teal drains toward black.
      animate("[data-frost]", { x: ["-120%", "120%"], opacity: [0, 1, 0] }, { duration: 0.55, ease: "easeInOut" });
      await animate(
        "[data-old]",
        { rotateY: [0, 90], rotateZ: [0, -14], scale: [1, 0.9], filter: ["saturate(1) brightness(1)", "saturate(0.2) brightness(0.35)"] },
        { duration: 0.55, ease: [0.55, 0, 0.75, 0.2] },
      );
      if (cancelled) return;
      // 3. ...and comes round the other side as the black silhouette.
      animate("[data-old]", { opacity: 0 }, { duration: 0.01 });
      await animate(
        "[data-new]",
        { opacity: [0, 1], rotateY: [-90, 0], rotateZ: [14, 0], scale: [0.9, 1.04, 1] },
        { duration: 0.7, ease: [0.2, 0.9, 0.3, 1] },
      );
      if (cancelled) return;
      await new Promise((r) => setTimeout(r, 260));
      // 4. The silhouette flies to the header logo and the curtain lifts.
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
      <div className="relative grid place-items-center [perspective:700px]" style={{ width: SIZE, height: SIZE }}>
        <motion.div data-old className="relative overflow-hidden rounded-[22%] [backface-visibility:hidden]" style={{ opacity: 0 }}>
          <OriginalLogo size={SIZE} />
          <span
            data-frost
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,transparent_20%,rgba(230,246,255,0.85)_50%,transparent_80%)]"
            style={{ opacity: 0 }}
          />
        </motion.div>
        <motion.div data-new className="absolute inset-0 grid place-items-center [backface-visibility:hidden]" style={{ opacity: 0 }}>
          <RavenMark size={SIZE * 1.25} />
        </motion.div>
      </div>
    </div>
  );
}
