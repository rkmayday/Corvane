"use client";

import * as React from "react";
import { Reorder, useDragControls } from "motion/react";
import { GripVertical, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ToolId } from "@/lib/events";
import { TOOLS } from "@/lib/tools";

const KEY = "corvane:fallback-matrix";

const TASKS = [
  { id: "plan", label: "Planning" },
  { id: "design", label: "UI & design" },
  { id: "scaffold", label: "Scaffold" },
  { id: "code", label: "Backend & integrations" },
  { id: "review", label: "Review & fixes" },
] as const;

type TaskKey = (typeof TASKS)[number]["id"];
type Matrix = Record<TaskKey, ToolId[]>;

const DEFAULTS: Matrix = {
  plan: ["planner", "openai", "gemini", "oss"],
  design: ["figma", "lovable", "openai"],
  scaffold: ["lovable", "base44", "claude-code"],
  code: ["claude-code", "openai", "oss"],
  review: ["gemini", "openai", "claude-code", "oss"],
};

/**
 * Drag-and-drop fallback priority: for each kind of task, the order Corvane tries tools in.
 * If the first is unavailable, out of credits or over budget, the router falls through to the next.
 */
export function FallbackMatrix() {
  const [matrix, setMatrix] = React.useState<Matrix>(DEFAULTS);
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Matrix | null;
      if (raw) setMatrix({ ...DEFAULTS, ...raw });
    } catch {
      // ignore bad saved data
    }
  }, []);

  function update(task: TaskKey, order: ToolId[]) {
    const next = { ...matrix, [task]: order };
    setMatrix(next);
    localStorage.setItem(KEY, JSON.stringify(next));
    setSaved(true);
    setTimeout(() => setSaved(false), 1200);
  }

  return (
    <section className="mt-12">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Fallback priority matrix</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Drag to reorder. Corvane tries the top tool first and falls back down the column if it&apos;s unavailable or
            over budget.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {saved && <span className="text-xs text-success">Saved</span>}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setMatrix(DEFAULTS);
              localStorage.removeItem(KEY);
            }}
          >
            <RotateCcw /> Reset
          </Button>
        </div>
      </div>
      <div className="mt-4 grid gap-3 overflow-x-auto pb-2 sm:grid-cols-2 lg:grid-cols-5">
        {TASKS.map((task) => (
          <div key={task.id} className="min-w-44 rounded-xl border border-border bg-card/60 p-3">
            <h3 className="mb-2 px-1 text-xs font-medium">{task.label}</h3>
            <Reorder.Group axis="y" values={matrix[task.id]} onReorder={(order) => update(task.id, order)} className="space-y-1.5">
              {matrix[task.id].map((tool, i) => (
                <MatrixItem key={tool} tool={tool} rank={i + 1} />
              ))}
            </Reorder.Group>
          </div>
        ))}
      </div>
    </section>
  );
}

function MatrixItem({ tool, rank }: { tool: ToolId; rank: number }) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={tool}
      dragListener={false}
      dragControls={controls}
      whileDrag={{ scale: 1.04, boxShadow: "0 12px 30px -10px rgb(0 0 0 / 0.6)" }}
      className="flex items-center gap-2 rounded-lg border border-border bg-background px-2 py-1.5 text-sm"
    >
      <button
        type="button"
        onPointerDown={(e) => controls.start(e)}
        aria-label={`Drag ${TOOLS[tool].label}`}
        className="cursor-grab touch-none text-muted-foreground active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </button>
      <span className="w-3 font-mono text-[10px] text-muted-foreground">{rank}</span>
      <span className="grid size-5 place-items-center rounded font-mono text-[9px] font-bold" style={{ background: `${TOOLS[tool].color}22`, color: TOOLS[tool].color }}>
        {TOOLS[tool].short}
      </span>
      <span className="truncate">{TOOLS[tool].label}</span>
    </Reorder.Item>
  );
}
