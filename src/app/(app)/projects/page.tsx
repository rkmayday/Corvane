"use client";

import Link from "next/link";
import { AppBanner } from "@/components/app-banner";
import { motion } from "motion/react";
import { ArrowUpRight, History, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusPill } from "@/components/theater/run-header";
import { ToolAvatar } from "@/components/theater/tool-badge";
import { MODES } from "@/lib/run-request";
import type { RunSummary } from "@/lib/run-summary";
import { useRuns } from "@/data/runs";
import { formatUsd } from "@/lib/utils";
import { workspaceHref } from "@/lib/paths";

const ENDED = ["succeeded", "failed", "cancelled"];

/** Projects as an editorial index: one large row per build, with its numbers set in a hairline grid. */
export default function ProjectsPage() {
  const data: RunSummary[] | null = useRuns();
  const runs = data ?? [];
  const live = runs.filter((r) => !ENDED.includes(r.status)).length;
  const waiting = runs.reduce((n, r) => n + r.pendingApprovals, 0);
  const spent = runs.reduce((n, r) => n + r.spentUsd, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6">
      <AppBanner
        src="/arctic/camp.jpg"
        kicker="Projects"
        title="Projects"
        line="Every build, *in one place*"
        position="50% 70%"
        actions={
          <Button asChild size="sm">
            <Link href="/new">
              <Plus /> New build
            </Link>
          </Button>
        }
        stats={
          data
            ? [
                { label: "Builds", value: String(runs.length).padStart(2, "0") },
                { label: "Running now", value: String(live).padStart(2, "0"), tone: live ? "accent" : undefined },
                { label: "Waiting on you", value: String(waiting).padStart(2, "0"), tone: waiting ? "warning" : undefined },
                { label: "Spent in all", value: formatUsd(spent) },
              ]
            : undefined
        }
      >
        Every build, with its turns, spend, and a replay of how the AIs worked together.
      </AppBanner>

      {data === null ? (
        <div className="space-y-px">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-28 animate-pulse border-b border-white/[0.06] bg-muted/30" />
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-start border-y border-white/[0.08] py-16">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#f3efe6]/45">00 · No projects yet</p>
          <p className="mt-4 max-w-xl font-[family-name:var(--font-display)] text-[clamp(1.8rem,3.4vw,3rem)] leading-tight text-[#f3efe6]">
            Describe what you want built, and the <em>first project</em> starts here.
          </p>
          <Button asChild className="mt-8">
            <Link href="/new">Start a build</Link>
          </Button>
        </div>
      ) : (
        <ol className="border-t border-white/[0.08]">
          {data.map((r, i) => {
            const pct = r.tasksTotal ? r.tasksDone / r.tasksTotal : 0;
            return (
              <motion.li key={r.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04, duration: 0.4 }}>
                <Link
                  href={workspaceHref(r.id)}
                  className="group relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-4 border-b border-white/[0.08] py-7 md:grid-cols-[3rem_minmax(0,1.4fr)_minmax(0,1fr)_2rem] md:gap-x-8"
                >
                  <span className="pt-1 font-mono text-[11px] text-[#f3efe6]/40">{String(i + 1).padStart(2, "0")}</span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                      <StatusPill status={r.status} />
                      <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#f3efe6]/45">
                        {new Date(r.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <p className="mt-3 line-clamp-2 text-[clamp(1.3rem,2.2vw,1.9rem)] font-medium leading-[1.1] tracking-[-0.03em] text-[#f3efe6] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-2">
                      {r.goal}
                    </p>
                    <div className="mt-4 flex items-center gap-1">
                      {r.tools.map((t) => (
                        <ToolAvatar key={t} tool={t} size="sm" />
                      ))}
                      {r.pendingApprovals > 0 ? (
                        <span className="ml-3 font-mono text-[10px] uppercase tracking-[0.14em] text-warning">{r.pendingApprovals} waiting on you</span>
                      ) : ENDED.includes(r.status) ? (
                        <span className="ml-3 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                          <History className="size-3" /> Replay
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <div className="col-start-2 md:col-start-auto">
                    <dl className="grid grid-cols-3 gap-4">
                      <Num label="Turns" value={String(r.turns)} />
                      <Num label="Spend" value={formatUsd(r.spentUsd)} />
                      <Num label="Mode" value={MODES.find((m) => m.id === r.mode)?.label ?? r.mode} small />
                    </dl>
                    <div className="mt-5">
                      <div className="flex justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-[#f3efe6]/45">
                        <span>Tasks</span>
                        <span className="tabular-nums">
                          {r.tasksDone}/{r.tasksTotal}
                        </span>
                      </div>
                      <span className="relative mt-2 block h-px overflow-hidden bg-white/[0.12]">
                        <span
                          className="absolute inset-0 origin-left bg-accent transition-transform duration-700"
                          style={{ transform: `scaleX(${pct.toFixed(4)})` }}
                        />
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="hidden size-5 text-[#f3efe6]/30 transition-[transform,color] duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#f3efe6] md:block" />
                </Link>
              </motion.li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function Num({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div>
      <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#f3efe6]/45">{label}</dt>
      <dd className={small ? "mt-1.5 text-sm text-[#f3efe6]/85" : "mt-1 text-2xl font-semibold tabular-nums tracking-[-0.04em] text-[#f3efe6]"}>{value}</dd>
    </div>
  );
}
