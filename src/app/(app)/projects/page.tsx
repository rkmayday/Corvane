"use client";

import Link from "next/link";
import { AppBanner } from "@/components/app-banner";
import { motion } from "motion/react";
import { Activity, History, MessagesSquare, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/theater/run-header";
import { ToolAvatar } from "@/components/theater/tool-badge";
import { MODES } from "@/lib/run-request";
import type { RunSummary } from "@/lib/run-summary";
import { useRuns } from "@/data/runs";
import { formatUsd } from "@/lib/utils";

export default function ProjectsPage() {
  const data: RunSummary[] | null = useRuns();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <AppBanner src="/arctic/camp.jpg" kicker="Projects" line="Every build, *in one place*" position="50% 70%" />
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="app-title">Projects</h1>
          <p className="mt-1 text-sm text-muted-foreground">Every build, with its turns, spend, and a replay of how the AIs worked together.</p>
        </div>
        <Button asChild size="sm">
          <Link href="/">
            <Plus /> New build
          </Link>
        </Button>
      </div>

      {data === null ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-48 animate-pulse rounded-xl bg-muted/60" />
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed border-border px-6 py-20 text-center">
          <Activity className="size-5 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium">No projects yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Describe what you want built and Corvane starts its first project.</p>
          <Button asChild className="mt-5">
            <Link href="/">Start a build</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((r, i) => {
            const pct = r.tasksTotal ? (r.tasksDone / r.tasksTotal) * 100 : 0;
            return (
              <motion.li key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Link
                  href={`/workspace/${r.id}`}
                  className="group flex h-full flex-col glass rounded-2xl p-5 transition-colors hover:border-accent/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusPill status={r.status} />
                    <span className="text-xs text-muted-foreground">
                      {new Date(r.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <p className="mt-3 line-clamp-2 flex-1 text-sm font-medium leading-snug">{r.goal}</p>
                  <div className="mt-4 h-1 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${pct}%` }} />
                  </div>
                  <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <dt className="text-muted-foreground">Turns</dt>
                      <dd className="mt-0.5 flex items-center gap-1 font-mono tabular-nums">
                        <MessagesSquare className="size-3 text-muted-foreground" />
                        {r.turns}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Spend</dt>
                      <dd className="mt-0.5 font-mono tabular-nums">{formatUsd(r.spentUsd)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Mode</dt>
                      <dd className="mt-0.5">{MODES.find((m) => m.id === r.mode)?.label}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex items-center gap-1">
                    {r.tools.map((t) => (
                      <ToolAvatar key={t} tool={t} size="sm" />
                    ))}
                    {r.pendingApprovals > 0 ? (
                      <span className="ml-auto text-xs text-warning">{r.pendingApprovals} waiting on you</span>
                    ) : ["succeeded", "failed", "cancelled"].includes(r.status) ? (
                      <span className="ml-auto inline-flex items-center gap-1 text-xs text-accent">
                        <History className="size-3.5" /> Replay
                      </span>
                    ) : null}
                  </div>
                </Link>
              </motion.li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
