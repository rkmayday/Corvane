import Link from "next/link";

export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <span
      className={`grid place-items-center rounded-lg bg-[linear-gradient(135deg,var(--accent),var(--sheen))] text-accent-foreground shadow-[0_6px_20px_-6px_var(--accent)] ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-[58%]" fill="currentColor" aria-hidden>
        <path d="M4 15c3-1 5-4 6-8 2 1 4 1 7-1-1 3-3 5-5 6l5 6c-3 0-6-1-8-3-1 1-3 1-5 0z" />
      </svg>
    </span>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 px-2" aria-label="Corvane home">
      <LogoMark />
      <span className="text-[15px] font-semibold tracking-tight">Corvane</span>
    </Link>
  );
}
