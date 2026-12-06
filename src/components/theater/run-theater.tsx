"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, CheckCircle2, FileArchive, GitBranch, Globe, History, Pause, Play, Send, WifiOff, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ArtifactKind } from "@/lib/events";
import { reduceRun, type RunState } from "@/lib/run-state";
import { answerApproval, controlRun, isFinished, useRunStream } from "@/lib/use-run-stream";
import { ENGINE, downloadRunLog } from "@/data/runs";
import { AgentPlaceholder } from "./agent-placeholder";
import { cn } from "@/lib/utils";
import { ApprovalCard } from "./approval-card";
import { CodeExplorer } from "./code-explorer";
import { ConversationStream } from "./conversation";
import { RunHeader } from "./run-header";
import { SlideToDeploy } from "./slide-to-deploy";
import { BirdStatus } from "./bird-status";
import { MessengerLayer } from "./messenger-layer";
import { CircuitBreakerCard, PaymentGateCard } from "./gates";
import { TaskTree } from "./task-tree";

const ARTIFACT_ICON: Record<ArtifactKind, React.ReactNode> = {
  repo: <GitBranch />,
  zip: <FileArchive />,
  preview: <Globe />,
};

export function RunTheater({ runId }: { runId: string }) {
  const { state: live, error, events } = useRunStream(runId);
  const [busy, setBusy] = React.useState(false);
  const [replayAt, setReplayAt] = React.useState<number | null>(null);

  // No agent connected yet: the run exists but nothing will stream until one is.
  const awaiting = ENGINE === "none" && live.lastSeq === 1 && !isFinished(live.status);
  const done = isFinished(live.status);
  // Time-travel: rebuild the view from the first N events.
  const state: RunState = React.useMemo(() => {
    const base = replayAt === null ? live : reduceRun(events.slice(0, replayAt));
    return awaiting ? { ...base, status: "awaiting" } : base;
  }, [replayAt, live, events, awaiting]);
  const replaying = replayAt !== null;
  const pending = replaying ? [] : live.approvals.filter((a) => !a.resolved);
  const titles = React.useMemo(() => Object.fromEntries(state.tasks.map((t) => [t.id, t.title])), [state.tasks]);

  async function control(action: "pause" | "resume" | "cancel") {
    if (action === "cancel" && !window.confirm("Cancel this run? The agent stops after its current step.")) return;
    setBusy(true);
    await controlRun(runId, { action });
    setBusy(false);
  }

  if (error && live.lastSeq === 0) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col items-start px-6 py-28">
        <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#f3efe6]/45">
          <WifiOff className="size-3.5" /> 404 · Project not available
        </p>
        <h1 className="mt-6 text-[clamp(2.8rem,7vw,6rem)] font-semibold uppercase leading-[0.9] tracking-[-0.05em] text-[#f3efe6]">
          Lost in
          <span className="block font-[family-name:var(--font-display)] font-normal normal-case italic tracking-[-0.02em] text-[#f3efe6]/85">the snow.</span>
        </h1>
        <p className="mt-8 max-w-md text-[15px] leading-relaxed text-[#f3efe6]/65 md:ml-[34%]">
          Demo projects live in this browser tab&apos;s memory and disappear on refresh. Start a new build to see one.
        </p>
        <Button asChild variant="secondary" className="mt-6 md:ml-[34%]">
          <Link href="/new">
            <ArrowLeft /> New build
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col pb-24">
      <RunHeader
        state={state}
        busy={busy || replaying}
        onPause={() => control("pause")}
        onResume={() => control("resume")}
        onCancel={() => control("cancel")}
      />
      {error && <p className="border-b border-border bg-warning/10 px-6 py-1.5 text-xs text-warning">{error}</p>}

      {done && events.length > 0 && (
        <ReplayBar total={events.length} at={replayAt} onChange={setReplayAt} startedAt={events[0]?.at} events={events} />
      )}

      <div className="grid flex-1 gap-5 p-4 md:p-6 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_minmax(340px,400px)]">
        <aside className="order-2 lg:order-1">
          <div className="mb-5 hidden lg:block">
            <BirdStatus state={state} />
          </div>
          <h2 className="eyebrow mb-3">Task graph</h2>
          <TaskTree tasks={state.tasks} />
        </aside>

        <section className="order-1 flex min-w-0 flex-col gap-4 lg:order-2">
          <AnimatePresence>
            {pending.map((a) => {
              const onAnswer = async (ok: boolean, note?: string) => void (await answerApproval(runId, a.id, ok, note));
              if (a.kind === "deploy_public") return <SlideToDeploy key={a.id} approval={a} onAnswer={onAnswer} />;
              if (a.kind === "loop_escalation") return <CircuitBreakerCard key={a.id} approval={a} breaker={state.breaker} onAnswer={onAnswer} />;
              if (a.kind === "live_payments") return <PaymentGateCard key={a.id} approval={a} onAnswer={onAnswer} />;
              return <ApprovalCard key={a.id} approval={a} onAnswer={onAnswer} />;
            })}
          </AnimatePresence>

          {awaiting && <AgentPlaceholder state={state} />}
          {done && state.summary && !replaying && <Summary state={state} runId={runId} />}

          <div className="h-[min(72vh,820px)] min-h-[28rem]">
            <ConversationStream
              turns={state.turns}
              critiques={state.critiques}
              tools={state.tools}
              activeTool={state.activeTool}
              live={!done && !replaying}
            />
          </div>

          <div className="xl:hidden">
            <CodeExplorer state={state} titles={titles} />
          </div>
        </section>

        <aside className="order-3 hidden xl:block">
          <div className="sticky top-20 h-[calc(100dvh-7rem)]">
            <CodeExplorer state={state} titles={titles} />
          </div>
        </aside>
      </div>

      <MessengerLayer turns={state.turns} enabled={!done && !replaying} />

      {!done && !awaiting && <SteerBar runId={runId} disabled={live.status === "connecting"} paused={live.status === "paused"} onToggle={() => control(live.status === "paused" ? "resume" : "pause")} />}
    </div>
  );
}

