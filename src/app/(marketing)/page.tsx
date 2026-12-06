import Link from "next/link";
import { HeroStage } from "@/components/site/hero-stage";
import { Descent } from "@/components/journey/descent";
import { PhotoGallery, type Panel } from "@/components/motion/photo-gallery";
import { Exploded } from "@/components/journey/exploded";
import { Numbers } from "@/components/journey/numbers";
import { FrostWindow } from "@/components/frost-window/frost-window";
import { SmoothScroll } from "@/components/site/smooth-scroll";
import { LineWipe, Marquee, RiseIn } from "@/components/motion/scroll";

const STEPS: Panel[] = [
  {
    src: "/arctic/cave-figure.jpg",
    kicker: "Step one",
    title: "The *plan*",
    line: "One sentence becomes a spec, a data model and a map of small tasks.",
    tags: ["Spec", "Data model", "Task graph", "Pass criteria"],
  },
  {
    src: "/arctic/cave-roof.jpg",
    kicker: "Step two",
    title: "Route & *talk*",
    line: "Each task goes to the AI best at it, briefed, read and sent back if half-done.",
    tags: ["Best-fit routing", "Briefs", "Critiques", "Retries"],
  },
  {
    src: "/arctic/cave-explorer.jpg",
    kicker: "Step three",
    title: "Then we *verify*",
    line: "Builds, tests and browser checks on every change, until it all passes.",
    tags: ["Builds", "Tests", "Browser checks", "Self-healing"],
  },
];

/**
 * Home, after atlasmotion.com, cut like a film: the hero; a pinned descent with line-wipe headlines; a giant
 * marquee that slides sideways with the scroll; a pinned photo gallery of the three steps; the flock, whose columns shear as they
 * rise; a frosted window onto a real aurora photograph that you wipe clear to find the nine AIs (click to open each); and a closing title card. Each scene moves differently; the arctic film plays behind all of it.
 */
export default function Home() {
  return (
    <>
      <section aria-label="Start a build">
        <HeroStage />
      </section>
      <Descent />
      <section aria-hidden className="space-y-2 py-16">
        <Marquee text="Plan · Route · Talk · Verify · Ship ·" speed={0.55} className="text-[clamp(4rem,13vw,12rem)]" />
        <Marquee text="Figma · Lovable · Claude Code · Cursor · Gemini ·" speed={-0.35} outline className="text-[clamp(3rem,9vw,8rem)]" />
      </section>
      <PhotoGallery eyebrow="How a build moves" heading="Into the *machine*" panels={STEPS} />
      <Exploded />
      <FrostWindow />
      <Numbers />
      <section className="relative mx-auto max-w-6xl px-4 pb-40 md:px-6">
        <LineWipe
          lines={["Ready when", "you are."]}
          indent={["0", "clamp(2rem,24vw,22rem)"]}
          className="text-[clamp(2.6rem,7vw,6.6rem)] font-semibold uppercase leading-[0.92] tracking-[-0.045em] text-[#f3efe6]"
        />
        <RiseIn className="mt-12 md:ml-[38%]">
          <p className="max-w-md text-lg leading-relaxed text-[#f3efe6]/70">One sentence is enough to start. Corvane plans it, routes it and stays with it until it ships.</p>
          <Link
            href="/"
            className="mt-8 inline-flex h-12 items-center rounded-full bg-[#f3efe6] px-7 text-sm font-medium uppercase tracking-[0.08em] text-[#05070c] transition-transform duration-300 hover:-translate-y-0.5"
          >
            Start a build
          </Link>
        </RiseIn>
      </section>
      <SmoothScroll />
    </>
  );
}
