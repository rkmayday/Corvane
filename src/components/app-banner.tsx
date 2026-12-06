import * as React from "react";
import { Parallax } from "@/components/motion/scroll";
import { cn } from "@/lib/utils";

export type BannerStat = { label: string; value: React.ReactNode; note?: string; tone?: "accent" | "warning" };

const italics = (text: string) => text.split(/(\*[^*]+\*)/).map((part, i) => (part.startsWith("*") ? <em key={i}>{part.slice(1, -1)}</em> : part));

/**
 * The app's title card, cut like the marketing pages: a wide photograph drifting with parallax, the page title set
 * large in the heading face over it, a display-serif line with an italic accent (*word*), the page's actions on the
 * right, and an optional strip of big editorial numbers underneath (hairline dividers, no boxes).
 */
export function AppBanner({
  src,
  kicker,
  title,
  line,
  position = "50% 50%",
  actions,
  stats,
  children,
}: {
  src: string;
  kicker: string;
  title: string;
  line: string;
  position?: string;
  actions?: React.ReactNode;
  stats?: BannerStat[];
  /** One short description line under the title card. */
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-10">
      <div className="relative h-[clamp(15rem,38svh,22rem)] overflow-hidden rounded-[22px] border border-white/[0.08]">
        <Parallax speed={0.18} className="absolute -inset-y-16 inset-x-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- decorative, parallaxed */}
          <img src={src} alt="" className="h-full w-full object-cover" style={{ objectPosition: position }} />
        </Parallax>
        <span
          aria-hidden
          className="absolute inset-0"
          style={{ background: "linear-gradient(180deg, rgb(3 5 10 / 0.1) 0%, rgb(3 5 10 / 0.35) 45%, rgb(3 5 10 / 0.88) 100%), linear-gradient(90deg, rgb(3 5 10 / 0.55), transparent 70%)" }}
        />
        <span aria-hidden className="absolute right-5 top-4 font-mono text-[11px] uppercase tracking-[0.18em] text-[#f3efe6]/60">
          Corvane / {kicker}
        </span>
        <div className="relative flex h-full flex-col justify-end gap-5 p-6 md:flex-row md:items-end md:justify-between md:p-9">
          <div className="min-w-0">
            <p className="font-[family-name:var(--font-display)] text-[clamp(1.3rem,2.2vw,1.9rem)] italic leading-none text-[#f3efe6]/80">{italics(line)}</p>
            <h1 className="app-title mt-3 !text-[clamp(2.8rem,6.4vw,5.6rem)] uppercase !leading-[0.88] !tracking-[-0.05em] text-[#f3efe6]">{title}</h1>
          </div>
          {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
        </div>
      </div>
      {children && <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-[#f3efe6]/65">{children}</p>}
      {stats && stats.length > 0 && (
        <dl className={cn("mt-6 grid grid-cols-2 border-y border-white/[0.08]", stats.length >= 4 ? "md:grid-cols-4" : "md:grid-cols-3")}>
          {stats.map((s, i) => (
            <div key={s.label} className={cn("px-1 py-5 md:px-6", i % 2 === 1 && "border-l border-white/[0.08]", i > 0 && "md:border-l", i === 0 && "md:pl-0")}>
              <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#f3efe6]/45">{s.label}</dt>
              <dd
                className={cn(
                  "mt-2 text-[clamp(1.9rem,3.2vw,2.8rem)] font-semibold leading-none tabular-nums tracking-[-0.04em]",
                  s.tone === "accent" ? "text-accent" : s.tone === "warning" ? "text-warning" : "text-[#f3efe6]",
                )}
              >
                {s.value}
              </dd>
              {s.note && <p className="mt-2 font-[family-name:var(--font-display)] text-[15px] italic text-[#f3efe6]/50">{s.note}</p>}
            </div>
          ))}
        </dl>
      )}
    </header>
  );
}

/** A numbered editorial section: mono number, title, hairline, then the content. */
export function AppSection({ n, title, action, className, children }: { n: string; title: string; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("mt-16", className)}>
      <div className="mb-6 flex items-baseline gap-4 border-b border-white/[0.08] pb-3">
        <span className="font-mono text-[11px] text-[#f3efe6]/40">{n}</span>
        <h2 className="text-sm font-medium uppercase tracking-[0.12em] text-[#f3efe6]/85">{title}</h2>
        {action && <span className="ml-auto">{action}</span>}
      </div>
      {children}
    </section>
  );
}
