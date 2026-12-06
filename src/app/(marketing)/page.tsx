import { HeroStage } from "@/components/site/hero-stage";
import { Descent } from "@/components/journey/descent";
import { HowItMoves } from "@/components/journey/how-it-moves";
import { Exploded } from "@/components/journey/exploded";
import { CoreObject } from "@/components/journey/core-object";
import { SmoothScroll } from "@/components/site/smooth-scroll";

const STEPS = [
  {
    n: "01",
    title: "Plan",
    text: "Your sentence becomes a spec, a data model and a map of small tasks with clear pass criteria.",
  },
  {
    n: "02",
    title: "Route & talk",
    text: "Each task goes to the AI best at it. Corvane briefs it, reads every reply, and sends back anything half-done.",
  },
  {
    n: "03",
    title: "Verify",
    text: "Builds, tests and browser checks run on every change. Failures go straight back to the right AI to fix.",
  },
];

/**
 * Home, after atlasmotion.com: hero, then a pinned descent through the night clouds where the Corvane core holds
 * the centre of the screen and turns as you scroll, the sideways steps, and the exploded view where the core comes
 * apart into the AIs it routes to. The core is one fixed WebGL object (CoreObject) driven by those sections.
 */
export default function Home() {
  return (
    <>
      <section aria-label="Start a build">
        <HeroStage />
      </section>
      <Descent />
      <HowItMoves steps={STEPS} />
      <Exploded />
      <SmoothScroll />
      <CoreObject />
    </>
  );
}
