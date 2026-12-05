"use client";

import { CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { MODES, type Mode } from "@/lib/run-request";

/** Tier transparency (policy §4): moving above Free-only always needs an explicit yes. */
export function PaidOptInDialog({
  mode,
  onConfirm,
  onCancel,
}: {
  mode: Exclude<Mode, "free"> | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const meta = MODES.find((m) => m.id === mode);
  return (
    <Dialog open={mode !== null} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent>
        <span className="grid size-10 place-items-center rounded-lg bg-warning/15 text-warning">
          <CreditCard className="size-5" />
        </span>
        <DialogTitle className="mt-4">Switch to {meta?.label}?</DialogTitle>
        <DialogDescription>
          This run may use paid models and tools on your own keys or credits, such as Claude Code, frontier
          models or paid builder credits. Spend never goes past the budget cap you set, and you can switch back to
          Free only at any time before starting.
        </DialogDescription>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onCancel}>
            Stay on Free only
          </Button>
          <Button onClick={onConfirm}>Yes, allow paid</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
