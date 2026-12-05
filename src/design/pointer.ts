"use client";

/**
 * One pointer listener for the whole app. Visuals read from here; nothing here touches app state.
 *
 * - Writes --px / --py on <html> at most once per animation frame (for CSS lighting).
 * - Exposes the latest position for rAF-driven visuals (the bird) without causing React renders.
 */

export const pointer = { x: -1, y: -1, active: false };

let started = false;
let frame = 0;

export function startPointerTracking() {
  if (started || typeof window === "undefined") return;
  started = true;
  const root = document.documentElement;

  window.addEventListener(
    "pointermove",
    (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        root.style.setProperty("--px", `${pointer.x}px`);
        root.style.setProperty("--py", `${pointer.y}px`);
      });
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", () => {
    pointer.active = false;
  });
}
