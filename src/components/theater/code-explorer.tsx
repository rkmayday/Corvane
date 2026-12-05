"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, FileCode2, Folder, Globe, History, RotateCw, SquareTerminal } from "lucide-react";
import type { DiffLine, RunEvent } from "@/lib/events";
import type { DiffView, FileView, RunState } from "@/lib/run-state";
import { TOOLS, toolColor } from "@/lib/tools";
import { cn } from "@/lib/utils";
import { Timeline } from "./timeline";

type Tab = "preview" | "files" | "diff" | "terminal" | "timeline";

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "preview", label: "Preview", icon: <Globe /> },
  { id: "files", label: "Files", icon: <Folder /> },
  { id: "diff", label: "Diff", icon: <FileCode2 /> },
  { id: "terminal", label: "Terminal", icon: <SquareTerminal /> },
  { id: "timeline", label: "Timeline", icon: <History /> },
];

/** Right pane of the workspace: live sandbox preview, file tree, diffs, terminal, timeline. */
export function CodeExplorer({ state, titles }: { state: RunState; titles: Record<string, string> }) {
  const [tab, setTab] = React.useState<Tab>("preview");
  const [seen, setSeen] = React.useState<Record<Tab, number>>({ preview: 0, files: 0, diff: 0, terminal: 0, timeline: 0 });

  const counts: Record<Tab, number> = {
    preview: state.preview?.version ?? 0,
    files: state.files.length,
    diff: state.diffs.length,
    terminal: state.terminal.length,
    timeline: state.timeline.length,
  };

  // Scanning takes over the file tree so the sweep is visible.
  React.useEffect(() => {
    if (state.scan?.status === "running") setTab("files");
  }, [state.scan?.status]);

  React.useEffect(() => {
    setSeen((s) => ({ ...s, [tab]: counts[tab] }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, counts[tab]]);

  return (
    <section className="flex h-full min-h-[28rem] flex-col overflow-hidden rounded-xl border border-border bg-card/70 backdrop-blur">
      <div role="tablist" aria-label="Sandbox" className="flex gap-0.5 overflow-x-auto border-b border-border p-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "relative inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs transition-colors [&_svg]:size-3.5",
              tab === t.id ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.icon}
            {t.label}
            {t.id === "files" && state.files.length > 0 && (
              <motion.span
                key={state.files.length}
                initial={{ scale: 1.5, color: "var(--accent)" }}
                animate={{ scale: 1, color: "var(--muted-foreground)" }}
                className="font-mono text-[10px] tabular-nums"
              >
                {state.files.length}
              </motion.span>
            )}
            {tab !== t.id && counts[t.id] > seen[t.id] && <span className="absolute right-1 top-1 size-1.5 rounded-full bg-accent" />}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === "preview" && <PreviewTab state={state} />}
        {tab === "files" && <FilesTab files={state.files} scan={state.scan} />}
        {tab === "diff" && <DiffTab diffs={state.diffs} />}
        {tab === "terminal" && <TerminalTab lines={state.terminal} />}
        {tab === "timeline" && (
          <div className="p-4">
            <Timeline events={state.timeline as RunEvent[]} titles={titles} />
          </div>
        )}
      </div>
    </section>
  );
}

