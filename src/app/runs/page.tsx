"use client";

import Link from "next/link";
import { Activity, ArrowRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/theater/run-header";
import { MODES } from "@/lib/run-request";
import type { RunStatus } from "@/lib/run-state";
import { usePoll } from "@/lib/use-poll";
import { formatUsd } from "@/lib/utils";

type RunSummary = {
  id: string;
  goal: string;
  mode: string;
  createdAt: string;
  status: RunStatus;
  spentUsd: number;
  budgetUsd: number | null;
  tasksDone: number;
  tasksTotal: number;
  pendingApprovals: number;
};

export default function RunsPage() {
  const { data } = usePoll<RunSummary[]>("/api/runs");

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Runs</h1>
          <p className="mt-1 text-sm text-muted-foreground">Everything Corvane is building or has built.</p>
        </div>
        <Button asChild size="sm">
          <Link href="/">
            <Plus /> New run
          </Link>
        </Button>
      </div>

      {data === null ? (
        <div className="mt-8 space-y-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-muted/60" />
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed border-border px-6 py-16 text-center">
          <Activity className="size-5 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium">No runs yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Start one from the Command Center.</p>
        </div>
      ) : (
        <ul className="mt-8 space-y-2">
          {data.map((r) => (
            <li key={r.id}>
              <Link
                href={`/runs/${r.id}`}
                className="group flex items-center gap-4 rounded-xl border border-border bg-card/60 px-4 py-3.5 transition-colors hover:border-accent/50"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusPill status={r.status} />
                    {r.pendingApprovals > 0 && (
                      <span className="text-xs text-warning">{r.pendingApprovals} waiting on you</span>
                    )}
                  </div>
                  <p className="mt-1.5 truncate text-sm font-medium">{r.goal}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {MODES.find((m) => m.id === r.mode)?.label} · {r.tasksDone}/{r.tasksTotal} tasks ·{" "}
                    {formatUsd(r.spentUsd)}
                    {r.budgetUsd ? ` of ${formatUsd(r.budgetUsd)}` : ""} ·{" "}
                    {new Date(r.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
