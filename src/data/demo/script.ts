/**
 * Mock engine (W2). Plays a realistic scripted run through the same event contract and control primitives the
 * real orchestrator will use. One run exercises everything the Theater must render: routing decisions,
 * Talker follow-ups on incomplete work, the QA self-healing loop, semantic loop detection with an automatic
 * strategy change, budget-cap approvals (when a cap is set), and the final repo / ZIP / preview.
 *
 * Nothing here contacts any real service. Artifact URLs use the mock:// scheme.
 */

import type { ToolId } from "@/lib/events";
import type { Mode } from "@/lib/run-request";
import {
  type RunRecord,
  StopRun,
  checkpoint,
  emit,
  finishRun,
  requestApproval,
} from "./store";

type Route = { tool: ToolId; model: string; costPerTurn: number; rationale: string };
type Step = "plan" | "design" | "scaffold" | "backend" | "fix" | "qa";

const ROUTES: Record<Step, Record<Mode, Omit<Route, "rationale">>> = {
  plan: {
    free: { tool: "oss", model: "deepseek-v3 · free tier", costPerTurn: 0 },
    hybrid: { tool: "planner", model: "claude-sonnet-5-5", costPerTurn: 0.04 },
    paid: { tool: "planner", model: "claude-opus-5-5", costPerTurn: 0.22 },
  },
  design: {
    free: { tool: "figma", model: "Figma AI · free", costPerTurn: 0 },
    hybrid: { tool: "figma", model: "Figma AI · free", costPerTurn: 0 },
    paid: { tool: "figma", model: "Figma Make", costPerTurn: 0.1 },
  },
  scaffold: {
    free: { tool: "lovable", model: "Lovable · free tier", costPerTurn: 0 },
    hybrid: { tool: "lovable", model: "Lovable · free tier", costPerTurn: 0 },
    paid: { tool: "lovable", model: "Lovable · paid credits", costPerTurn: 0.45 },
  },
  backend: {
    free: { tool: "oss", model: "deepseek-v3 · free tier", costPerTurn: 0 },
    hybrid: { tool: "claude-code", model: "claude-sonnet-5-5", costPerTurn: 0.35 },
    paid: { tool: "claude-code", model: "claude-opus-5-5", costPerTurn: 0.9 },
  },
  fix: {
    free: { tool: "gemini", model: "gemini flash · free tier", costPerTurn: 0 },
    hybrid: { tool: "claude-code", model: "claude-sonnet-5-5", costPerTurn: 0.3 },
    paid: { tool: "claude-code", model: "claude-opus-5-5", costPerTurn: 0.8 },
  },
  qa: {
    free: { tool: "qa", model: "sandbox runner", costPerTurn: 0 },
    hybrid: { tool: "qa", model: "sandbox runner", costPerTurn: 0 },
    paid: { tool: "qa", model: "sandbox runner", costPerTurn: 0 },
  },
};

