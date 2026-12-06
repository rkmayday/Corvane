"use client";

import * as React from "react";
import { pointer } from "@/design/pointer";

/**
 * A custom cursor, after Lusion's sites: a small dot that tracks the pointer exactly and a ring that follows with a
 * little lag. Over links and buttons the ring opens up; over anything with data-cursor="Label" it grows into a
 * disc carrying that label (the galleries say "Scroll"). Fine pointers only, never with reduced motion; text inputs
 * keep the normal caret.
 */
export function Cursor() {
  const ring = React.useRef<HTMLDivElement>(null);
  const dot = React.useRef<HTMLDivElement>(null);
  const label = React.useRef<HTMLSpanElement>(null);
  const [on, setOn] = React.useState(false);

  React.useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setOn(true);
    document.documentElement.classList.add("has-cursor");
    let x = -100;
    let y = -100;
    let s = 1;
    let target = 1;
    let text = "";
    let raf = 0;
    const over = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null;
      const labelled = el?.closest<HTMLElement>("[data-cursor]");
      const interactive = el?.closest("a, button, [role=button], input[type=range]");
      const typing = el?.closest("input:not([type=range]), textarea, [contenteditable]");
      text = labelled?.dataset.cursor ?? "";
      target = typing ? 0 : text ? 2.6 : interactive ? 1.7 : 1;
    };
    const frame = () => {
      raf = requestAnimationFrame(frame);
      if (!pointer.active) {
        ring.current!.style.opacity = "0";
        dot.current!.style.opacity = "0";
        return;
      }
      x += (pointer.x - x) * 0.18;
      y += (pointer.y - y) * 0.18;
      s += (target - s) * 0.18;
      ring.current!.style.transform = `translate3d(${x - 18}px, ${y - 18}px, 0) scale(${s.toFixed(3)})`;
      ring.current!.style.opacity = target === 0 ? "0" : "1";
      dot.current!.style.transform = `translate3d(${pointer.x - 3}px, ${pointer.y - 3}px, 0)`;
      dot.current!.style.opacity = text || target === 0 ? "0" : "1";
      label.current!.textContent = text;
      label.current!.style.opacity = text ? "1" : "0";
    };
    window.addEventListener("pointerover", over, { passive: true });
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointerover", over);
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);

  if (!on) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[80]">
      <div ref={ring} style={{ willChange: "transform", opacity: 0 }} className="absolute left-0 top-0 grid size-9 place-items-center rounded-full border border-[#f3efe6]/70 mix-blend-difference transition-opacity duration-200">
        <span ref={label} className="text-[5px] font-medium uppercase tracking-[0.18em] text-[#f3efe6] opacity-0 transition-opacity" />
      </div>
      <div ref={dot} className="absolute left-0 top-0 size-1.5 rounded-full bg-[#f3efe6] mix-blend-difference" style={{ willChange: "transform", opacity: 0 }} />
    </div>
  );
}