function PreviewTab({ state }: { state: RunState }) {
  const [screen, setScreen] = React.useState(0);
  const preview = state.preview;
  if (!preview) {
    return <Empty>The sandbox preview starts once the app is scaffolded.</Empty>;
  }
  const name = preview.screens[Math.min(screen, preview.screens.length - 1)];
  return (
    <div className="flex h-full flex-col p-3">
      <div className="overflow-hidden rounded-lg border border-border bg-background">
        <div className="flex items-center gap-2 border-b border-border px-3 py-2">
          <span className="flex gap-1">
            <span className="size-2 rounded-full bg-muted-foreground/30" />
            <span className="size-2 rounded-full bg-muted-foreground/30" />
            <span className="size-2 rounded-full bg-muted-foreground/30" />
          </span>
          <span className="flex-1 truncate rounded bg-muted px-2 py-0.5 text-center font-mono text-[11px] text-muted-foreground">
            sandbox.local/{name.toLowerCase().replace(/\s+/g, "-")}
          </span>
          <motion.span key={preview.version} initial={{ rotate: -180, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}>
            <RotateCw className="size-3 text-accent" aria-label="Hot reloaded" />
          </motion.span>
        </div>
        <div className="flex gap-1 overflow-x-auto border-b border-border px-2 py-1.5">
          {preview.screens.map((s, i) => (
            <button
              key={s}
              onClick={() => setScreen(i)}
              className={cn("shrink-0 rounded px-2 py-1 text-[11px]", i === screen ? "bg-muted text-foreground" : "text-muted-foreground")}
            >
              {s}
            </button>
          ))}
        </div>
        <motion.div
          key={`${preview.version}-${name}`}
          initial={{ opacity: 0, filter: "blur(4px)" }}
          animate={{ opacity: 1, filter: "blur(0px)" }}
          className="space-y-3 p-4"
        >
          <Wireframe screen={name} />
        </motion.div>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">Hot reload #{preview.version}: {preview.note}</p>
    </div>
  );
}

function Wireframe({ screen }: { screen: string }) {
  const bar = (w: string, accent = false) => (
    <div className={cn("h-2.5 rounded", accent ? "bg-accent/70" : "bg-muted")} style={{ width: w }} />
  );
  if (screen === "Dashboard") {
    return (
      <>
        {bar("40%")}
        <div className="grid grid-cols-3 gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-2 rounded-md border border-border p-2.5">
              {bar("50%")}
              <div className="h-4 w-2/3 rounded bg-foreground/15" />
            </div>
          ))}
        </div>
        <div className="space-y-2 rounded-md border border-border p-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex gap-2">
              {bar("30%")}
              {bar("20%")}
              {bar("15%", i === 0)}
            </div>
          ))}
        </div>
      </>
    );
  }
  return (
    <div className="flex flex-col items-center gap-3 py-6">
      <div className="h-5 w-1/2 rounded bg-foreground/15" />
      {bar("70%")}
      {bar("55%")}
      <div className="mt-2 flex w-2/3 gap-2">
        <div className="h-8 flex-1 rounded-md border border-border" />
        <div className="h-8 w-20 rounded-md bg-accent/80" />
      </div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{screen}</p>
    </div>
  );
}

function FilesTab({ files, scan }: { files: FileView[]; scan: RunState["scan"] }) {
  if (files.length === 0) return <Empty>Files appear here as the agents write them.</Empty>;
  const sorted = [...files].sort((a, b) => a.path.localeCompare(b.path));
  const newest = Math.max(...files.map((f) => f.seq));
  const scanning = scan?.status === "running";

  return (
    <div className="relative">
      {scan && (
        <div
          className={cn(
            "flex items-center gap-2 border-b border-border px-4 py-2 text-xs",
            scan.status === "clean" ? "text-success" : scan.status === "findings" ? "text-danger" : "text-warning",
          )}
        >
          {scan.status === "clean" ? <Check className="size-3.5" /> : <RotateCw className="size-3.5 animate-spin" />}
          Secret scan · {scan.scanned} files · {scan.findings} findings
          {scan.status === "clean" && " · clean"}
        </div>
      )}
      <ul className="relative py-1 font-mono text-xs">
        {sorted.map((f, i) => {
          const passed = scan && (scan.status !== "running" || (i + 1) / sorted.length <= scan.scanned / scan.total);
          return (
            <motion.li
              key={f.path}
              layout
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              className={cn("flex items-center gap-2 px-4 py-1", f.seq === newest && "bg-accent-soft")}
            >
              <span className="size-1.5 shrink-0 rounded-full" style={{ background: toolColor(f.tool) }} title={TOOLS[f.tool].label} />
              <span className="min-w-0 flex-1 truncate">
                <span className="text-muted-foreground">{f.path.split("/").slice(0, -1).join("/")}/</span>
                {f.path.split("/").pop()}
              </span>
              <span className="text-success">+{f.additions}</span>
              {f.deletions > 0 && <span className="text-danger">−{f.deletions}</span>}
              {passed && <Check className="size-3 text-success" aria-label="Scanned" />}
            </motion.li>
          );
        })}
        {scanning && (
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 h-12 bg-gradient-to-b from-transparent via-warning/25 to-transparent"
            initial={{ top: "-10%" }}
            animate={{ top: "100%" }}
            transition={{ duration: 1.2, repeat: Infinity, ease: "linear" }}
          />
        )}
      </ul>
    </div>
  );
}

