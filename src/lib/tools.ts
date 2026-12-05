import type { ToolId } from "./events";

export const TOOLS: Record<ToolId, { label: string; short: string; hue: number; kind: string }> = {
  planner: { label: "Planner", short: "PL", hue: 280, kind: "Reasoning model" },
  "claude-code": { label: "Claude Code", short: "CC", hue: 40, kind: "Agentic CLI" },
  openai: { label: "ChatGPT", short: "GP", hue: 165, kind: "Frontier model" },
  gemini: { label: "Gemini", short: "GE", hue: 235, kind: "Frontier model" },
  oss: { label: "DeepSeek", short: "DS", hue: 255, kind: "Open-source model" },
  lovable: { label: "Lovable", short: "LV", hue: 345, kind: "App builder" },
  base44: { label: "Base44", short: "B4", hue: 20, kind: "App builder" },
  figma: { label: "Figma", short: "FG", hue: 305, kind: "Design" },
  qa: { label: "QA gate", short: "QA", hue: 150, kind: "Sandbox runner" },
};

export function toolColor(id: ToolId, alpha = 1) {
  return `oklch(0.72 0.15 ${TOOLS[id].hue} / ${alpha})`;
}