function Summary({ state, runId }: { state: RunState; runId: string }) {
  const ok = state.status === "succeeded";
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-5"
      style={{ boxShadow: ok ? "0 0 0 1px rgb(95 212 154 / 0.3)" : "0 0 0 1px rgb(240 122 108 / 0.3)" }}
    >
      <div className="flex items-start gap-3">
        {ok ? <CheckCircle2 className="mt-0.5 size-5 text-success" /> : <XCircle className="mt-0.5 size-5 text-danger" />}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">{state.summary}</p>
          {state.artifacts.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {state.artifacts.map((a) => (
                <span
                  key={a.kind}
                  title={a.url}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs [&_svg]:size-3.5"
                >
                  {ARTIFACT_ICON[a.kind]}
                  {a.label}
                  {a.url.startsWith("mock://") && (
                    <span className="rounded bg-muted px-1 font-mono text-[10px] text-muted-foreground">mock</span>
                  )}
                </span>
              ))}
            </div>
          )}
          <div className="mt-3 flex gap-3 text-xs">
            <Link href="/logs" className="text-accent underline-offset-4 hover:underline">
              Open execution log
            </Link>
            <button type="button" onClick={() => downloadRunLog(runId)} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              Download as Markdown
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/** Time-travel replay: scrub through every event to watch how the agents collaborated. */
function ReplayBar({
  total,
  at,
  onChange,
  startedAt,
  events,
}: {
  total: number;
  at: number | null;
  onChange: (n: number | null) => void;
  startedAt?: string;
  events: { at: string }[];
}) {
  const [playing, setPlaying] = React.useState(false);
  const value = at ?? total;

  React.useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      onChange(Math.min(total, (at ?? 0) + 1));
      if ((at ?? 0) + 1 >= total) {
        setPlaying(false);
        onChange(null);
      }
    }, 120);
    return () => clearInterval(t);
  }, [playing, at, total, onChange]);

  const current = events[Math.max(0, value - 1)];
  const elapsed = startedAt && current ? Math.round((Date.parse(current.at) - Date.parse(startedAt)) / 1000) : 0;

  return (
    <div className="flex items-center gap-3 border-b border-border bg-card/50 px-4 py-2.5 md:px-6">
      <History className="size-4 shrink-0 text-accent" />
      <span className="hidden text-xs font-medium sm:block">Time-travel replay</span>
      <button
        type="button"
        onClick={() => {
          if (!playing && (at === null || at >= total)) onChange(1);
          setPlaying((p) => !p);
        }}
        aria-label={playing ? "Pause replay" : "Play replay"}
        className="grid size-7 place-items-center rounded-md bg-muted text-foreground hover:bg-muted/70"
      >
        {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
      </button>
      <input
        type="range"
        min={1}
        max={total}
        value={value}
        aria-label="Replay position"
        onChange={(e) => {
          setPlaying(false);
          const n = Number(e.target.value);
          onChange(n >= total ? null : n);
        }}
        className="h-1.5 flex-1 cursor-pointer accent-[var(--accent)]"
      />
      <span className="w-24 text-right font-mono text-[11px] tabular-nums text-muted-foreground">
        {at === null ? "live end" : `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")} · ${value}/${total}`}
      </span>
    </div>
  );
}

/** Floating, non-destructive steering bar: notes join the next prompt without stopping the loop. */
function SteerBar({
  runId,
  disabled,
  paused,
  onToggle,
}: {
  runId: string;
  disabled: boolean;
  paused: boolean;
  onToggle: () => void;
}) {
  const [note, setNote] = React.useState("");
  const [sent, setSent] = React.useState(false);

  async function send() {
    const text = note.trim();
    if (!text) return;
    if (await controlRun(runId, { action: "steer", note: text })) {
      setNote("");
      setSent(true);
      setTimeout(() => setSent(false), 2500);
    }
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-4 md:left-60">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
        className="pointer-events-auto flex w-full max-w-2xl items-center gap-2 rounded-2xl border border-border bg-card/90 p-1.5 pl-4 shadow-2xl shadow-black/60 backdrop-blur-xl focus-within:border-accent/60"
      >
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          disabled={disabled}
          aria-label="Steering note"
          placeholder={sent ? "Sent. It joins the agent's next prompt." : "Steer mid-build: added to the next prompt, nothing stops…"}
          className="h-10 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        <Button type="button" size="icon" variant="ghost" onClick={onToggle} aria-label={paused ? "Resume" : "Pause"} disabled={disabled}>
          {paused ? <Play /> : <Pause />}
        </Button>
        <Button type="submit" size="icon" disabled={disabled || !note.trim()} aria-label="Send steering note">
          <Send />
        </Button>
      </form>
    </div>
  );
}
