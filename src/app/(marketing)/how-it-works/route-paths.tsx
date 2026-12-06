import { RiseIn, ScrubBar, ScrubNumber } from "@/components/motion/scroll";

type Path = { mode: string; steps: string[]; spend: number; spendLabel: string; note: string };

/**
 * Free vs paid routing, as data rather than a table: each mode is a row whose route is a chain of tool chips joined
 * by a rule that draws itself as you scroll, its spend a large figure with a bar scaled to it, and its trade-off in
 * the display serif.
 */
export function RoutePaths({ paths }: { paths: Path[] }) {
  const max = Math.max(...paths.map((p) => p.spend), 1);
  return (
    <ol className="mt-12 divide-y divide-white/[0.08] border-y border-white/[0.08]">
      {paths.map((p, i) => (
        <li key={p.mode}>
          <RiseIn index={i} from={30} className="grid gap-6 py-8 md:grid-cols-[200px_minmax(0,1fr)_220px] md:items-center md:gap-10">
            <div>
              <p className="text-2xl font-semibold uppercase tracking-[-0.03em] text-[#f3efe6]">{p.mode}</p>
              <p className="mt-1 font-[family-name:var(--font-display)] text-lg italic text-[#f3efe6]/60">{p.note}</p>
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {p.steps.map((s, k) => (
                  <span key={s} className="flex items-center gap-2">
                    <span className="rounded-full border border-[#f3efe6]/20 bg-white/[0.04] px-3 py-1.5 text-xs text-[#f3efe6]/90 backdrop-blur-sm">{s}</span>
                    {k < p.steps.length - 1 && <span aria-hidden className="h-px w-5 bg-[#f3efe6]/30" />}
                  </span>
                ))}
              </div>
              <ScrubBar value={1} className="mt-4" color="rgb(243 239 230 / 0.35)" />
            </div>
            <div>
              <p className="text-5xl font-semibold tracking-[-0.05em] text-[#f3efe6]">
                {p.spend === 0 ? "$0" : <ScrubNumber to={p.spend} prefix="≈ $" />}
              </p>
              <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#f3efe6]/50">{p.spendLabel}</p>
              <ScrubBar value={Math.max(0.04, p.spend / max)} className="mt-3 h-[3px]" color="#7fd9cc" />
            </div>
          </RiseIn>
        </li>
      ))}
    </ol>
  );
}
