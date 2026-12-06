"use client";

import Link from "next/link";
import { AppBanner } from "@/components/app-banner";
import { Inbox } from "lucide-react";
import { ApprovalCard } from "@/components/theater/approval-card";
import { CircuitBreakerCard, PaymentGateCard } from "@/components/theater/gates";
import type { ApprovalView } from "@/lib/run-state";
import { answerApproval } from "@/lib/use-run-stream";
import { usePendingApprovals } from "@/data/runs";

type Pending = ApprovalView & { runId: string; goal: string };

export default function ApprovalsPage() {
  const data: Pending[] = usePendingApprovals();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 md:px-6">
      <AppBanner src="/arctic/corona.jpg" kicker="Approvals" line="Waiting on *you*" position="50% 35%" />
      <h1 className="app-title">Approvals</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Builds waiting on you: spend past a budget cap, the three-strike circuit breaker, live payments and public deploys.
      </p>

      {data && data.length === 0 && (
        <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed border-border px-6 py-16 text-center">
          <Inbox className="size-5 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium">Nothing waiting</p>
          <p className="mt-1 text-sm text-muted-foreground">Every run is moving on its own.</p>
        </div>
      )}

      <div className="mt-8 space-y-6">
        {data?.map((a) => (
          <div key={a.id}>
            <Link href={`/workspace/${a.runId}`} className="mb-2 block truncate text-xs text-muted-foreground hover:text-foreground">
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
        ))}
      </div>
    </div>
  );
}
