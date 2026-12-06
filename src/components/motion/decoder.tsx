"use client";

import * as React from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/\\|<>_-+*#";
const SELECTOR = ".eyebrow, [data-decode]";
const DURATION = 700;

/**
 * Mono labels decode into place the first time they scroll into view, like a HUD readout (after igloo.inc): each
 * character cycles through random glyphs and locks in from left to right. Works on text nodes only, so markup
 * inside a label survives; runs after hydration and writes the DOM directly (no React state). New labels that
 * arrive with a page change are picked up by a MutationObserver. Reduced motion: nothing happens.
 */
export function Decoder() {
  React.useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new WeakSet<Element>();

    const decode = (el: Element) => {
      const nodes: { node: Text; text: string }[] = [];
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        if (node.data.trim()) nodes.push({ node, text: node.data });
      }
      if (!nodes.length) return;
      const t0 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / DURATION);
        for (const { node, text } of nodes) {
          // Locked prefix grows left to right; the rest flickers. Spaces stay spaces so the layout holds.
          const locked = Math.floor(k * text.length);
          let out = text.slice(0, locked);
          for (let i = locked; i < text.length; i++) {
            const ch = text[i];
            out += ch === " " || ch === "·" || ch === "/" ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
          }
          node.data = out;
        }
        if (k < 1) requestAnimationFrame(step);
        else for (const { node, text } of nodes) node.data = text;
      };
      requestAnimationFrame(step);
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting || seen.has(e.target)) continue;
          seen.add(e.target);
          io.unobserve(e.target);
          decode(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    const scan = () => document.querySelectorAll(SELECTOR).forEach((el) => !seen.has(el) && io.observe(el));
    scan();
    let pending = 0;
    const mo = new MutationObserver(() => {
      if (pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        scan();
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(pending);
    };
  }, []);
  return null;
}
