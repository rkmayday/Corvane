import { Reveal } from "./reveal";

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div aria-hidden className="backdrop absolute inset-0" />
      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-20 md:px-6">
        <Reveal>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">{eyebrow}</p>
          <h1 className="mt-3 max-w-3xl text-balance text-4xl font-semibold tracking-tight md:text-6xl">{title}</h1>
          {children && <div className="mt-5 max-w-2xl text-lg text-muted-foreground">{children}</div>}
        </Reveal>
      </div>
    </section>
  );
}
