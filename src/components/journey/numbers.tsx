import { LineWipe, RiseIn, ScrubBar, ScrubNumber } from "@/components/motion/scroll";

const STATS = [
  { to: 9, pad: 2, suffix: "", label: "AIs in the flock", note: "Figma to Claude Code, each on what it does best." },
  { to: 5, pad: 2, suffix: "", label: "Stages in the loop", note: "Plan, route, talk, bridge, verify. Until it passes." },
  { to: 3, pad: 2, suffix: "", label: "Strikes, then it asks", note: "The circuit breaker stops a stuck fix loop for you." },
  { to: 0, pad: 0, suffix: "%", label: "Markup on your keys", note: "Bring your own keys and pay providers directly." },
];

/** The product in four figures: each counts up as it scrolls in, over a rule that draws, with a serif caption. */
export function Numbers() {
  return (
    <section aria-label="Corvane by the numbers" className="mx-auto max-w-6xl px-4 pb-32 pt-10 md:px-6">
      <LineWipe
        lines={["By the", "numbers"]}
        indent={["0", "clamp(2rem,14vw,12rem)"]}
        className="text-[clamp(2.4rem,6vw,5.6rem)] font-semibold uppercase leading-[0.92] tracking-[-0.045em] text-[#f3efe6]"
      />
      <div className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        {STATS.map((s, i) => (
          <RiseIn key={s.label} index={i}>
            <ScrubBar value={1} color="rgb(243 239 230 / 0.5)" />
            <p className="mt-6 text-[clamp(4rem,8vw,7rem)] font-semibold leading-none tracking-[-0.06em] text-[#f3efe6]">
              <ScrubNumber to={s.to} pad={s.pad} suffix={s.suffix} />
            </p>
            <p className="mt-3 font-[family-name:var(--font-display)] text-2xl italic text-[#f3efe6]">{s.label}</p>
            <p className="mt-2 max-w-[18rem] text-[15px] leading-snug text-[#f3efe6]/80">{s.note}</p>
          </RiseIn>
        ))}
      </div>
    </section>
  );
}
