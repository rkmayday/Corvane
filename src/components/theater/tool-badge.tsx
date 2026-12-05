import type { ToolId } from "@/lib/events";
import { TOOLS, toolColor } from "@/lib/tools";
import { cn } from "@/lib/utils";

export function ToolAvatar({ tool, size = "md", live = false }: { tool: ToolId; size?: "sm" | "md"; live?: boolean }) {
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center rounded-md font-mono font-semibold",
        size === "sm" ? "size-5 text-[9px]" : "size-7 text-[10px]",
      )}
      style={{ background: toolColor(tool, 0.16), color: toolColor(tool) }}
      title={TOOLS[tool].label}
    >
      {TOOLS[tool].short}
      {live && (
        <span className="absolute -right-0.5 -top-0.5 flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full opacity-75" style={{ background: toolColor(tool) }} />
          <span className="relative inline-flex size-2 rounded-full" style={{ background: toolColor(tool) }} />
        </span>
      )}
    </span>
  );
}

export function ToolChip({ tool, model }: { tool: ToolId; model?: string }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-border bg-background/60 py-0.5 pl-0.5 pr-2 text-[11px] text-muted-foreground">
      <ToolAvatar tool={tool} size="sm" />
      <span className="truncate">
        <span className="text-foreground">{TOOLS[tool].label}</span>
        {model && <span> · {model}</span>}
      </span>
    </span>
  );
}
