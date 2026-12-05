import type { RunEvent } from "./events";
import { TOOLS } from "./tools";

const time = (iso: string) => iso.slice(11, 19);

/** One human-readable line (or block) per event: the run's execution log. */
export function describeEvent(e: RunEvent): { kind: "conversation" | "routing" | "control" | "progress"; text: string; body?: string } {
  switch (e.type) {
    case "run.started":
      return { kind: "control", text: `Run started (${e.mode}${e.budgetUsd ? `, cap $${e.budgetUsd}` : ""})`, body: e.goal };
    case "task.created":
      return { kind: "progress", text: `Task created: ${e.title}${e.dependsOn.length ? ` (after ${e.dependsOn.join(", ")})` : ""}` };
    case "task.status":
      return { kind: "progress", text: `Task ${e.taskId} → ${e.status}${e.note ? `: ${e.note}` : ""}` };
    case "route.decided":
      return { kind: "routing", text: `Routed ${e.taskId} → ${TOOLS[e.tool].label}${e.model ? ` (${e.model})` : ""}`, body: e.rationale };
    case "turn.sent":
      return { kind: "conversation", text: `Corvane → ${TOOLS[e.tool].label} · ${e.taskId} turn ${e.turn}`, body: e.prompt };
    case "turn.received":
      return {
        kind: "conversation",
        text: `${TOOLS[e.tool].label} → Corvane · ${e.taskId} turn ${e.turn}${e.tokens ? ` · ${e.tokens} tokens` : ""}`,
        body: e.response,
      };
    case "cost.tick":
      return { kind: "progress", text: `Spend $${e.spentUsd.toFixed(2)}${e.budgetUsd ? ` of $${e.budgetUsd}` : ""} · ${e.tokens} tokens` };
    case "loop.detected":
      return { kind: "routing", text: `Loop detected on ${e.taskId} after ${e.attempts} attempts`, body: `${e.diagnosis}\n${e.nextStrategy}` };
    case "approval.requested":
      return { kind: "control", text: `Approval requested: ${e.title}`, body: e.detail };
    case "approval.resolved":
      return { kind: "control", text: e.approved ? "Approved" : "Declined", body: e.note };
    case "user.steered":
      return { kind: "control", text: "Steering note", body: e.note };
    case "run.paused":
      return { kind: "control", text: `Paused by ${e.by}`, body: e.reason };
    case "run.resumed":
      return { kind: "control", text: "Resumed" };
    case "artifact.ready":
      return { kind: "progress", text: `${e.label} ready`, body: e.url };
    case "run.finished":
      return { kind: "control", text: `Run ${e.outcome}`, body: e.summary };
  }
}

export function toMarkdown(events: RunEvent[]): string {
  const start = events.find((e) => e.type === "run.started");
  const lines = [
    "# Corvane execution log",
    "",
    start && start.type === "run.started" ? `**Goal:** ${start.goal}` : "",
    `**Run:** ${events[0]?.runId ?? "unknown"}`,
    "",
  ];
  for (const e of events) {
    if (e.type === "cost.tick") continue;
    const d = describeEvent(e);
    lines.push(`- \`${time(e.at)}\` ${d.text}`);
    if (d.body) lines.push("", ...d.body.split("\n").map((l) => `    > ${l}`), "");
  }
  return lines.join("\n") + "\n";
}
