import type { ToolId } from "./events";

export const TOOLS: Record<ToolId, { label: string; short: string; color: string; kind: string }> = {
  planner: { label: "Planner", short: "PL", color: "#2dd4bf", kind: "Reasoning model" },
  "claude-code": { label: "Claude Code", short: "CC", color: "#a78bfa", kind: "Agentic CLI" },
  openai: { label: "ChatGPT", short: "GP", color: "#e5e7eb", kind: "Frontier model" },
  gemini: { label: "Gemini", short: "GE", color: "#38bdf8", kind: "Frontier model" },
  oss: { label: "Open models", short: "OM", color: "#60a5fa", kind: "Open-source model" },
  lovable: { label: "Lovable", short: "LV", color: "#34d399", kind: "App builder" },
  base44: { label: "Base44", short: "B4", color: "#10b981", kind: "App builder" },
  figma: { label: "Figma", short: "FG", color: "#f5a524", kind: "Design" },
  cursor: { label: "Cursor", short: "CU", color: "#d4d4d8", kind: "AI code editor" },
  windsurf: { label: "Windsurf", short: "WS", color: "#5eead4", kind: "AI code editor" },
  qa: { label: "QA gate", short: "QA", color: "#94a3b8", kind: "Sandbox runner" },
};

/** Tool hue from the Raven Sheen palette, optionally translucent. */
export function toolColor(id: ToolId, alpha = 1) {
  return `color-mix(in srgb, ${TOOLS[id].color} ${Math.round(alpha * 100)}%, transparent)`;
}
