import type { LucideIcon } from "lucide-react";

export function ComingSoon({
  icon: Icon,
  title,
  phase,
  children,
}: {
  icon: LucideIcon;
  title: string;
  phase: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-6 py-28 text-center">
      <span className="grid size-12 place-items-center rounded-xl border border-border bg-card text-muted-foreground">
        <Icon className="size-5" />
      </span>
      <h1 className="mt-5 text-xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</p>
      <span className="mt-5 rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">
        Arrives in {phase}
      </span>
    </div>
  );
}
