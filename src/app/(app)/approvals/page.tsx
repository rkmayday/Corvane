"use client";

import Link from "next/link";
import { AppBanner } from "@/components/app-banner";
import { Inbox } from "lucide-react";
import { ApprovalCard } from "@/components/theater/approval-card";
import { CircuitBreakerCard, PaymentGateCard } from "@/components/theater/gates";
import type { ApprovalView } from "@/lib/run-state";
import { answerApproval } from "@/lib/use-run-stream";
import { usePendingApprovals } from "@/data/runs";
import { workspaceHref } from "@/lib/paths";

type Pending = ApprovalView & { runId: string; goal: string };

export default function ApprovalsPage() {
  const data: Pending[] = usePendingApprovals();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-6">
      <AppBanner
        src="/arctic/corona.jpg"
        kicker="Approvals"
        title="Approvals"
        line="Waiting on *you*"
        position="50% 35%"
        stats={[
          { label: "Waiting", value: String(data?.length ?? 0).padStart(2, "0"), tone: data?.length ? "warning" : undefined },
          { label: "Over a cap", value: String(data?.filter((a) => a.kind !== "live_payments" && a.kind !== "loop_escalation").length ?? 0).padStart(2, "0") },
          { label: "Circuit breaker", value: String(data?.filter((a) => a.kind === "loop_escalation").length ?? 0).padStart(2, "0") },
          { label: "Payments", value: String(data?.filter((a) => a.kind === "live_payments").length ?? 0).padStart(2, "0") },
        ]}
      >
        Builds waiting on you: spend past a budget cap, the three-strike circuit breaker, live payments and public deploys.
      </AppBanner>

      {data && data.length === 0 && (
        <div className="flex flex-col items-start border-y border-white/[0.08] py-16">
          <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#f3efe6]/45">
            <Inbox className="size-3.5" /> 00 · Nothing waiting
          </p>
          <p className="mt-4 font-[family-name:var(--font-display)] text-[clamp(1.8rem,3.4vw,3rem)] leading-tight text-[#f3efe6]">
            Every run is moving <em>on its own.</em>
          </p>
        </div>
      )}

      <ol className="space-y-12">
        {data?.map((a, i) => (
          <li key={a.id} className="grid gap-4 md:grid-cols-[3rem_minmax(0,1fr)]">
            <span className="font-mono text-[11px] text-[#f3efe6]/40">{String(i + 1).padStart(2, "0")}</span>
            <div className="min-w-0">
            <Link href={workspaceHref(a.runId)} className="mb-4 block truncate font-[family-name:var(--font-display)] text-2xl italic text-[#f3efe6]/80 hover:text-[#f3efe6]">
              {a.goal}
            </Link>
            {a.kind === "live_payments" ? (
              <PaymentGateCard approval={a} onAnswer={async (ok) => void (await answerApproval(a.runId, a.id, ok))} />
            ) : a.kind === "loop_escalation" ? (
              <CircuitBreakerCard approval={a} breaker={null} onAnswer={async (ok) => void (await answerApproval(a.runId, a.id, ok))} />
            ) : (
              <ApprovalCard approval={a} onAnswer={async (ok, note) => void (await answerApproval(a.runId, a.id, ok, note))} />
            )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
