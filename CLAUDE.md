# Corvane

Website and front end for an autonomous multi-AI coding platform. **Design only: no AI, no server routes, no
database.** Rex's partner integrates the real engine. Product source: `docs/blueprint.pdf`. Integration guide:
`docs/INTEGRATION.md`. Build log: `docs/PLAN.md`.

## Rules

- The UI reads and writes data only through `src/data/runs.ts` and `src/data/vault.ts`. No agent is connected:
  `ENGINE = "none"` by default, so builds open an "Awaiting agent" placeholder. The scripted demo
  (`src/data/demo/`) is opt-in via NEXT_PUBLIC_CORVANE_ENGINE=demo for reviewing animations. Rex's partner builds
  the agent. Never add API routes or call `fetch` from components.
- The event union in `src/lib/events.ts` is the contract with the partner's engine. Change it deliberately and update
  `docs/INTEGRATION.md` and the demo script together.
- Visuals never own app state. Animations read props/state; cursor-driven effects read `src/design/pointer.ts` and
  write DOM/CSS directly in rAF, never via React state per frame.
- Animate only transform and opacity (plus SVG attributes in rAF). Respect `prefers-reduced-motion` everywhere.
- Look: "Obsidian". Dark obsidian ground, frosted glass (`.glass`), pointer light (`.lit`, body::before), crisp Geist
  type, brushed-metal primary controls, teal (`accent`) only for live/active state. Avoid generic AI-site tropes:
  gradient headline text, glow blobs, dot grids, neon accents, emoji.
- Brand: the raven silhouette mark (`src/components/brand/raven-mark.tsx`) is the logo. On the first load of a
  session, `LogoIntro` pops up the original teal logo, twists it edge-on in 3D and brings it round as the black
  silhouette, which flies into the header. It's switched on before paint by an inline script; skipped for reduced motion; click skips.
- The living bird (`src/components/bird/`) is the hero centerpiece: a black silhouette drawn in two passes (rim-light
  strokes behind, solid ink on top) so only edges facing the pointer catch an iridescent light. Wing rig = arm
  rotating at the shoulder + feathers fanning around their own roots. Moods: idle, listening, planning, negotiating,
  alert, perched, spread, flying. Labs: `/bird-lab`, `/bird-lab/sheet`. The logo mark is the same silhouette, still.
- Home follows atlasmotion.com (cited in the footer with Lusion). No mountains, moon, bird or centre ball (Rex).
  Backgrounds: `backgrounds/arctic-film.tsx`, every page a short arctic film of real photographs (`public/arctic`,
  credited; real night shots only, no day-for-night). Cuts assemble the next shot like a puzzle, tile by tile.
  Scroll motion kit: `components/motion/scroll.tsx` (Parallax, RiseIn, LineWipe, ScrollWords, Marquee),
  all scroll-scrubbed on one rAF loop. Home: hero, pinned descent, marquee band, pinned sideways steps, the flock
  (columns that shear as they rise), closing title card. How it works: stacking stage cards. Templates removed.
- The marketing site only introduces the product: no prompt box on the homepage (Rex). Every conversation starts
  in the app at `/new` (New build page, `app/(app)/new`); all "start a build" links point there.
- Type: Geist (body), Schibsted Grotesk (`--font-heading`, h1-h3 and `.app-title`), Instrument Serif
  (`--font-display`, italic accents). Data is shown visually, not in tables: `ScrubBar`/`ScrubNumber` in
  `motion/scroll.tsx`, `journey/numbers.tsx` (home "By the numbers"), `how-it-works/route-paths.tsx` (routing modes).
  No DeepSeek anywhere (Rex); the open-weight tool is labelled "Open models".
- Page transitions: `site/frost-transition.tsx` (root layout), a WebGL freeze from the click point, the destination's
  name, then a thaw onto the new page. Internal same-tab links only; `data-no-transition` opts a link out.
