import { GitBranch, MessagesSquare, MonitorPlay, Plug } from "lucide-react";
import { MODES } from "@/lib/run-request";
import type { RunState } from "@/lib/run-state";
import { formatUsd } from "@/lib/utils";

const SLOTS = [
  { icon: GitBranch, title: "Task graph", text: "The plan, broken into subtasks, each tagged with the AI doing it." },
  { icon: MessagesSquare, title: "AI-to-AI conversation", text: "Every prompt and reply, side by side, with critiques and fixes." },
  { icon: MonitorPlay, title: "Preview & code", text: "Live preview, file changes, terminal output and the timeline." },
];

/** Shown while no agent is connected: what was saved, and what will stream into each pane. Nothing is simulated. */
export function AgentPlaceholder({ state }: { state: RunState }) {
  const mode = MODES.find((m) => m.id === state.mode)?.label;
  return (
    <section className="glass rounded-2xl p-6 md:p-8" aria-labelledby="agent-placeholder">
      <div className="flex items-start gap-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/[0.06] text-muted-foreground">
          <Plug className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="eyebrow">No agent connected</p>
          <h2 id="agent-placeholder" className="mt-1.5 text-2xl font-medium tracking-[-0.03em]">
            This build is ready and waiting for an agent.
          </h2>
          <p className="mt-2 max-w-xl leading-relaxed text-muted-foreground">
            Your goal and settings are saved. Once an agent is connected, its work streams into this workspace as it
            happens.
          </p>
        </div>
      </div>

      <dl className="mt-6 grid gap-3 rounded-xl bg-black/25 p-4 text-sm sm:grid-cols-[1fr_auto_auto]">
        <div className="min-w-0">
          <dt className="text-xs text-muted-foreground">Goal</dt>
          <dd className="mt-0.5 line-clamp-2">{state.goal}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Mode</dt>
          <dd className="mt-0.5">{mode}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Budget cap</dt>
          <dd className="mt-0.5 font-mono tabular-nums">{state.budgetUsd ? formatUsd(state.budgetUsd) : "None"}</dd>
        </div>
      </dl>

      <ul className="mt-6 grid gap-3 md:grid-cols-3">
        {SLOTS.map((s) => (
          <li key={s.title} className="rounded-xl border border-dashed border-white/[0.12] p-4">
            <s.icon className="size-4 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">{s.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.text}</p>
          </li>
        ))}
      </ul>

      <p className="mt-6 font-mono text-[11px] text-muted-foreground/70">For developers: connect an engine in src/data/runs.ts (see docs/INTEGRATION.md).</p>
    </section>
  );
}
