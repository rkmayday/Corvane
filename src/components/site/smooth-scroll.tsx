"use client";

import * as React from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useReducedMotion } from "motion/react";

/**
 * Inertial scrolling (Lenis) for the home page: wheel and trackpad input glide to a stop, so everything tied to
 * scroll (the raven, the sliding steps, the sky's parallax) moves with weight instead of in notches.
 * Native scroll position is kept, so sticky sections and anchors behave normally. Off with reduced motion.
 */
export function SmoothScroll() {
  const reduce = useReducedMotion();
  React.useEffect(() => {
    if (reduce) return;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9 });
    return () => lenis.destroy();
  }, [reduce]);
  return null;
}
