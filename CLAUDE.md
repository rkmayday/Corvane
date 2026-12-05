# Corvane

Autonomous multi-AI coding orchestrator. Single user (Rex). The website is built first, against a mock engine; the real agent engine replaces the mock later without UI changes.

Source of truth: `docs/blueprint.pdf` (product, architecture, stack). Build order and status: `docs/PLAN.md`.

## Rules from the blueprint

- Keep three layers strictly apart: host web UI (`src/`), orchestration engine (later, `services/orchestrator`), tool adapters (later, `packages/adapters`). The UI talks to the engine only through the event contract in `src/lib/events.ts` and the HTTP routes under `src/app/api`.
- Autonomous by default. Human-in-the-loop is optional: pause at any node, inject a steering note, approve credit spikes past a budget cap.
- Loop termination safeguards are mandatory: max turns per subtask, semantic loop detection (same error repeating → change strategy, then escalate), budget caps.
- Every run produces an execution log showing how the agent coordinated across tools.

## Stack

Next.js 15 App Router, React 19, TypeScript strict, Tailwind v4 (tokens in `src/app/globals.css`), shadcn-style components in `src/components/ui`, Lucide icons, Motion, cmdk, next-themes, zod. Live agent conversations stream over SSE. Dark-first.

## Commands

- `npm run dev`: dev server on :3000
- `npm run typecheck`
- `npm run build`
