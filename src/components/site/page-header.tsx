import { Reveal } from "./reveal";

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b border-white/[0.06]">
      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-20 md:px-6">
        <Reveal>
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mt-4 max-w-3xl text-balance text-[clamp(2.4rem,5.5vw,4.4rem)] font-medium leading-[1.03] tracking-[-0.045em]">{title}</h1>
          {children && <div className="mt-5 max-w-2xl text-lg text-muted-foreground">{children}</div>}
        </Reveal>
      </div>
    </section>
  );
}
