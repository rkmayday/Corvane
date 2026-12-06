"use client";

import * as React from "react";
import { AppBanner, AppSection } from "@/components/app-banner";
import Link from "next/link";
import { motion } from "motion/react";
import { Receipt } from "lucide-react";
import { ToolAvatar } from "@/components/theater/tool-badge";
import type { ToolId } from "@/lib/events";
import { loadPreferences } from "@/lib/preferences";
import type { RunSummary } from "@/lib/run-summary";
import { TOOLS } from "@/lib/tools";
import { useRuns } from "@/data/runs";
import { cn, formatUsd } from "@/lib/utils";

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
    <div className="mx-auto max-w-5xl px-4 py-10 md:px-6">
      <AppBanner
        src="/arctic/frost-a.jpg"
        kicker="Billing"
        title="Billing"
        line="Spend, in *plain sight*"
        stats={[
          { label: "Spent this month", value: formatUsd(total) },
          { label: "Tokens", value: tokens.toLocaleString() },
          { label: "Builds", value: String(thisMonth.length).padStart(2, "0") },
        ]}
      >
        Live token and credit burn for this month, by provider.
      </AppBanner>

      <AppSection n="01" title="Monthly limit" action={<Link href="/settings" className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent underline-offset-4 hover:underline">{limit ? "Change" : "Set a limit"}</Link>}>
        {limit ? (
          <div className="grid items-end gap-6 md:grid-cols-[auto_minmax(0,1fr)] md:gap-12">
            <p className={cn("text-[clamp(3.4rem,8vw,6.5rem)] font-semibold leading-none tabular-nums tracking-[-0.06em]", pct >= 0.8 ? "text-warning" : "text-[#f3efe6]")}>
              {Math.round(pct * 100)}
              <span className="text-[0.45em] text-[#f3efe6]/50">%</span>
            </p>
            <div className="pb-3">
              <span className="relative block h-[3px] overflow-hidden rounded-full bg-white/[0.1]">
                <motion.span
                  className="absolute inset-0 origin-left rounded-full"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: pct, backgroundColor: pct >= 0.8 ? "#f5a524" : "#5eead4" }}
                  transition={{ type: "spring", stiffness: 90, damping: 22 }}
                />
              </span>
              <p className="mt-3 font-[family-name:var(--font-display)] text-lg italic text-[#f3efe6]/60">
                {formatUsd(total)} of {formatUsd(limit)} · new builds stop at the limit
              </p>
            </div>
          </div>
        ) : (
          <p className="font-[family-name:var(--font-display)] text-[clamp(1.5rem,2.6vw,2.2rem)] leading-tight text-[#f3efe6]/85">
            No monthly limit. <em className="text-[#f3efe6]/55">Per-build caps still apply.</em>
          </p>
        )}
      </AppSection>

      <AppSection n="02" title="Spend by provider">
        {rows.length === 0 ? (
          <p className="font-[family-name:var(--font-display)] text-[clamp(1.5rem,2.6vw,2.2rem)] leading-tight text-[#f3efe6]/85">
            No paid usage yet this month. <em className="text-[#f3efe6]/55">Free-mode builds cost nothing.</em>
          </p>
        ) : (
          <ol className="border-t border-white/[0.08]">
            {rows.map(([tool, usd], i) => (
              <li key={tool} className="grid grid-cols-[2rem_10rem_minmax(0,1fr)_5.5rem] items-center gap-4 border-b border-white/[0.08] py-4">
                <span className="font-mono text-[11px] text-[#f3efe6]/40">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex items-center gap-2.5 truncate text-lg tracking-[-0.02em] text-[#f3efe6]">
                  <ToolAvatar tool={tool} size="sm" />
                  {TOOLS[tool].label}
                </span>
                <span className="relative block h-[3px] overflow-hidden rounded-full bg-white/[0.08]">
                  <motion.span
                    className="absolute inset-0 origin-left rounded-full"
                    style={{ background: TOOLS[tool].color }}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: max ? usd / max : 0 }}
                    transition={{ type: "spring", stiffness: 90, damping: 22, delay: i * 0.05 }}
                  />
                </span>
                <span className="text-right text-xl font-semibold tabular-nums tracking-[-0.03em] text-[#f3efe6]">{formatUsd(usd)}</span>
              </li>
            ))}
          </ol>
        )}
      </AppSection>

      <AppSection n="03" title="Invoices">
        <p className="flex items-start gap-3 font-[family-name:var(--font-display)] text-[clamp(1.5rem,2.6vw,2.2rem)] leading-tight text-[#f3efe6]/85">
          <Receipt className="mt-2 size-5 shrink-0 text-[#f3efe6]/40" />
          <span>
            No invoices. <em className="text-[#f3efe6]/55">On your own keys each provider bills you directly; Corvane adds nothing on top.</em>
          </span>
        </p>
      </AppSection>
    </div>
  );
}
