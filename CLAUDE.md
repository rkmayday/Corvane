# Corvane

Autonomous multi-AI coding orchestrator. Single user (Rex). The website is built first, against a mock engine; the real agent engine replaces the mock later without UI changes.

Sources of truth: `docs/blueprint.pdf` (product + architecture) and `docs/policy.pdf` (ethics, safety, governance). The policy is binding: its rules are architectural requirements, equal in priority to features. Build order and status: `docs/PLAN.md`.

## Hard rules from the policy (never weaken)

- Every run needs an explicit, user-set budget cap before it starts.
- Never move above Free-Only mode without an explicit opt-in confirmation.
- Every goal is safety-screened before planning; prohibited categories are refused with a plain reason. Security-testing goals run sandbox-only, no external targets.
- After 3 failed automated fix attempts on one error: pause, show a plain-English diagnosis, ask before spending more.
- Public deploys, live payment keys, outbound emails/webhooks need one-click user approval.
- Every prompt, response and routing decision is logged and visible.
- Before export/push/deploy: secret scan (Gitleaks), license check (flag GPL/AGPL), write `AI_BUILD_MANIFEST.md`.
- Every outbound adapter prompt goes through `SafetyAndBudgetInterceptor`.
- No jailbreaking downstream AIs, no task splitting to dodge their filters, no fake accounts, no rate-limit evasion, no browser automation disguised as human traffic.
- Credentials encrypted at rest, decrypted only in the worker, never returned to the browser. One-click purge of everything.

## Architecture

Keep three layers strictly apart: host web UI (`src/`), orchestration engine (later, `services/orchestrator`), tool adapters (later, `packages/adapters`). The UI talks to the engine only through the event contract in `src/lib/events.ts` and the HTTP routes under `src/app/api`.

## Stack

Next.js 15 App Router, React 19, TypeScript strict, Tailwind v4 (tokens in `src/app/globals.css`), shadcn-style components in `src/components/ui`, Lucide icons, Motion, cmdk, next-themes, zod. Dark-first.

## Commands

- `npm run dev`: dev server on :3000
- `npm run typecheck`
- `npm run build`
