"use client";

import * as React from "react";
import { motion } from "motion/react";
import { CreditCard, ShieldAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ApprovalView, BreakerView } from "@/lib/run-state";
import { cn, formatUsd } from "@/lib/utils";

type Answer = (approved: boolean, note?: string) => Promise<void>;

/** Three dots: how many automated fixes have failed on the current problem. */
export function StrikeMeter({ breaker, className }: { breaker: BreakerView | null; className?: string }) {
  if (!breaker || breaker.status === "cleared") return null;
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground", className)}
      title={`${breaker.strikes} of ${breaker.max} automated fixes failed`}
    >
      Strikes
      {Array.from({ length: breaker.max }, (_, i) => (
        <motion.span
          key={i}
          initial={false}
          animate={{ scale: i < breaker.strikes ? [1.6, 1] : 1 }}
          className={cn("size-1.5 rounded-full", i < breaker.strikes ? (breaker.status === "tripped" ? "bg-danger" : "bg-warning") : "bg-white/15")}
        />
      ))}
    </span>
  );
}

/**
 * Three-strike debugging circuit breaker. After the same failure survives three automated fixes, the run pauses and
 * this explains what happened in plain English and what the next try would cost, then waits for a decision.
 */
export function CircuitBreakerCard({ approval, breaker, onAnswer }: { approval: ApprovalView; breaker: BreakerView | null; onAnswer: Answer }) {
  const [busy, setBusy] = React.useState(false);
  const failed = breaker?.attempts.filter((a) => !a.passed) ?? [];
  const answer = async (ok: boolean) => {
    setBusy(true);
    try {
      await onAnswer(ok);
    } finally {
      setBusy(false);
    }
  };
  return (
    <motion.section
      layout
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="glass rounded-2xl p-5"
      style={{ boxShadow: "0 0 0 1px rgb(240 122 108 / 0.35), 0 30px 70px -40px rgb(240 122 108 / 0.6)" }}
      aria-labelledby={`breaker-${approval.id}`}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-danger/15 text-danger">
          <ShieldAlert className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow !text-danger">Circuit breaker</p>
          <h2 id={`breaker-${approval.id}`} className="mt-1 text-lg font-medium">
            {approval.title}
          </h2>
        </div>
        <StrikeMeter breaker={breaker} />
      </div>

      {failed.length > 0 && (
        <ol className="mt-4 space-y-1.5">
          {failed.map((a) => (
            <li key={a.attempt} className="flex gap-2.5 text-sm text-muted-foreground">
              <X className="mt-0.5 size-4 shrink-0 text-danger" aria-label="Failed" />
              <span>
                <span className="text-foreground">Fix {a.attempt}:</span> {a.summary}
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-4 rounded-xl bg-black/30 p-4">
        <p className="text-xs font-medium text-muted-foreground">What went wrong</p>
        <p className="mt-1 text-sm leading-relaxed">{breaker?.diagnosis ?? approval.detail}</p>
        {breaker?.nextStrategy && (
          <>
            <p className="mt-3 text-xs font-medium text-muted-foreground">What happens if you continue</p>
            <p className="mt-1 text-sm leading-relaxed">{breaker.nextStrategy}</p>
          </>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button onClick={() => answer(true)} disabled={busy}>
          Try the new approach{approval.estimatedCostUsd !== undefined ? ` · ≈ ${formatUsd(approval.estimatedCostUsd)}` : ""}
        </Button>
        <Button variant="secondary" onClick={() => answer(false)} disabled={busy}>
          Stop here
        </Button>
        <p className="text-xs text-muted-foreground">Nothing more is spent until you choose.</p>
      </div>
    </motion.section>
  );
}

/** Human approval before real money moves: switching payments from test mode to live. */
export function PaymentGateCard({ approval, onAnswer }: { approval: ApprovalView; onAnswer: Answer }) {
  const [busy, setBusy] = React.useState(false);
  const answer = async (ok: boolean) => {
    setBusy(true);
    try {
      await onAnswer(ok);
    } finally {
      setBusy(false);
    }
  };
  return (
    <motion.section
      layout
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="glass rounded-2xl p-5"
      style={{ boxShadow: "0 0 0 1px rgb(240 178 74 / 0.35), 0 30px 70px -40px rgb(240 178 74 / 0.5)" }}
      aria-labelledby={`pay-${approval.id}`}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-warning/15 text-warning">
          <CreditCard className="size-5" />
        </span>
        <div>
          <p className="eyebrow !text-warning">Real money</p>
          <h2 id={`pay-${approval.id}`} className="mt-1 text-lg font-medium">
            {approval.title}
          </h2>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{approval.detail}</p>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl bg-black/30 p-3">
          <dt className="text-xs text-muted-foreground">Now</dt>
          <dd className="mt-0.5">Test mode, no charges</dd>
        </div>
        <div className="rounded-xl bg-black/30 p-3">
          <dt className="text-xs text-muted-foreground">If you approve</dt>
          <dd className="mt-0.5 text-warning">Live keys, real charges</dd>
        </div>
      </dl>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => answer(false)} disabled={busy}>
          Keep test mode
        </Button>
        <Button onClick={() => answer(true)} disabled={busy}>
          Go live with payments
        </Button>
      </div>
    </motion.section>
  );
}