- Opening: `brand/logo-intro.tsx` grows CORVANE out of black ice (WebGL, pointer torch) then thaws onto the site.
  Mono labels (`.eyebrow`, `[data-decode]`) decode into place on first view (`motion/decoder.tsx`). Optional
  synthesised wind + ice-crackle sound (`site/ambient-sound.tsx`, marketing pages, off by default). Competitor
  benchmark: igloo.inc (Awwwards SOTY 2024).
- Home has no 3D ice crystals and no "wipe the glass" section (both removed by Rex). Integrations rows have no
  hover photos (they covered the text).
- Home steps (`journey/step-journey.tsx`): scrolling down into them, the plan page arrives as a checkerboard of its
  own photo (tiles on a fixed layer on <body>, lined up exactly with the pinned page; scrubbed, reverses). No black.
  Then one smoothed camera move: down-left to step two (the AIs talk to each other; Corvane only talks to you when you
  ask or when it's finished), down-right to step three. Each step's photo is two squares wide and overlaps the next by
  a quarter screen, fading in over it (CSS mask), so the backgrounds blend. Details are plain type: no borders, boxes,
  lines, coloured dots or teal accents (Rex). At the end, step three fades while "One core. Nine minds." (pulled up a screen,
  `.after-steps`) rises over it. No coloured dots beside AI names anywhere (Rex).
- Integrations (`integrations/connect-journey.tsx`): "Two means of connection" with a white Roman numeral II
  beside the words, over a snowy mountain at night (snowpeak.jpg, CC BY-SA 2.0) that starts blurred (crossfade from
  snowpeak-blur.jpg). Scrolling, II's two strokes mold into the mountains' skyline (traced from the photo, `ridge.ts`),
  once traced, the mountain comes into focus and the line fades: that world is page one. Then page one's words
  and mountains fade to the sky alone (snowpeak-sky.jpg); the line returns along the vanished ridge, gathers into II
  again and draws a sailboat (`BOAT_LINES` in ridge.ts); page two, a moonlit sailboat (boat.jpg, mirrored, anchored
  right), fades in blurred around it, focuses as the line fades, and "Your keys" comes up (section 810svh). There is no
  third page: Corvane won't provide its own compute, so no "platform credits" anywhere (Rex). No blocks, no staircase (Rex). Then the index
  (`.after-pinned`) rises as it fades. Mobile menu starts with Home.
- Scroll feel: Lenis (lerp 0.1) on home and integrations; the pinned journeys read the scroll directly (no second
  smoothing layer), with short holds and a mostly-linear camera ease, so pages move with the hand (Rex: "natural").
- Design doc (Claude Docs): https://claude.ai/artifact/1qYox83EVVNWL9zd3hGY7S
- Home flock: the "One core. Nine minds." list (`journey/exploded.tsx`) then By the numbers (`journey/numbers.tsx`).
  Rex tried wallet cards with a calligraphic font and asked to go back to this; don't reintroduce them.
- Depth: fixed grain layer (body::after), vignette, optical `.glass` (lit edge via masked ::before, layered shadows).
- Audit of the site against Rex's brief: `docs/AUDIT.md` (lists what's next).
- Interactive backgrounds (`src/components/backgrounds/`): canvas scenes frost, aurora, ripple, feathers behind
  `<InteractiveBackground scene=… />`. Frost is behind the landing hero. Lab: `/backgrounds-lab`.

## Stack

Next.js 15 App Router, React 19, TypeScript strict, Tailwind v4, Motion, three.js, Lenis, Lucide, cmdk, next-themes, zod.

## Commands (Node lives in ~/.local/node/bin)

- `npm run dev` on :3000
- `npm run typecheck`
- `npm run build` (stop the dev server first, or delete `.next` after; both share the folder)
- `scripts/deploy-pages.sh`: publishes the shareable copy, https://rkmayday.github.io/Corvane/ (a static export
  under /Corvane, force-pushed to the gh-pages branch). It doesn't update itself: rerun it after pushing changes.
  Static-copy rules: link workspaces with `workspaceHref()` (`src/lib/paths.ts`); photos as plain "/arctic/..."
  strings are fine (the script points them under /Corvane); no server features.
