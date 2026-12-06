"use client";

import * as React from "react";
import { AppBanner } from "@/components/app-banner";
import Link from "next/link";
import { motion } from "motion/react";
import { Receipt } from "lucide-react";
import { ToolAvatar } from "@/components/theater/tool-badge";
import type { ToolId } from "@/lib/events";
import { loadPreferences } from "@/lib/preferences";
import type { RunSummary } from "@/lib/run-summary";
import { TOOLS } from "@/lib/tools";
import { useRuns } from "@/data/runs";
import { formatUsd } from "@/lib/utils";

export default function BillingPage() {
  const data: RunSummary[] = useRuns();
  const [limit, setLimit] = React.useState<number | null>(null);
  React.useEffect(() => {
    const v = Number(loadPreferences().monthlyLimit);
    setLimit(Number.isFinite(v) && v > 0 ? v : null);
  }, []);

  const month = new Date().toISOString().slice(0, 7);
  const thisMonth = (data ?? []).filter((r) => r.createdAt.startsWith(month));
  const total = thisMonth.reduce((n, r) => n + r.spentUsd, 0);
  const tokens = thisMonth.reduce((n, r) => n + r.tokens, 0);
  const byTool = new Map<ToolId, number>();
  for (const r of thisMonth) {
    for (const [tool, usd] of Object.entries(r.spendByTool) as [ToolId, number][]) byTool.set(tool, (byTool.get(tool) ?? 0) + usd);
  }
  const rows = [...byTool.entries()].sort((a, b) => b[1] - a[1]);
  const max = rows[0]?.[1] ?? 0;
  const pct = limit ? Math.min(1, total / limit) : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-6">
      <AppBanner src="/arctic/frost-a.jpg" kicker="Billing" line="Spend, in *plain sight*" position="50% 50%" />
      <h1 className="app-title">Billing</h1>
      <p className="mt-1 text-sm text-muted-foreground">Live token and credit burn for this month, by provider.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Spent this month" value={formatUsd(total)} />
        <Stat label="Tokens" value={tokens.toLocaleString()} />
        <Stat label="Builds" value={String(thisMonth.length)} />
      </div>

      <section className="mt-6 glass rounded-2xl p-5">
        <div className="flex items-center justify-between text-sm">
          <h2 className="font-medium">Global monthly limit</h2>
          <Link href="/settings" className="text-xs text-accent underline-offset-4 hover:underline">
            {limit ? "Change" : "Set a limit"}
          </Link>
        </div>
        {limit ? (
          <>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
              <motion.div
                className="h-full rounded-full"
                animate={{ width: `${pct * 100}%`, backgroundColor: pct >= 0.8 ? "#f5a524" : "#34d399" }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
              />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {formatUsd(total)} of {formatUsd(limit)} · new builds stop at the limit
            </p>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">No monthly limit. Per-build caps still apply.</p>
        )}
      </section>

      <section className="mt-6 glass rounded-2xl p-5">
        <h2 className="text-sm font-medium">Spend by provider</h2>
        {rows.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No paid usage yet this month. Free-mode builds cost nothing.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {rows.map(([tool, usd]) => (
              <li key={tool} className="grid grid-cols-[9rem_1fr_4.5rem] items-center gap-3 text-sm">
                <span className="flex items-center gap-2 truncate">
                  <ToolAvatar tool={tool} size="sm" />
                  {TOOLS[tool].label}
                </span>
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: TOOLS[tool].color }}
                    initial={{ width: 0 }}
                    animate={{ width: `${max ? (usd / max) * 100 : 0}%` }}
                    transition={{ type: "spring", stiffness: 120, damping: 20 }}
                  />
                </div>
                <span className="text-right font-mono tabular-nums">{formatUsd(usd)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 glass rounded-2xl p-5">
        <h2 className="text-sm font-medium">Invoice history</h2>
        <div className="mt-4 flex items-center gap-3 rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
          <Receipt className="size-4 shrink-0" />
          No invoices. On your own keys, each provider bills you directly; Corvane adds nothing on top.
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-2xl p-5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 font-mono text-2xl tabular-nums">{value}</p>
    </div>
  );
}
