import Link from "next/link";
import { RavenMark } from "@/components/brand/raven-mark";

/**
 * The icy-black raven mark. `data-logo-mark` is where the load intro lands; `ravenHome` marks the footer logo,
 * where the home page's scroll-journey raven twists back into the mark.
 */
export function LogoMark({ className = "size-8", size = 30, ravenHome = false }: { className?: string; size?: number; ravenHome?: boolean }) {
  return (
    <span data-logo-mark data-raven-home={ravenHome || undefined} className={`grid place-items-center ${className}`}>
      <RavenMark size={size} />
    </span>
  );
}

export function Logo({ ravenHome = false }: { ravenHome?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2 px-1" aria-label="Corvane home">
      <LogoMark ravenHome={ravenHome} />
      <span className="text-[15px] font-medium tracking-[-0.02em]">Corvane</span>
    </Link>
  );
}
