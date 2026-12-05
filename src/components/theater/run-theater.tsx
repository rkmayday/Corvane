"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, CheckCircle2, FileArchive, GitBranch, Globe, Send, WifiOff, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ArtifactKind } from "@/lib/events";
import { answerApproval, controlRun, isFinished, useRunStream } from "@/lib/use-run-stream";
import { cn } from "@/lib/utils";
import { ApprovalCard } from "./approval-card";
import { ConversationStage } from "./conversation";
import { RunHeader } from "./run-header";
import { TaskTree } from "./task-tree";
import { Timeline } from "./timeline";

const ARTIFACT_ICON: Record<ArtifactKind, React.ReactNode> = {
  repo: <GitBranch />,
  zip: <FileArchive />,
  preview: <Globe />,
};

export function RunTheater({ runId }: { runId: string }) {
  const { state, error } = useRunStream(runId);
  const [busy, setBusy] = React.useState(false);
  const done = isFinished(state.status);
  const pending = state.approvals.filter((a) => !a.resolved);
  const titles = React.useMemo(() => Object.fromEntries(state.tasks.map((t) => [t.id, t.title])), [state.tasks]);

  async function control(action: "pause" | "resume" | "cancel") {
    if (action === "cancel" && !window.confirm("Cancel this run? The agent stops after its current step.")) return;
    setBusy(true);
    await controlRun(runId, { action });
    setBusy(false);
  }

  if (error && state.lastSeq === 0) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-6 py-28 text-center">
        <WifiOff className="size-6 text-muted-foreground" />
        <h1 className="mt-4 text-lg font-semibold">Run not available</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This run isn&apos;t on the server anymore. Mock runs live in memory and reset when the dev server restarts.
        </p>
        <Button asChild variant="secondary" className="mt-6">
          <Link href="/">
            <ArrowLeft /> New run
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] flex-col">
      <RunHeader
        state={state}
        busy={busy}
        onPause={() => control("pause")}
        onResume={() => control("resume")}
        onCancel={() => control("cancel")}
      />
      {error && (
        <p className="border-b border-border bg-warning/10 px-6 py-1.5 text-xs text-warning">{error}</p>
      )}

      <div className="grid flex-1 gap-4 p-4 md:p-6 lg:grid-cols-[260px_minmax(0,1fr)] 2xl:grid-cols-[260px_minmax(0,1fr)_320px]">
        <aside className="order-2 lg:order-1">
          <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">Task graph</h2>
          <TaskTree tasks={state.tasks} />
        </aside>

        <section className="order-1 flex min-w-0 flex-col gap-4 lg:order-2">
          <AnimatePresence>
            {done && state.summary && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "rounded-xl border p-4",
                  state.status === "succeeded" ? "border-success/40 bg-success/8" : "border-danger/40 bg-danger/8",
                )}
              >
                <div className="flex items-start gap-3">
                  {state.status === "succeeded" ? (
                    <CheckCircle2 className="mt-0.5 size-5 text-success" />
                  ) : (
                    <XCircle className="mt-0.5 size-5 text-danger" />
                  )}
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
                      <a href={`/api/runs/${runId}/log?format=md`} download className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                        Download as Markdown
                      </a>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="min-h-0 flex-1">
            <ConversationStage turns={state.turns} tools={state.tools} activeTool={state.activeTool} live={!done} />
          </div>

          {!done && <SteerBox runId={runId} disabled={state.status === "connecting"} />}

          {/* Below 2xl the side column folds in under the stage. */}
          <div className="space-y-3 2xl:hidden">
            {pending.map((a) => (
              <ApprovalCard key={a.id} approval={a} onAnswer={async (ok, note) => void (await answerApproval(runId, a.id, ok, note))} />
            ))}
          </div>
        </section>

        <aside className="order-3 hidden 2xl:block">
          <div className="sticky top-20 space-y-4">
            {pending.map((a) => (
              <ApprovalCard key={a.id} approval={a} onAnswer={async (ok, note) => void (await answerApproval(runId, a.id, ok, note))} />
            ))}
            <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Timeline</h2>
            <div className="max-h-[calc(100dvh-12rem)] overflow-y-auto pr-1">
              <Timeline events={state.timeline} titles={titles} />
            </div>
          </div>
        </aside>

        <div className="order-4 lg:col-span-2 2xl:hidden">
          <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">Timeline</h2>
          <Timeline events={state.timeline} titles={titles} />
        </div>
      </div>
    </div>
  );
}

function SteerBox({ runId, disabled }: { runId: string; disabled: boolean }) {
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
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
      className="flex items-center gap-2 rounded-xl border border-border bg-card/80 p-1.5 pl-4 backdrop-blur focus-within:border-accent/60"
    >
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        disabled={disabled}
        placeholder={sent ? "Sent. The agent adds it to its next prompt." : "Steer the agent: added to its next prompt…"}
        className="h-9 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
      />
      <Button type="submit" size="sm" disabled={disabled || !note.trim()} aria-label="Send steering note">
        <Send />
      </Button>
    </form>
  );
}
