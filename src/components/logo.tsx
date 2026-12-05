import Link from "next/link";
import { Bird } from "@/components/bird/bird";

/** The bird as a mark: same drawing, small, breathing, not tracking (the hero bird does that). */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <span className={`grid place-items-center ${className}`}>
      <Bird size={40} track={false} title="Corvane" className="h-auto w-full" />
    </span>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 px-1" aria-label="Corvane home">
      <LogoMark />
      <span className="text-[15px] font-medium tracking-[-0.02em]">Corvane</span>
    </Link>
  );
}
