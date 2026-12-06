import { Parallax } from "@/components/motion/scroll";

/**
 * The app's page header band: a wide photograph (from the same graded arctic set as the site) drifting with
 * parallax inside a rounded frame, a mono kicker and a display-serif line with an italic accent (*word*).
 * The page's own title and actions sit below it.
 */
export function AppBanner({ src, kicker, line, position = "50% 50%" }: { src: string; kicker: string; line: string; position?: string }) {
  return (
    <div className="relative mb-8 h-40 overflow-hidden rounded-[22px] border border-white/[0.08] md:h-52">
      <Parallax speed={0.18} className="absolute -inset-y-16 inset-x-0">
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative, parallaxed */}
        <img src={src} alt="" className="h-full w-full object-cover" style={{ objectPosition: position }} />
      </Parallax>
      <span aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgb(3 5 10 / 0.78) 0%, rgb(3 5 10 / 0.35) 55%, rgb(3 5 10 / 0.1) 100%)" }} />
      <div className="relative flex h-full flex-col justify-end p-6 md:p-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#f3efe6]/70">{kicker}</p>
        <p className="mt-2 font-[family-name:var(--font-display)] text-[clamp(1.9rem,3.6vw,3.2rem)] leading-none text-[#f3efe6]">
          {line.split(/(\*[^*]+\*)/).map((part, i) => (part.startsWith("*") ? <em key={i}>{part.slice(1, -1)}</em> : part))}
        </p>
      </div>
    </div>
  );
}
