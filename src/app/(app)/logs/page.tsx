"use client";

import * as React from "react";
import Link from "next/link";
import { Download, FileSearch, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToolAvatar } from "@/components/theater/tool-badge";
import type { RunEvent, ToolId } from "@/lib/events";
import { describeEvent } from "@/lib/log-format";
import { usePoll } from "@/lib/use-poll";
import { cn } from "@/lib/utils";

type RunSummary = { id: string; goal: string; createdAt: string; status: string };
type Kind = "all" | "conversation" | "routing" | "control" | "progress";

const KINDS: { id: Kind; label: string }[] = [
  { id: "all", label: "Everything" },
  { id: "conversation", label: "Conversations" },
  { id: "routing", label: "Routing" },
  { id: "control", label: "Your actions" },
  { id: "progress", label: "Progress" },
];

const eventTool = (e: RunEvent): ToolId | undefined =>
  "tool" in e && e.type !== "cost.tick" ? (e.tool as ToolId) : undefined;

export default function LogsPage() {
  const { data: runs } = usePoll<RunSummary[]>("/api/runs", 4000);
  const [runId, setRunId] = React.useState<string | null>(null);
  const [events, setEvents] = React.useState<RunEvent[] | null>(null);
  const [query, setQuery] = React.useState("");
  const [kind, setKind] = React.useState<Kind>("all");

  const selected = runId ?? runs?.[0]?.id ?? null;

  React.useEffect(() => {
    if (!selected) return;
    let alive = true;
    const load = async () => {
      const res = await fetch(`/api/runs/${selected}/log`, { cache: "no-store" });
      if (res.ok && alive) setEvents(((await res.json()) as { events: RunEvent[] }).events);
    };
    void load();
    const t = setInterval(load, 3000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [selected]);

  const rows = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return (events ?? [])
      .filter((e) => e.type !== "cost.tick")
      .map((e) => ({ e, d: describeEvent(e), tool: eventTool(e) }))
      .filter(({ d }) => kind === "all" || d.kind === kind)
      .filter(({ d }) => !q || d.text.toLowerCase().includes(q) || d.body?.toLowerCase().includes(q));
  }, [events, query, kind]);

  if (runs && runs.length === 0) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center px-6 py-28 text-center">
        <FileSearch className="size-5 text-muted-foreground" />
        <h1 className="mt-4 text-xl font-semibold tracking-tight">Execution log</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Every prompt, reply and routing decision from your runs shows up here. Start a run to see one.
        </p>
        <Button asChild className="mt-6">
          <Link href="/">New run</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:px-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside>
        <h1 className="text-2xl font-semibold tracking-tight">Execution log</h1>
        <p className="mt-1 text-sm text-muted-foreground">How the agent coordinated across tools.</p>
        <ul className="mt-6 space-y-1">
          {runs?.map((r) => (
            <li key={r.id}>
              <button
                onClick={() => setRunId(r.id)}
                className={cn(
                  "w-full rounded-lg px-3 py-2 text-left text-sm transition-colors",
                  selected === r.id ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span className="line-clamp-2">{r.goal}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {r.status} · {new Date(r.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex h-9 min-w-56 flex-1 items-center gap-2 rounded-md border border-input bg-card px-3 focus-within:border-accent">
            <Search className="size-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search prompts, replies, decisions…"
              className="h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </label>
          {selected && (
            <Button asChild variant="secondary" size="sm">
              <a href={`/api/runs/${selected}/log?format=md`} download>
                <Download /> Markdown
              </a>
            </Button>
          )}
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {KINDS.map((k) => (
            <button
              key={k.id}
              onClick={() => setKind(k.id)}
              className={cn(
                "h-7 rounded-full border px-2.5 text-xs transition-colors",
                kind === k.id ? "border-accent/60 bg-accent-soft text-foreground" : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {k.label}
            </button>
          ))}
        </div>

        <ol className="mt-6 divide-y divide-border rounded-xl border border-border bg-card/60">
          {rows.length === 0 && (
            <li className="px-4 py-10 text-center text-sm text-muted-foreground">{events ? "No matching entries." : "Loading…"}</li>
          )}
          {rows.map(({ e, d, tool }) => (
            <li key={e.seq} className="flex gap-3 px-4 py-3">
              <span className="w-16 shrink-0 pt-0.5 font-mono text-[11px] text-muted-foreground">{e.at.slice(11, 19)}</span>
              {tool ? <ToolAvatar tool={tool} size="sm" /> : <span className="size-5 shrink-0" />}
              <div className="min-w-0 flex-1">
                <p className="text-sm">{d.text}</p>
                {d.body && (
                  <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-muted-foreground">{d.body}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
