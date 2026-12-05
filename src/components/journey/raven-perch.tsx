import { cn } from "@/lib/utils";

/**
 * A spot where the scroll-journey raven lands. Empty and decorative: the raven itself is drawn by RavenJourney,
 * which finds every perch by `data-raven-stop` (in document order) and stands the bird on its bottom edge.
 * `face` is the way the bird looks while perched, normally toward the text it sits beside.
 */
export function RavenPerch({ face, ledge = true, className }: { face: "left" | "right"; ledge?: boolean; className?: string }) {
  return (
    <div aria-hidden data-raven-stop data-raven-face={face} className={cn("relative h-40 w-56 md:h-60 md:w-72", className)}>
      {ledge && <span className="absolute inset-x-2 bottom-0 h-px bg-[linear-gradient(90deg,transparent,rgb(255_255_255/0.16),transparent)]" />}
    </div>
  );
}
