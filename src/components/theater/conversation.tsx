"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Radio, ShieldAlert, Undo2 } from "lucide-react";
import type { ToolId } from "@/lib/events";
import type { CritiqueView, TurnView } from "@/lib/run-state";
import { TOOLS, toolColor } from "@/lib/tools";
import { cn } from "@/lib/utils";
import { ToolAvatar } from "./tool-badge";

type Item = { kind: "turn"; seq: number; turn: TurnView } | { kind: "critique"; seq: number; critique: CritiqueView };

/**
 * The Agent-to-Agent stream. Each exchange is split-screen: Corvane's outgoing prompt on the left, the target
 * AI's reply on the right. Quality-gate critiques appear inline and flip to reveal the corrective prompt.
 */
export function ConversationStream({
  turns,
  critiques,
  tools,
  activeTool,
  live,
}: {
  turns: TurnView[];
  critiques: CritiqueView[];
  tools: ToolId[];
  activeTool?: ToolId;
  live: boolean;
}) {
  const [filter, setFilter] = React.useState<ToolId | null>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [stick, setStick] = React.useState(true);

  const items = React.useMemo<Item[]>(() => {
    const all: Item[] = [
      ...turns.map((t) => ({ kind: "turn" as const, seq: t.seq, turn: t })),
      ...critiques.map((c) => ({ kind: "critique" as const, seq: c.seq, critique: c })),
    ];
    return all
      .filter((i) => !filter || (i.kind === "turn" ? i.turn.tool === filter : i.critique.tool === filter))
      .sort((a, b) => a.seq - b.seq);
  }, [turns, critiques, filter]);

  const last = turns[turns.length - 1];
  React.useEffect(() => {
    const el = scrollRef.current;
    if (el && stick) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [items.length, last?.response, stick]);

  return (
    <section className="flex h-full min-h-0 flex-col overflow-hidden glass rounded-2xl">
      <header className="flex flex-wrap items-center gap-1.5 border-b border-border px-3 py-2.5">
        <button
          onClick={() => setFilter(null)}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors",
            filter === null ? "border-accent/60 bg-accent-soft text-foreground" : "border-border text-muted-foreground hover:text-foreground",
          )}
        >
          <Radio className="size-3" /> All agents
        </button>
        {tools.map((t) => (
          <button
            key={t}
            data-flight-target={t}
            onClick={() => setFilter(t)}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2.5 text-xs transition-colors",
              filter === t ? "border-accent/60 bg-accent-soft text-foreground" : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            <ToolAvatar tool={t} size="sm" live={live && activeTool === t} />
            {TOOLS[t].label}
          </button>
        ))}
      </header>

      <div className="hidden grid-cols-2 gap-4 border-b border-border px-4 py-1.5 text-[11px] uppercase tracking-wider text-muted-foreground md:grid">
        <span>Corvane → agent</span>
        <span>Agent → Corvane</span>
      </div>

      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          setStick(el.scrollHeight - el.scrollTop - el.clientHeight < 80);
        }}
        className="flex-1 space-y-3 overflow-y-auto p-4"
      >
        {items.length === 0 && (
          <p className="py-16 text-center text-sm text-muted-foreground">Conversations between Corvane and each AI appear here.</p>
        )}
        <AnimatePresence initial={false}>
          {items.map((item) =>
            item.kind === "turn" ? (
              <TurnRow key={item.turn.key} turn={item.turn} live={live && activeTool === item.turn.tool} />
            ) : (
              <CritiqueCard key={`c${item.seq}`} critique={item.critique} />
            ),
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

function TurnRow({ turn, live }: { turn: TurnView; live: boolean }) {
  const mono = turn.tool === "qa" || (turn.response ?? "").includes("\n    at ");
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid gap-2 md:grid-cols-2 md:gap-4"
    >
      <div className="rounded-xl bg-white/[0.035] p-3.5 ring-1 ring-inset ring-white/[0.06]">
        <p className="mb-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="grid size-4 place-items-center rounded bg-accent text-[8px] font-bold text-accent-foreground">CV</span>
          to {TOOLS[turn.tool].label} · turn {turn.turn}
        </p>
        <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">{turn.prompt}</p>
      </div>
      <div
        className="rounded-xl p-3.5 ring-1 ring-inset ring-white/[0.05] transition-shadow"
        style={{
          borderColor: live && turn.response === undefined ? toolColor(turn.tool, 0.6) : "var(--border)",
          background: toolColor(turn.tool, 0.06),
        }}
      >
        <p className="mb-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <ToolAvatar tool={turn.tool} size="sm" live={live && turn.response === undefined} />
          {TOOLS[turn.tool].label}
          {turn.tokens ? <span className="ml-auto font-mono">{turn.tokens.toLocaleString()} tok</span> : null}
        </p>
        {turn.response !== undefined ? (
          <p className={cn("whitespace-pre-wrap break-words text-[13px] leading-relaxed", mono && "font-mono text-xs")}>{turn.response}</p>
        ) : (
          <Typing tool={turn.tool} />
        )}
      </div>
    </motion.div>
  );
}

/** Quality gate triggered: pulses amber, then flips to show the correction Corvane fired back. */
function CritiqueCard({ critique }: { critique: CritiqueView }) {
  const [flipped, setFlipped] = React.useState(false);
  React.useEffect(() => {
    const t = setTimeout(() => setFlipped(true), 1400);
    return () => clearTimeout(t);
  }, []);

  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="[perspective:1200px]">
      <motion.button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? "Show the issue" : "Show the corrective prompt"}
        animate={{ rotateX: flipped ? 180 : 0 }}
        transition={{ type: "spring", stiffness: 120, damping: 16 }}
        className="relative grid w-full text-left [transform-style:preserve-3d]"
      >
        <div className="col-start-1 row-start-1 flex items-start gap-3 rounded-lg border border-warning/50 bg-warning/10 p-3 [backface-visibility:hidden]">
          <motion.span
            animate={{ boxShadow: ["0 0 0 0 rgb(245 165 36 / 0.5)", "0 0 0 10px rgb(245 165 36 / 0)"] }}
            transition={{ duration: 1.2, repeat: Infinity }}
            className="grid size-7 shrink-0 place-items-center rounded-md bg-warning/20 text-warning"
          >
            <ShieldAlert className="size-4" />
          </motion.span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-warning">Quality gate triggered</p>
            <p className="mt-1 text-[13px] leading-relaxed">{critique.issue}</p>
          </div>
        </div>
        <div className="col-start-1 row-start-1 flex items-start gap-3 rounded-lg border border-accent/50 bg-accent-soft p-3 [backface-visibility:hidden] [transform:rotateX(180deg)]">
          <span className="grid size-7 shrink-0 place-items-center rounded-md bg-accent/20 text-accent">
            <Undo2 className="size-4" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">Corrective prompt fired automatically</p>
            <p className="mt-1 text-[13px] leading-relaxed">{critique.correction}</p>
          </div>
        </div>
      </motion.button>
    </motion.div>
  );
}

function Typing({ tool }: { tool: ToolId }) {
  return (
    <div className="flex items-center gap-1 py-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="size-1.5 rounded-full"
          style={{ background: toolColor(tool) }}
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </div>
  );
}
