import Link from "next/link";
import { RavenMark } from "@/components/brand/raven-mark";

/** The icy-black raven mark. `data-logo-mark` is where the load intro lands. */
export function LogoMark({ className = "size-8", size = 30 }: { className?: string; size?: number }) {
  return (
    <span data-logo-mark className={`grid place-items-center ${className}`}>
      <RavenMark size={size} />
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
