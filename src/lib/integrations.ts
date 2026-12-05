export type Connection = "OAuth" | "BYOK" | "Platform credits";
export type Category = "App builders" | "Design" | "Coding agents" | "Models";

export type Integration = {
  name: string;
  category: Category;
  bestAt: string;
  connections: Connection[];
  freeTier: boolean;
  /** Where Corvane's adapter for it stands. */
  status: "First adapter" | "Planned";
  color: string;
  short: string;
};

export const INTEGRATIONS: Integration[] = [
  { name: "Claude Code", category: "Coding agents", bestAt: "Repo-wide refactors, integrations, running tests and git in a sandbox.", connections: ["BYOK", "Platform credits"], freeTier: false, status: "First adapter", color: "#a78bfa", short: "CC" },
  { name: "Lovable", category: "App builders", bestAt: "Fast React + Supabase scaffolds that sync to GitHub.", connections: ["OAuth", "Platform credits"], freeTier: true, status: "Planned", color: "#34d399", short: "LV" },
  { name: "Base44", category: "App builders", bestAt: "MVPs with managed auth and data built in.", connections: ["OAuth", "Platform credits"], freeTier: true, status: "Planned", color: "#10b981", short: "B4" },
  { name: "Figma", category: "Design", bestAt: "Wireframes, design systems and exportable tokens.", connections: ["OAuth"], freeTier: true, status: "Planned", color: "#f5a524", short: "FG" },
  { name: "ChatGPT", category: "Models", bestAt: "Planning, prompt translation and second-opinion reviews.", connections: ["BYOK", "Platform credits"], freeTier: true, status: "Planned", color: "#e5e7eb", short: "GP" },
  { name: "Gemini", category: "Models", bestAt: "Long-context code review and a generous free tier.", connections: ["BYOK", "Platform credits"], freeTier: true, status: "Planned", color: "#38bdf8", short: "GE" },
  { name: "DeepSeek", category: "Models", bestAt: "Low-cost open-weight coding and free-mode fallback.", connections: ["BYOK"], freeTier: true, status: "Planned", color: "#60a5fa", short: "DS" },
  { name: "Cursor", category: "Coding agents", bestAt: "In-editor agent edits across a codebase.", connections: ["BYOK"], freeTier: true, status: "Planned", color: "#d4d4d8", short: "CU" },
  { name: "Windsurf", category: "Coding agents", bestAt: "Agentic flows with deep codebase awareness.", connections: ["BYOK"], freeTier: true, status: "Planned", color: "#2dd4bf", short: "WS" },
];
