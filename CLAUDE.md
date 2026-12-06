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
- Home follows atlasmotion.com (cited in the footer with Lusion). No mountains and no flying bird (Rex's call).
  `backgrounds/night-sky.tsx`: one shader, a scene per page (home descent through cloud decks to a cloud sea,
  aurora on how-it-works, cloud sea on integrations/legal, high moon on pricing, moonrise on login, dimmed in the
  app). The moon is NASA LRO data (`public/textures`, public domain). Home: hero, pinned descent with line-wipe
  headlines, pinned sideways steps, then the exploded view; `journey/core-object.tsx` is the centrepiece (a
  machined core with nine AI modules) that holds the centre, turns with scroll and explodes into labelled modules.
  Templates were removed. The workspace still uses the 3D raven status bird (`raven/raven-perch-3d.tsx`).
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
