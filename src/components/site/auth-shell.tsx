import * as React from "react";
import { Parallax } from "@/components/motion/scroll";

const FACTS = [
  ["01", "One goal in", "Describe it in a sentence."],
  ["02", "The flock builds it", "Nine AIs, each on what it does best."],
  ["03", "You stay in charge", "Hard caps, approvals, your own keys."],
] as const;

/**
 * Log in / sign up as a split screen: a tall photograph on the left with the page's line set large (display serif
 * italic accent) and three numbered facts, the form on the right. Below lg the photo panel is hidden and the form
 * stands alone over the page's film.
 */
export function AuthShell({ src, kicker, line, accent, children }: { src: string; kicker: string; line: string; accent: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid min-h-[calc(100dvh-4rem)] max-w-7xl gap-10 px-4 py-10 md:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
      <aside className="relative hidden overflow-hidden rounded-[26px] border border-white/[0.08] lg:block">
        <Parallax speed={0.12} className="absolute -inset-y-12 inset-x-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- decorative, parallaxed */}
          <img src={src} alt="" className="h-full w-full object-cover" />
        </Parallax>
        <span aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgb(3 5 10 / 0.25) 0%, rgb(3 5 10 / 0.1) 40%, rgb(3 5 10 / 0.9) 100%)" }} />
        <span className="absolute left-8 top-7 font-mono text-[11px] uppercase tracking-[0.18em] text-[#f3efe6]/65">Corvane / {kicker}</span>
        <div className="absolute inset-x-8 bottom-8">
          <p className="text-[clamp(3rem,5.6vw,5.6rem)] font-semibold uppercase leading-[0.88] tracking-[-0.05em] text-[#f3efe6]">
            {line}
            <span className="block font-[family-name:var(--font-display)] font-normal normal-case italic tracking-[-0.02em] text-[#f3efe6]/85">{accent}</span>
          </p>
          <ol className="mt-10 grid grid-cols-3 gap-6 border-t border-white/15 pt-5">
            {FACTS.map(([n, t, d]) => (
              <li key={n}>
                <span className="font-mono text-[10px] text-[#f3efe6]/45">{n}</span>
                <p className="mt-2 text-sm font-medium text-[#f3efe6]">{t}</p>
                <p className="mt-1 text-xs leading-snug text-[#f3efe6]/55">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </aside>
      <div className="flex items-center justify-center rounded-[26px] border border-white/[0.06] bg-[#04060b]/70 px-6 py-12 backdrop-blur-xl md:px-12">{children}</div>
    </div>
  );
}
