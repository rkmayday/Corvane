# Corvane build plan

Single user. Website first, against a mock engine that emits the same events the real engine will. Follows `docs/blueprint.pdf`.

Status: W0–W6 built and verified in the browser on Node 22 (2026-12-05).

## Website

- [x] **W0 Foundation**: repo, design tokens, light/dark, app shell, ⌘K command menu.
- [x] **W1 Command Center**: goal box, stack preferences, Free / Hybrid / Paid mode toggle, optional budget cap.
- [x] **W2 Mock engine**: event contract (`src/lib/events.ts`), SSE stream, scripted run (plan → design → scaffold → API → QA self-healing → deploy).
- [x] **W3 Agent-to-Agent Theater**: split panes per tool conversation, live task tree, timeline, token/credit burn counter.
- [x] **W4 Human-in-the-loop**: pause, steer, approve credit spikes and loop escalations.
- [x] **W5 Execution log & export**: searchable log of every turn and routing decision, ZIP / GitHub push / live preview.
- [x] **W6 Vault**: BYOK keys (Anthropic, OpenAI, Google), connected accounts (GitHub, Lovable, Base44, Figma), encrypted at rest.
- [ ] **W7 Polish**: a11y, responsive, empty/error states, Playwright visual tests.

## Full sitemap (built 2026-12-05)

- Public (`src/app/(marketing)`): `/` landing + Command Center, `/how-it-works`, `/integrations`, `/pricing`, `/templates`, `/login`, `/signup` (`/auth` redirects), `/legal` + 7 legal pages.
- App (`src/app/(app)`): `/workspace/[projectId]`, `/projects`, `/approvals`, `/logs`, `/vault`, `/billing`, `/settings`.
- Animations: routing pulse, 3D tilt stack, critique flip, diff morphing, magnetic bar + launch orb, spring spend gauge, slide-to-deploy with scan sweep, time-travel replay.
- Not real yet: sign-in (single user), legal pages are drafts with [PLACEHOLDERS], and charter items marked "Planned" (safety classifier, circuit-breaker pause, payment/outbound approvals, AI_BUILD_MANIFEST.md, Gitleaks, sandboxes).

## Agent (after the website)

- [ ] **A1** Planner (PRD + schema + task DAG) + Claude Code in an E2B/Docker sandbox + QA gate + self-healing fix loop.
- [ ] **A2** Durable runs (LangGraph + Postgres checkpoints), turn limits, semantic loop detection, budget caps.
- [ ] **A3** Routing matrix across OpenAI, Gemini, open-source models.
- [ ] **A4** Cross-tool handoff via git; export, GitHub push, deploy.
- [ ] **A5** Figma tokens, Lovable via GitHub sync, Base44 and other web-only builders via Playwright adapters.
