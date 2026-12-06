import { Reveal } from "./reveal";

/**
 * Inner-page header after Atlas Motion: a thin rule and eyebrow, then a large uppercase headline whose words rise
 * into place one after another (CSS only; static with reduced motion), and the intro offset to the right below it.
 * The page's arctic film (ArcticFilm) shows through behind.
 */
export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  // Words inside *asterisks* are set in the display serif, italic and lower case, like the home hero's last line.
  const plain = title.replace(/\*/g, "");
  const words: { w: string; em: boolean }[] = [];
  title.split(/(\*[^*]+\*)/).forEach((seg) => {
    const em = seg.startsWith("*");
    (em ? seg.slice(1, -1) : seg).split(" ").filter(Boolean).forEach((w) => words.push({ w, em }));
  });
  return (
    <section className="relative">
      {/* A soft scrim, like a title over bright footage, so the copy reads over the aurora. */}
      <span aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(100deg, rgb(3 5 10 / 0.62) 0%, rgb(3 5 10 / 0.35) 45%, transparent 75%)" }} />
      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-24 md:px-6 md:pb-24 md:pt-32">
        <p className="eyebrow flex items-center gap-3">
          <span aria-hidden className="h-px w-10 bg-white/30" />
          {eyebrow}
        </p>
        <h1
          aria-label={plain}
          className="mt-7 max-w-5xl text-[clamp(2.4rem,5.6vw,5.4rem)] font-semibold uppercase leading-[0.96] tracking-[-0.045em] text-[#f3efe6]"
        >
          {words.map(({ w, em }, i) => (
            <span key={i} aria-hidden className="word-rise">
              <span
                className={em ? "font-[family-name:var(--font-display)] text-[1.08em] font-normal normal-case italic tracking-[-0.02em] text-[#f3efe6]/90" : undefined}
                style={{ animationDelay: `${100 + i * 55}ms` }}
              >
                {w}
              </span>
            </span>
          ))}
        </h1>
        {children && (
          <Reveal delay={0.25 + words.length * 0.05}>
            <div className="mt-8 max-w-xl text-lg leading-relaxed text-[#f3efe6]/70 md:ml-[34%]">{children}</div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
