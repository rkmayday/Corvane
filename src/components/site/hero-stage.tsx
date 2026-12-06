import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * The landing stage: one image, one statement (Atlas's opening). The homepage only introduces the product; every
 * conversation with Corvane happens in the app, so the hero ends in two ways in rather than a prompt box:
 * start a build (the app's New build page) or see how it works.
 */
export function HeroStage() {
  return (
    <div className="relative">
      <div className="relative mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-6xl flex-col items-center px-4 pb-16 pt-16 md:px-6 md:pt-24">
        {/* Staggered uppercase lines, the middle one stepped right, the last in the display italic. */}
        <h1
          aria-label="Say what to build. We'll handle the rest."
          className="w-full max-w-6xl text-[clamp(2.6rem,7.2vw,7rem)] font-semibold uppercase leading-[0.9] tracking-[-0.05em] text-[#f3efe6]"
        >
          {[
            { words: ["Say", "what"], pad: "0" },
            { words: ["to", "build."], pad: "clamp(2rem,16vw,15rem)" },
            { words: ["We'll", "handle", "the", "rest."], pad: "clamp(1rem,6vw,6rem)", dim: true },
          ].map((line, li) => (
            <span key={li} aria-hidden className="block" style={{ paddingLeft: line.pad }}>
              {line.words.map((w, i) => (
                <span key={w} className={`word-rise ${line.dim ? "font-[family-name:var(--font-display)] normal-case italic tracking-[-0.02em] text-[#f3efe6]/70" : ""}`}>
                  <span style={{ animationDelay: `${150 + (li * 3 + i) * 70}ms` }}>{w}</span>
                </span>
              ))}
            </span>
          ))}
        </h1>
        <p className="mt-10 max-w-lg self-start text-[clamp(1.1rem,1.5vw,1.3rem)] leading-relaxed text-[#f3efe6]/85 md:ml-[38%]">
          Corvane hands each part of your project to the AI that&apos;s best at it, from Figma and Lovable to Claude Code,
          and keeps them talking until it&apos;s built, tested and ready.
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-3 self-start md:ml-[38%]">
          <Link
            href="/new"
            className="group inline-flex h-12 items-center gap-2 rounded-full bg-[#f3efe6] px-7 text-sm font-medium uppercase tracking-[0.08em] text-[#05070c] transition-transform duration-300 hover:-translate-y-0.5"
          >
            Start a build
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>
          <Link
            href="/how-it-works"
            className="inline-flex h-12 items-center rounded-full border border-[#f3efe6]/30 px-7 text-sm font-medium uppercase tracking-[0.08em] text-[#f3efe6] backdrop-blur-sm transition-colors duration-300 hover:border-[#f3efe6]/70"
          >
            How it works
          </Link>
        </div>
        <p aria-hidden className="pointer-events-none absolute bottom-6 right-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#f3efe6]/60 md:right-6">
          Scroll down to explore
        </p>
      </div>
    </div>
  );
}
