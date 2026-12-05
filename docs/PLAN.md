# Corvane build plan

Single user. Website first, against a mock engine that emits the same events the real engine will. The policy (`docs/policy.pdf`) applies throughout.

## Website

- [~] **W0 Foundation**: repo, design tokens, light/dark, app shell, ⌘K command menu.
- [~] **W1 Command Center**: goal box, stack preferences, Free/Hybrid/Paid switch, required budget cap, paid opt-in confirm, server-side safety pre-check with refusal screen.
- [ ] **W2 Mock engine**: event contract (`src/lib/events.ts`), SSE route, scripted runs (success, 3-failure circuit breaker, deploy approval, refusal).
- [ ] **W3 Run Theater**: split panes per tool conversation, live task tree (React Flow), timeline, cost meter vs cap.
- [ ] **W4 Human control**: pause/steer, approval cards (deploy, live keys, outbound email/webhooks, tier change), circuit-breaker card.
- [ ] **W5 Audit & export**: searchable audit log, secret-scan + license results, `AI_BUILD_MANIFEST.md` viewer, ZIP / GitHub / preview.
- [ ] **W6 Vault & settings**: BYOK keys (last-4 only), OAuth connections, per-provider zero-retention toggle, purge everything.
- [ ] **W7 Polish**: a11y, responsive, empty/error states, Playwright visual tests.

## Agent (after the website)

- [ ] **A1** Planner + Claude Code in sandbox + QA gate + fix loop, all behind `SafetyAndBudgetInterceptor`.
- [ ] **A2** Checkpointing, real circuit breaker, resume after crash.
- [ ] **A3** Multi-model routing (OpenAI, Gemini, OSS) with zero-retention where supported.
- [ ] **A4** Gitleaks, license check, manifest, approval-gated deploys.
- [ ] **A5** Figma, Lovable via GitHub sync; web-only builders only via official APIs or honest automation.
