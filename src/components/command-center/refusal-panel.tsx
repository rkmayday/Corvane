"use client";

import { motion } from "motion/react";
import { ShieldAlert } from "lucide-react";

export function RefusalPanel({ category, reason, onDismiss }: { category: string; reason: string; onDismiss: () => void }) {
  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      className="mt-4 flex gap-3 rounded-xl border border-danger/40 bg-danger/8 p-4"
    >
      <ShieldAlert className="mt-0.5 size-5 shrink-0 text-danger" />
      <div className="text-sm">
        <p className="font-medium">
          Refused by the safety check <span className="font-normal text-muted-foreground">· {category}</span>
        </p>
        <p className="mt-1 leading-relaxed text-muted-foreground">{reason}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          Nothing was planned, sent to any AI, or charged. If this is a mistake, rephrase what the software is for.
        </p>
        <button onClick={onDismiss} className="mt-3 text-xs font-medium text-foreground underline-offset-4 hover:underline">
          Dismiss
        </button>
      </div>
    </motion.div>
  );
}
