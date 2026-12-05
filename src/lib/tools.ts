import type { ToolId } from "./events";

export const TOOLS: Record<ToolId, { label: string; short: string; color: string; kind: string }> = {
  planner: { label: "Planner", short: "PL", color: "#a99bfa", kind: "Reasoning model" },
  "claude-code": { label: "Claude Code", short: "CC", color: "#f5b84a", kind: "Agentic CLI" },
  openai: { label: "ChatGPT", short: "GP", color: "#4ade9b", kind: "Frontier model" },
  gemini: { label: "Gemini", short: "GE", color: "#60a5fa", kind: "Frontier model" },
  oss: { label: "DeepSeek", short: "DS", color: "#818cf8", kind: "Open-source model" },
  lovable: { label: "Lovable", short: "LV", color: "#f472b6", kind: "App builder" },
  base44: { label: "Base44", short: "B4", color: "#fb8b5b", kind: "App builder" },
  figma: { label: "Figma", short: "FG", color: "#e879f9", kind: "Design" },
  qa: { label: "QA gate", short: "QA", color: "#34d399", kind: "Sandbox runner" },
};

/** Tool hue from the Raven Sheen palette, optionally translucent. */
export function toolColor(id: ToolId, alpha = 1) {
  return `color-mix(in srgb, ${TOOLS[id].color} ${Math.round(alpha * 100)}%, transparent)`;
}
