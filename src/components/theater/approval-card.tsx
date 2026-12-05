"use client";

import * as React from "react";
import { motion } from "motion/react";
import { CircleDollarSign, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ApprovalView } from "@/lib/run-state";
import { formatUsd } from "@/lib/utils";

export function ApprovalCard({
  approval,
  onAnswer,
}: {
  approval: ApprovalView;
  onAnswer: (approved: boolean, note?: string) => Promise<void>;
}) {
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const Icon = approval.kind === "budget_extension" ? CircleDollarSign : Repeat;

  async function answer(approved: boolean) {
    setBusy(true);
    try {
      await onAnswer(approved, note.trim() || undefined);
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="rounded-xl border border-warning/40 bg-warning/8 p-4 shadow-[0_20px_50px_-30px_var(--warning)]"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-warning/15 text-warning">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium">{approval.title}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{approval.detail}</p>
          {approval.estimatedCostUsd !== undefined && (
            <p className="mt-1.5 font-mono text-[11px] text-muted-foreground">
              Next step ≈ {formatUsd(approval.estimatedCostUsd)}
            </p>
          )}
        </div>
      </div>
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional note for the agent"
        className="mt-3 h-8 w-full rounded-md border border-input bg-background px-2.5 text-xs outline-none focus:border-accent"
      />
      <div className="mt-3 flex gap-2">
        <Button size="sm" className="flex-1" onClick={() => answer(true)} disabled={busy}>
          Approve
        </Button>
        <Button size="sm" variant="secondary" className="flex-1" onClick={() => answer(false)} disabled={busy}>
          Decline
        </Button>
      </div>
    </motion.div>
  );
}