const RATIONALE: Record<Step, Record<Mode, string>> = {
  plan: {
    free: "Free-only mode: open-source reasoning model for decomposition.",
    hybrid: "Planning errors compound downstream; a mid-tier frontier model is worth the few cents.",
    paid: "Max-performance mode: strongest reasoning model for the spec and task graph.",
  },
  design: {
    free: "Figma's free tier covers wireframes and token export.",
    hybrid: "Figma's free tier covers wireframes and token export.",
    paid: "Figma Make produces richer component specs for the builder.",
  },
  scaffold: {
    free: "Lovable gives a portable React + Supabase codebase that syncs to GitHub.",
    hybrid: "Lovable's free tier is enough for the initial scaffold.",
    paid: "Lovable paid credits for a fuller first pass.",
  },
  backend: {
    free: "Free-only mode: open-source model writes the custom API as diffs.",
    hybrid: "Custom integrations need repo-wide edits and test runs: Claude Code.",
    paid: "Custom integrations need repo-wide edits and test runs: Claude Code on the top model.",
  },
  fix: {
    free: "Free-only mode: Gemini's free tier reads the stack trace and proposes a fix.",
    hybrid: "Targeted fix in the repo with tests re-run: Claude Code.",
    paid: "Targeted fix in the repo with tests re-run: Claude Code on the top model.",
  },
  qa: {
    free: "Build, lint, typecheck and browser tests run in the isolated sandbox.",
    hybrid: "Build, lint, typecheck and browser tests run in the isolated sandbox.",
    paid: "Build, lint, typecheck and browser tests run in the isolated sandbox.",
  },
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const jitter = (ms: number) => Math.round(ms * (0.7 + Math.random() * 0.6));
const money = (n: number) => Math.round(n * 100) / 100;

function route(step: Step, mode: Mode): Route {
  return { ...ROUTES[step][mode], rationale: RATIONALE[step][mode] };
}

export async function runDemoScript(run: RunRecord) {
  try {
    await script(run);
  } catch (err) {
    if (err instanceof StopRun) finishRun(run, err.outcome, err.summary);
    else finishRun(run, "failed", `The engine hit an unexpected error: ${String(err)}`);
  }
}

async function script(run: RunRecord) {
  const turns = new Map<string, number>();

  const status = (taskId: string, s: Parameters<typeof taskStatus>[2], note?: string) => taskStatus(run, taskId, s, note);

  const decide = (taskId: string, r: Route) =>
    emit(run, { type: "route.decided", taskId, tool: r.tool, model: r.model, rationale: r.rationale });

  /** One Talker exchange: budget check, prompt (plus any steering), wait, response, cost. */
  async function talk(taskId: string, r: Route, prompt: string, response: string, tokens: number, wait = 1800) {
    await checkpoint(run);
    await ensureBudget(run, r.costPerTurn);
    const key = `${taskId}:${r.tool}`;
    const turn = (turns.get(key) ?? 0) + 1;
    turns.set(key, turn);
    const steering = run.steerNotes.splice(0);
    const fullPrompt = steering.length
      ? `${prompt}\n\nAdditional direction from the user:\n${steering.map((s) => `- ${s}`).join("\n")}`
      : prompt;
    emit(run, { type: "turn.sent", taskId, tool: r.tool, turn, prompt: fullPrompt });
    await sleep(jitter(wait));
    await checkpoint(run);
    emit(run, { type: "turn.received", taskId, tool: r.tool, turn, response, tokens });
    if (r.costPerTurn > 0 || tokens > 0) {
      run.spentUsd = money(run.spentUsd + r.costPerTurn);
      run.tokens += tokens;
      emit(run, { type: "cost.tick", spentUsd: run.spentUsd, budgetUsd: run.budgetUsd, tokens: run.tokens, tool: r.tool });
    }
    await sleep(jitter(450));
  }

  const goal = run.goal;
  const stack = run.stack.length ? run.stack.join(", ") : "no preference (choose sensible defaults)";

  // 1. Plan
  emit(run, { type: "task.created", taskId: "plan", title: "Write PRD, data schema and task graph", dependsOn: [] });
  status("plan", "running");
  const planR = route("plan", run.mode);
  decide("plan", planR);
  await talk(
    "plan",
    planR,
    `Turn this goal into a product requirements document with numbered acceptance criteria, a data schema, and a dependency graph of subtasks.\n\nGoal: ${goal}\nStack preferences: ${stack}`,
    "PRD drafted.\n\n• 6 user stories, 14 acceptance criteria (AC-1 … AC-14)\n• Schema: users, projects, subscriptions, events\n• Task graph: UI spec → scaffold → custom API & integrations → QA → ship",
    3400,
  );
  const tasks: [string, string, string[]][] = [
    ["design", "UI spec and design tokens", ["plan"]],
    ["scaffold", "Scaffold the full-stack app", ["design"]],
    ["backend", "Custom API and integrations", ["scaffold"]],
    ["qa", "Build, lint, typecheck, browser tests", ["backend"]],
    ["ship", "Push, package and deploy", ["qa"]],
  ];
  for (const [taskId, title, dependsOn] of tasks) {
    emit(run, { type: "task.created", taskId, title, dependsOn });
    await sleep(120);
  }
  status("plan", "passed", "14 acceptance criteria");

  // 2. Design
  status("design", "running");
  const designR = route("design", run.mode);
  decide("design", designR);
  await talk(
    "design",
    designR,
    "From the PRD, produce a screen hierarchy, a component list per screen, and export design tokens (color, type scale, spacing, radius) as JSON.",
    "5 screens wireframed: Landing, Sign in, Dashboard, Billing, Settings.\n23 components specified.\ntokens.json exported (dark + light).",
    2100,
  );
  status("design", "passed", "5 screens · tokens.json");

  // 3. Scaffold, with a Talker follow-up on detected placeholder
  const term = (taskId: string, lines: string[]) => emit(run, { type: "terminal.output", taskId, lines });
  async function addFiles(taskId: string, tool: ToolId, paths: [string, number][]) {
    for (const [path, additions] of paths) {
      await checkpoint(run);
      emit(run, { type: "file.changed", taskId, tool, path, change: "added", additions, deletions: 0 });
      await sleep(jitter(140));
    }
  }

  status("scaffold", "running");
  const scaffoldR = route("scaffold", run.mode);
  decide("scaffold", scaffoldR);
  await talk(
    "scaffold",
    scaffoldR,
    "Build this app. Screens, in order:\n1. Landing (hero, waitlist form)\n2. Sign in\n3. Dashboard (stats row, table)\n4. Billing\n5. Settings\nApply tokens.json. Use Supabase for auth and data. Sync the project to GitHub when done.",
    "Done! The app is scaffolded with all five screens and Supabase auth. Settings shows a \"Coming soon\" card for now.",
    5200,
    2600,
  );
  await addFiles("scaffold", scaffoldR.tool, [
    ["package.json", 42],
    ["src/app/page.tsx", 118],
    ["src/app/sign-in/page.tsx", 74],
    ["src/app/dashboard/page.tsx", 156],
    ["src/app/billing/page.tsx", 88],
    ["src/app/settings/page.tsx", 12],
    ["src/lib/supabase.ts", 31],
    ["src/styles/tokens.css", 64],
  ]);
  emit(run, { type: "preview.updated", screens: ["Landing", "Sign in", "Dashboard", "Billing", "Settings"], note: "First scaffold" });

  // The Talker reads the reply, spots the placeholder, and fires a correction without waiting for anyone.
  const correction =
    "The Settings screen is a placeholder. Implement it fully per AC-9 and AC-10: profile name, email (read-only), theme switch, and a delete-account flow with confirmation. Then re-sync to GitHub.";
  emit(run, {
    type: "talker.critique",
    taskId: "scaffold",
    tool: scaffoldR.tool,
    issue: "Placeholder detected: Settings is a \"Coming soon\" card, which fails AC-9 and AC-10.",
    correction,
  });
  emit(run, { type: "task.status", taskId: "scaffold", status: "running", note: "Quality gate: placeholder caught, correcting" });
  await talk(
    "scaffold",
    scaffoldR,
    correction,
    "Settings implemented: profile form, theme switch, delete-account with a confirm dialog. Synced to GitHub (42 files).",
    3100,
  );
  emit(run, {
    type: "file.changed",
    taskId: "scaffold",
    tool: scaffoldR.tool,
    path: "src/app/settings/page.tsx",
    change: "modified",
    additions: 96,
    deletions: 9,
    hunk: [
      { kind: "ctx", text: "export default function Settings() {" },
      { kind: "del", text: "  return <Card title=\"Coming soon\" />;" },
      { kind: "add", text: "  const { user } = useSession();" },
      { kind: "add", text: "  return (" },
      { kind: "add", text: "    <SettingsForm>" },
      { kind: "add", text: "      <ProfileName defaultValue={user.name} />" },
      { kind: "add", text: "      <Email value={user.email} readOnly />" },
      { kind: "add", text: "      <ThemeSwitch />" },
      { kind: "add", text: "      <DeleteAccount confirm />" },
      { kind: "add", text: "    </SettingsForm>" },
      { kind: "add", text: "  );" },
      { kind: "ctx", text: "}" },
    ],
  });
  emit(run, { type: "preview.updated", screens: ["Landing", "Sign in", "Dashboard", "Billing", "Settings"], note: "Settings implemented" });
  status("scaffold", "passed", "42 files synced to repo");

  // 4. Backend
  status("backend", "running");
  const backendR = route("backend", run.mode);
  decide("backend", backendR);
  await talk(
    "backend",
    backendR,
    "Repo is synced from the scaffold. Implement the custom API and integrations as file-level changes: waitlist signup endpoint with rate limiting, Stripe checkout (test mode only) and webhook handler, and the dashboard stats query. Add unit tests for each. Do not hard-code any keys; read them from env.",
    "Applied 9 diffs across 7 files:\n• api/waitlist.ts (+ rate limit)\n• lib/billing.ts, api/checkout.ts, api/stripe-webhook.ts\n• lib/stats.ts\n18 unit tests added.",
    6800,
    2600,
  );
  await addFiles("backend", backendR.tool, [
    ["src/app/api/waitlist/route.ts", 58],
    ["src/app/api/checkout/route.ts", 41],
    ["src/app/api/stripe-webhook/route.ts", 77],
    ["src/lib/stats.ts", 49],
    ["src/lib/billing.test.ts", 112],
  ]);
  emit(run, {
    type: "file.changed",
    taskId: "backend",
    tool: backendR.tool,
    path: "src/lib/billing.ts",
    change: "modified",
    additions: 23,
    deletions: 2,
    hunk: [
      { kind: "ctx", text: "export async function createCheckoutSession(plan: string) {" },
      { kind: "del", text: "  throw new Error(\"not implemented\");" },
      { kind: "add", text: "  const price = PLANS[plan].priceId;" },
      { kind: "add", text: "  return stripe.checkout.sessions.create({" },
      { kind: "add", text: "    mode: \"subscription\"," },
      { kind: "add", text: "    line_items: [{ price, quantity: 1 }]," },
      { kind: "add", text: "  });" },
      { kind: "ctx", text: "}" },
    ],
  });
  status("backend", "passed", "9 diffs · 18 tests");

  // 5. QA with the self-healing loop and semantic loop detection
  status("qa", "running");
  const qaR = route("qa", run.mode);
  const fixR = route("fix", run.mode);
  const planFixR = route("plan", run.mode);
  decide("qa", qaR);
  const failure =
    "✗ 1 failing: e2e/checkout.spec.ts\nTypeError: Cannot read properties of undefined (reading 'priceId')\n    at createCheckoutSession (src/lib/billing.ts:41:28)";
  term("qa", ["$ npm ci", "added 412 packages in 9s", "$ npm run build", "✓ Compiled successfully", "$ npm run lint && npm run typecheck", "✓ No issues"]);
  await talk("qa", qaR, "Run: install, build, lint, typecheck, unit tests, Playwright smoke suite.", `✓ build ✓ lint ✓ typecheck ✓ 18/18 unit\n${failure}`, 0, 2400);
  term("qa", ["$ npx vitest run", "✓ 18 passed", "$ npx playwright test", ...failure.split("\n"), "1 failed, 3 passed"]);
  status("qa", "failed", "checkout.spec.ts failing");

  const fixReplies = [
    "Root cause: plan lookup can return undefined. Added a null check in createCheckoutSession.",
    "The plan map was keyed by display name. Switched to a lowercase key lookup and added a fallback plan.",
    "Wrapped the price lookup in a guard and return 400 when no plan matches.",
  ];
  const fixHunks: [string, string][] = [
    ["  const price = PLANS[plan].priceId;", "  const price = PLANS[plan]?.priceId;"],
    ["  const price = PLANS[plan]?.priceId;", "  const price = PLANS[plan.toLowerCase()]?.priceId ?? PLANS.pro.priceId;"],
    ["  const price = PLANS[plan.toLowerCase()]?.priceId ?? PLANS.pro.priceId;", "  if (!PLANS[plan]) return Response.json({ error: \"bad plan\" }, { status: 400 });"],
  ];
  decide("qa", fixR);
  for (let attempt = 1; attempt <= 3; attempt++) {
    status("qa", "verifying", `Fix attempt ${attempt}`);
    await talk(
      "qa",
      fixR,
      `Fix attempt ${attempt}. The browser test fails with:\n\n${failure}\n\nFind the root cause, change only what is needed, and explain the cause.`,
      fixReplies[attempt - 1],
      2200,
    );
    const [oldLine, newLine] = fixHunks[attempt - 1];
    emit(run, {
      type: "file.changed",
      taskId: "qa",
      tool: fixR.tool,
      path: "src/lib/billing.ts",
      change: "modified",
      additions: 1,
      deletions: 1,
      hunk: [
        { kind: "ctx", text: "export async function createCheckoutSession(plan: string) {" },
        { kind: "del", text: oldLine },
        { kind: "add", text: newLine },
      ],
    });
    term("qa", ["$ npx playwright test e2e/checkout.spec.ts", ...failure.split("\n")]);
    await talk("qa", qaR, "Re-run the failing suite.", failure, 0, 1400);
    emit(run, { type: "fix.attempt", taskId: "qa", attempt, max: 3, passed: false, summary: fixReplies[attempt - 1] });
    if (attempt < 3) status("qa", "verifying", `Strike ${attempt} of 3`);
  }

  // Three strikes: the circuit breaker trips. Stop spending, explain in plain English, ask.
  emit(run, {
    type: "loop.detected",
    taskId: "qa",
    attempts: 3,
    diagnosis:
      "Checkout crashes because it can't find a Stripe price. All three fixes added safety checks around the crash instead of supplying the missing price, so the same test kept failing.",
    nextStrategy: "Have the planner find the root cause, then give the coding AI one new, specific instruction.",
  });
  status("qa", "paused", "Circuit breaker: paused after 3 failed fixes");
  const breaker = await requestApproval(run, {
    kind: "loop_escalation",
    title: "Paused after 3 failed fixes",
    detail:
      "Checkout crashes because it can't find a Stripe price. All three fixes added safety checks around the crash instead of supplying the missing price. Next: the planner finds the root cause and the coding AI gets one new instruction.",
    estimatedCostUsd: Math.round((planFixR.costPerTurn + fixR.costPerTurn) * 100) / 100,
  });
  await checkpoint(run);
  if (!breaker.approved) {
    throw new StopRun("failed", "Stopped by the circuit breaker after 3 failed fixes. Everything up to the failing checkout test is in the repo.");
  }
  status("qa", "verifying", "Trying the new approach");
  decide("qa", { ...planFixR, rationale: "Loop detected: the planner diagnoses root cause before another fix attempt." });
  await talk(
    "qa",
    planFixR,
    `Three fix attempts produced the same failure:\n\n${failure}\n\nAttempted fixes:\n${fixReplies.map((f, i) => `${i + 1}. ${f}`).join("\n")}\n\nDiagnose the root cause and write a new instruction for the coding tool.`,
    "Root cause: checkout reads a Stripe price ID from an env var the sandbox never set, so every lookup is undefined. New instruction: add STRIPE_TEST_PRICE_ID to the sandbox env (test mode), read it in createCheckoutSession, and revert the three guard patches.",
    2900,
  );
  decide("qa", { ...fixR, rationale: "Hand the coding tool the planner's new approach." });
  await talk(
    "qa",
    fixR,
    "New approach: add STRIPE_TEST_PRICE_ID to the sandbox env (test mode), read it in createCheckoutSession instead of the plan map, and revert the three earlier guard patches.",
    "Reverted earlier guards. createCheckoutSession now reads STRIPE_TEST_PRICE_ID. Added it to .env.example and the sandbox env.",
    2600,
  );
  emit(run, {
    type: "file.changed",
    taskId: "qa",
    tool: fixR.tool,
    path: "src/lib/billing.ts",
    change: "modified",
    additions: 1,
    deletions: 1,
    hunk: [
      { kind: "ctx", text: "export async function createCheckoutSession(plan: string) {" },
      { kind: "del", text: "  if (!PLANS[plan]) return Response.json({ error: \"bad plan\" }, { status: 400 });" },
      { kind: "add", text: "  const price = process.env.STRIPE_TEST_PRICE_ID!;" },
      { kind: "ctx", text: "  return stripe.checkout.sessions.create({" },
    ],
  });
  emit(run, { type: "file.changed", taskId: "qa", tool: fixR.tool, path: ".env.example", change: "added", additions: 3, deletions: 0 });
  term("qa", ["$ npx playwright test", "✓ 4 passed (12s)", "$ npx vitest run", "✓ 18 passed"]);
  await talk("qa", qaR, "Run the full suite.", "✓ build ✓ lint ✓ typecheck ✓ 18/18 unit ✓ 4/4 Playwright", 0, 2200);
  emit(run, { type: "fix.attempt", taskId: "qa", attempt: 4, max: 3, passed: true, summary: "Root-cause fix: read the Stripe price from the sandbox env." });
  emit(run, { type: "preview.updated", screens: ["Landing", "Sign in", "Dashboard", "Billing", "Settings"], note: "Checkout fixed, all tests green" });
  status("qa", "passed", "All checks green");

  // 6. Ship: push and package, then the slide-to-deploy gate, scan, deploy
  status("ship", "running");
  decide("ship", { ...qaR, rationale: "Package the verified build and push it; a public deploy waits for your slide." });
  await talk(
    "ship",
    qaR,
    "Push the repo to GitHub and build a ZIP of the final source.",
    "Pushed to GitHub (main, 58 files).\nZIP built (1.4 MB).",
    0,
    2000,
  );
  emit(run, { type: "artifact.ready", kind: "repo", label: "GitHub repository", url: `mock://${run.id}/repo` });
  emit(run, { type: "artifact.ready", kind: "zip", label: "Source ZIP", url: `mock://${run.id}/project.zip` });

  // Real money needs its own yes, separate from deploying.
  status("ship", "paused", "Waiting on you: live payments");
  const payments = await requestApproval(run, {
    kind: "live_payments",
    title: "Switch payments to live?",
    detail:
      "Checkout has only run in Stripe test mode. Going live swaps in your live Stripe keys, so real cards are charged. You can keep test mode and switch later.",
  });
  await checkpoint(run);
  term("ship", payments.approved ? ["$ stripe keys use --live", "✓ Live keys set for production"] : ["Payments stay in Stripe test mode"]);

  status("ship", "paused", "Ready to deploy: slide to publish");
  const deploy = await requestApproval(run, {
    kind: "deploy_public",
    title: "Deploy to a public URL",
    detail: "Every check passed. Sliding publishes a live preview anyone with the link can open. A secret scan runs first.",
  });
  await checkpoint(run);
  if (!deploy.approved) {
    status("ship", "passed", "Not deployed (you declined)");
    finishRun(run, "succeeded", "Built and tested. Repo and ZIP are ready; nothing was deployed.");
    return;
  }
  status("ship", "running", "Scanning for secrets");
  const total = 58;
  for (let scanned = 0; scanned < total; scanned += 8) {
    emit(run, { type: "secret.scan", status: "running", scanned, total, findings: 0 });
    await sleep(220);
  }
  emit(run, { type: "secret.scan", status: "clean", scanned: total, total, findings: 0 });
  term("ship", ["$ gitleaks detect --source .", "INF 58 files scanned", "INF no leaks found", "$ vercel deploy", "✓ Deployed"]);
  await sleep(jitter(1400));
  emit(run, { type: "artifact.ready", kind: "preview", label: "Live preview", url: `mock://${run.id}/preview` });
  status("ship", "passed", "Live");

  finishRun(run, "succeeded", `Built, tested and deployed. Repo, ZIP and live preview are ready. Payments are in ${payments.approved ? "live" : "test"} mode.`);
}

function taskStatus(
  run: RunRecord,
  taskId: string,
  status: "pending" | "running" | "verifying" | "passed" | "failed" | "paused" | "skipped",
  note?: string,
) {
  emit(run, { type: "task.status", taskId, status, note });
}

/** Budget cap: when one is set, ask before spending past it (blueprint: approve credit spikes). */
async function ensureBudget(run: RunRecord, cost: number) {
  if (run.budgetUsd === null || cost <= 0 || run.spentUsd + cost <= run.budgetUsd) return;
  const proposed = Math.max(Math.ceil((run.spentUsd + cost) * 1.5), run.budgetUsd + 5);
  const answer = await requestApproval(run, {
    kind: "budget_extension",
    title: `Raise the cap to $${proposed}?`,
    detail: `You've spent $${run.spentUsd.toFixed(2)} of your $${run.budgetUsd} cap. The next step costs about $${cost.toFixed(2)}. Approving raises the cap to $${proposed}; declining stops the run here.`,
    estimatedCostUsd: cost,
  });
  await checkpoint(run);
  if (!answer.approved) throw new StopRun("cancelled", `Stopped at your $${run.budgetUsd} budget cap.`);
  run.budgetUsd = proposed;
  emit(run, { type: "cost.tick", spentUsd: run.spentUsd, budgetUsd: run.budgetUsd, tokens: run.tokens, tool: "planner" });
}
