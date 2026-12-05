# Integrating a real engine

This repo is **design and front end only**. There is no AI, no server routes and no database. Everything you see
runs on a scripted demo inside the browser so the experience can be designed and reviewed end to end.

To connect the real orchestrator, you replace **two files**. Nothing in `src/app` or `src/components` needs to change.

## 1. `src/data/runs.ts`: runs, events, controls

Keep the exported names and types; re-implement the bodies against your API.

| Export | What the UI expects | Typical real implementation |
| --- | --- | --- |
| `startRun(req: RunRequest): string` | Returns the new run's id immediately. | `POST /runs` and return the id. If your API is async, return a client-generated id and reconcile. |
| `subscribeToRun(id, onEvent)` | Calls `onEvent` for every past event, then every new one, in `seq` order. Returns an unsubscribe, or `null` if the run doesn't exist. | SSE or WebSocket. Replay history first (e.g. `Last-Event-ID: 0`). |
| `controlRun(id, "pause" \| "resume" \| "cancel" \| { steer })` | Fire and forget. | `POST /runs/:id/control` |
| `answerApproval(id, approvalId, approved, note?)` | Fire and forget. | `POST /runs/:id/approvals/:approvalId` |
| `useRuns()` | React hook: list of `RunSummary`, re-renders on change. | Poll or subscribe to a list endpoint. |
| `usePendingApprovals()` | React hook: approvals waiting on the user. | Same. |
| `getRunEvents(id)`, `downloadRunLog(id)`, `purgeAll()` | Used by the execution log and Settings. | Fetch the log; call your purge endpoint. |

### The event contract

`src/lib/events.ts` is the contract between your engine and the UI. Every screen renders only from these events
(folded into view state by `src/lib/run-state.ts`). Emit them in order with an increasing `seq`:

- `run.started`, `task.created`, `task.status`, `route.decided`
- `turn.sent` / `turn.received`: each AI-to-AI exchange
- `talker.critique`: when your engine catches a placeholder or bad output and sends a correction
- `loop.detected`: same error repeating; strategy changed
- `file.changed` (with an optional `hunk`), `terminal.output`, `preview.updated`
- `fix.attempt`: each automated fix and whether the re-run passed; three failures drive the strike meter
- `cost.tick`, `approval.requested` / `approval.resolved`: `loop_escalation` is the circuit-breaker pause,
  `live_payments` the real-money gate, `deploy_public` the slide-to-deploy gate, `budget_extension` the spend cap
- `secret.scan`, `artifact.ready`, `user.steered`, `run.paused` / `run.resumed`, `run.finished`

`src/data/demo/script.ts` emits a complete, realistic run. Read it as a worked example of the order and content.

## 2. `src/data/vault.ts`: keys and connected accounts

The demo never stores a secret; it keeps only the provider, the last four characters and a date. Your version
should send the key to your backend (encrypted at rest, never returned to the browser) and expose the same
`connectKey`, `disconnect`, `useConnections`, `clearVault`.

## Visuals stay out of state

Animations (the bird, routing pulse, flight, diff morphing, gauges) only *read* state. They never decide anything.
The bird takes a `mood` prop; map your run status to a mood and you're done:

| Run moment | Bird mood |
| --- | --- |
| Waiting for / reading the user's goal | `listening` |
| Planning tasks | `planning` |
| An AI turn is in flight | `negotiating` |
| `talker.critique` or a failing test | `alert` |
| All checks passed | `perched` |
| Launch | `spread` then `flying` |

## Engine switch

`ENGINE` in `src/data/runs.ts` controls what happens after `startRun`:

- `"none"` (default): no agent. The run is created and the workspace shows an "Awaiting agent" placeholder.
  This is where your engine goes: replace the `if (ENGINE === "demo")` line in `startRun` with a call to it.
- `"demo"`: plays the scripted run in `src/data/demo/` (labelled "Placeholder run · no AI connected") so the
  animations can be reviewed. Opt in with `NEXT_PUBLIC_CORVANE_ENGINE=demo` in `.env.local`.

Once your engine is connected, delete `src/data/demo/` and the `"demo"` branch.
