"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Radio } from "lucide-react";
import type { ToolId } from "@/lib/events";
import type { TurnView } from "@/lib/run-state";
import { TOOLS, toolColor } from "@/lib/tools";
import { cn } from "@/lib/utils";
import { ToolAvatar } from "./tool-badge";

/**
 * The split-screen "Agent-to-Agent" stage. Follow mode shows the live tool on the left and the previous one
 * on the right; clicking a tool pins it.
 */
export function ConversationStage({
  turns,
  tools,
  activeTool,
  live,
}: {
  turns: TurnView[];
  tools: ToolId[];
  activeTool?: ToolId;
  live: boolean;
}) {
  const [pinned, setPinned] = React.useState<ToolId | null>(null);

  // Most-recent-first order of tools by their last turn.
  const recency = React.useMemo(() => {
    const seen: ToolId[] = [];
    for (let i = turns.length - 1; i >= 0; i--) if (!seen.includes(turns[i].tool)) seen.push(turns[i].tool);
    return seen;
  }, [turns]);

  const left = pinned ?? recency[0];
  const right = recency.find((t) => t !== left);

  if (tools.length === 0) {
    return (
      <div className="grid h-full min-h-80 place-items-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
        Waiting for the first conversation…
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          onClick={() => setPinned(null)}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors",
            pinned === null ? "border-accent/60 bg-accent-soft text-foreground" : "border-border text-muted-foreground hover:text-foreground",
          )}
        >
          <Radio className="size-3" /> Follow live
        </button>
        {tools.map((t) => (
          <button
            key={t}
            onClick={() => setPinned(t)}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2.5 text-xs transition-colors",
              pinned === t ? "border-accent/60 bg-accent-soft text-foreground" : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            <ToolAvatar tool={t} size="sm" live={live && activeTool === t} />
            {TOOLS[t].label}
            <span className="font-mono text-[10px] opacity-60">{turns.filter((x) => x.tool === t).length}</span>
          </button>
        ))}
      </div>
      <div className={cn("grid min-h-0 flex-1 gap-3", right ? "xl:grid-cols-2" : "grid-cols-1")}>
        {left && <Pane tool={left} turns={turns.filter((t) => t.tool === left)} live={live && activeTool === left} />}
        {right && (
          <div className="hidden min-h-0 xl:block">
            <Pane tool={right} turns={turns.filter((t) => t.tool === right)} live={live && activeTool === right} />
          </div>
        )}
      </div>
    </div>
  );
}

function Pane({ tool, turns, live }: { tool: ToolId; turns: TurnView[]; live: boolean }) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const last = turns[turns.length - 1];

  React.useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [turns.length, last?.response]);

  return (
    <section
      className={cn(
        "flex h-full max-h-[calc(100dvh-15rem)] min-h-96 flex-col overflow-hidden rounded-xl border bg-card/70 backdrop-blur transition-[border-color,box-shadow]",
        live ? "border-transparent" : "border-border",
      )}
      style={live ? { boxShadow: `0 0 0 1px ${toolColor(tool, 0.55)}, 0 20px 60px -30px ${toolColor(tool, 0.6)}` } : undefined}
    >
      <header className="flex items-center gap-2.5 border-b border-border px-4 py-2.5">
        <ToolAvatar tool={tool} live={live} />
        <div className="min-w-0">
          <p className="text-sm font-medium leading-tight">{TOOLS[tool].label}</p>
          <p className="text-[11px] text-muted-foreground">{TOOLS[tool].kind}</p>
        </div>
        <span className="ml-auto font-mono text-[11px] text-muted-foreground">{turns.length} turns</span>
      </header>
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        <AnimatePresence initial={false}>
          {turns.map((t) => (
            <motion.div key={t.key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
              <Bubble from="corvane" text={t.prompt} meta={`Corvane → ${TOOLS[tool].label} · turn ${t.turn}`} />
              {t.response !== undefined ? (
                <Bubble from={tool} text={t.response} meta={t.tokens ? `${t.tokens.toLocaleString()} tokens` : undefined} />
              ) : (
                <Typing tool={tool} />
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}

function Bubble({ from, text, meta }: { from: "corvane" | ToolId; text: string; meta?: string }) {
  const mine = from === "corvane";
  const mono = from === "qa" || /\n\s+at /.test(text);
  return (
    <div className={cn("flex gap-2.5", mine && "flex-row-reverse")}>
      {mine ? (
        <span className="grid size-7 shrink-0 place-items-center rounded-md bg-accent text-[10px] font-semibold text-accent-foreground">
          CV
        </span>
      ) : (
        <ToolAvatar tool={from} />
      )}
      <div className={cn("min-w-0 max-w-[85%]", mine && "text-right")}>
        <div
          className={cn(
            "inline-block whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-left text-[13px] leading-relaxed",
            mine ? "bg-accent-soft text-foreground" : "bg-muted text-foreground",
            mono && !mine && "font-mono text-xs",
          )}
        >
          {text}
        </div>
        {meta && <p className="mt-1 text-[11px] text-muted-foreground">{meta}</p>}
      </div>
    </div>
  );
}

function Typing({ tool }: { tool: ToolId }) {
  return (
    <div className="flex gap-2.5">
      <ToolAvatar tool={tool} />
      <div className="flex items-center gap-1 rounded-lg bg-muted px-3 py-2.5">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="size-1.5 rounded-full bg-muted-foreground"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
          />
        ))}
      </div>
    </div>
  );
}
