# Corvane

Website and front end for an autonomous multi-AI coding platform. **Design only: no AI, no server routes, no
database.** Rex's partner integrates the real engine. Product source: `docs/blueprint.pdf`. Integration guide:
`docs/INTEGRATION.md`. Build log: `docs/PLAN.md`.

## Rules

- The UI reads and writes data only through `src/data/runs.ts` and `src/data/vault.ts`. Today they're backed by an
  in-browser scripted demo (`src/data/demo/`). Never add API routes or call `fetch` from components.
- The event union in `src/lib/events.ts` is the contract with the partner's engine. Change it deliberately and update
  `docs/INTEGRATION.md` and the demo script together.
- Visuals never own app state. Animations read props/state; cursor-driven effects read `src/design/pointer.ts` and
  write DOM/CSS directly in rAF, never via React state per frame.
- Animate only transform and opacity (plus SVG attributes in rAF). Respect `prefers-reduced-motion` everywhere.
- Look: "Obsidian". Dark obsidian ground, frosted glass (`.glass`), pointer light (`.lit`, body::before), crisp Geist
  type, brushed-metal primary controls, teal (`accent`) only for live/active state. Avoid generic AI-site tropes:
  gradient headline text, glow blobs, dot grids, neon accents, emoji.
- Brand: the icy-black minimalist raven (`src/components/brand/raven-mark.tsx`) is the logo. On the first load of a
  session, `LogoIntro` shows the original gradient logo popping up, frosting over and turning into the raven, which
  flies into the header. It's switched on before paint by an inline script; skipped for reduced motion; click skips.
- The living bird (`src/components/bird/`) is the hero centerpiece, icy black. Wing rig = arm rotating at the
  shoulder + feathers fanning around their own roots. Moods: idle, planning, negotiating, alert, perched, spread,
  flying. Labs: `/bird-lab`, `/bird-lab/sheet`.
- Interactive backgrounds (`src/components/backgrounds/`): canvas scenes frost, aurora, ripple, feathers behind
  `<InteractiveBackground scene=… />`. Frost is behind the landing hero. Lab: `/backgrounds-lab`.

## Stack

Next.js 15 App Router, React 19, TypeScript strict, Tailwind v4, Motion, Lucide, cmdk, next-themes, zod.

## Commands (Node lives in ~/.local/node/bin)

- `npm run dev` on :3000
- `npm run typecheck`
- `npm run build` (stop the dev server first, or delete `.next` after; both share the folder)