function DiffTab({ diffs }: { diffs: DiffView[] }) {
  const [index, setIndex] = React.useState<number | null>(null);
  if (diffs.length === 0) return <Empty>Code changes show up here as they land.</Empty>;
  const current = diffs[index ?? diffs.length - 1];
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-border px-4 py-2 text-xs">
        <span className="size-1.5 rounded-full" style={{ background: toolColor(current.tool) }} />
        <span className="min-w-0 flex-1 truncate font-mono">{current.path}</span>
        <span className="text-muted-foreground">{TOOLS[current.tool].label}</span>
        <select
          aria-label="Choose a diff"
          value={index ?? diffs.length - 1}
          onChange={(e) => {
            const v = Number(e.target.value);
            setIndex(v === diffs.length - 1 ? null : v);
          }}
          className="rounded border border-border bg-background px-1.5 py-0.5 text-[11px]"
        >
          {diffs.map((d, i) => (
            <option key={d.seq} value={i}>
              #{i + 1} {d.path.split("/").pop()}
            </option>
          ))}
        </select>
      </div>
      <MorphingDiff key={current.seq} hunk={current.hunk} />
    </div>
  );
}

/** Deleted lines dissolve in crimson; added lines type themselves in with a phosphor glow. */
function MorphingDiff({ hunk }: { hunk: DiffLine[] }) {
  const addOrder = hunk.filter((l) => l.kind === "add");
  return (
    <pre className="overflow-x-auto p-3 font-mono text-xs leading-6">
      {hunk.map((line, i) => {
        if (line.kind === "ctx") {
          return (
            <div key={i} className="px-2 text-muted-foreground">
              {"  "}
              {line.text}
            </div>
          );
        }
        if (line.kind === "del") {
          return (
            <motion.div
              key={i}
              initial={{ opacity: 1, height: "auto", filter: "blur(0px)" }}
              animate={{ opacity: 0, height: 0, filter: "blur(3px)" }}
              transition={{ delay: 0.9, duration: 0.6 }}
              className="overflow-hidden rounded bg-danger/15 px-2 text-danger line-through decoration-danger/60"
            >
              − {line.text}
            </motion.div>
          );
        }
        return <TypedLine key={i} text={line.text} delay={1.4 + addOrder.indexOf(line) * 0.35} />;
      })}
    </pre>
  );
}

function TypedLine({ text, delay }: { text: string; delay: number }) {
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    let i = 0;
    let timer: ReturnType<typeof setInterval>;
    const start = setTimeout(() => {
      timer = setInterval(() => {
        i += 2;
        setShown(Math.min(i, text.length));
        if (i >= text.length) clearInterval(timer);
      }, 18);
    }, delay * 1000);
    return () => {
      clearTimeout(start);
      clearInterval(timer);
    };
  }, [text, delay]);
  return (
    <div
      className="rounded bg-success/10 px-2 text-success"
      style={{ textShadow: shown > 0 && shown < text.length ? "0 0 8px var(--success)" : "0 0 4px rgb(52 211 153 / 0.35)" }}
    >
      + {text.slice(0, shown)}
      {shown < text.length && shown > 0 && <span className="animate-pulse">▍</span>}
    </div>
  );
}

function TerminalTab({ lines }: { lines: string[] }) {
  const ref = React.useRef<HTMLPreElement>(null);
  React.useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight });
  }, [lines.length]);
  if (lines.length === 0) return <Empty>Sandbox commands and their output stream here.</Empty>;
  return (
    <pre ref={ref} className="h-full min-h-80 overflow-y-auto bg-black p-4 font-mono text-xs leading-5 text-zinc-300">
      <AnimatePresence initial={false}>
        {lines.map((l, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className={cn(l.startsWith("$") && "text-accent", (l.startsWith("✗") || l.includes("Error")) && "text-danger", l.startsWith("✓") && "text-success")}
          >
            {l}
          </motion.div>
        ))}
      </AnimatePresence>
    </pre>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="px-6 py-16 text-center text-sm text-muted-foreground">{children}</p>;
}
