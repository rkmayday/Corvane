"use client";

import Link from "next/link";
import { Inbox } from "lucide-react";
import { ApprovalCard } from "@/components/theater/approval-card";
import type { ApprovalView } from "@/lib/run-state";
import { answerApproval } from "@/lib/use-run-stream";
import { usePoll } from "@/lib/use-poll";

type Pending = ApprovalView & { runId: string; goal: string };

export default function ApprovalsPage() {
  const { data, reload } = usePoll<Pending[]>("/api/approvals");

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 md:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Approvals</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Runs waiting on you: credit spikes past a budget cap, and loops the agent couldn&apos;t break on its own.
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
            <ApprovalCard
              approval={a}
              onAnswer={async (ok, note) => {
                await answerApproval(a.runId, a.id, ok, note);
                await reload();
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
