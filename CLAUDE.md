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
- Home hero: the still logo mark at 290px (same drawing as the header mark, no throat hackles, fully opaque rim).
  On the first scroll it turns edge-on and a real-time 3D raven (three.js, `src/components/raven/raven3d.ts`: lofted
  body, ~1,000 textured contour feathers, a shoulder/elbow/wrist/hand wing rig with primaries, secondaries and
  coverts, wedge tail, legs; lab at `/raven-lab`) turns into view. `src/components/journey/raven-journey.tsx` ties
  its position to scroll (wingbeat speed follows scroll speed): hero -> Plan, then the pinned sideways section
  (`how-it-moves.tsx`: Plan, Route & talk, Verify slide left) -> workspace card -> footer logo, where it turns back
  into the mark. Night sky (`backgrounds/night-sky.tsx`, WebGL) and Lenis smooth scroll on the home page. Footer
  credits Lusion for the motion reference (user's request). All off with reduced motion.
- Home routing preview: tapping an AI node sends a messenger bird along a comet-trail path carrying that tool's packet.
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
