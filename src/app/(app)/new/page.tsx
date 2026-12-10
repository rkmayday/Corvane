"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AppBanner, AppSection } from "@/components/app-banner";
import { PromptBar } from "@/components/site/prompt-bar";
import { startRun } from "@/data/runs";
import type { RunRequest } from "@/lib/run-request";
import { workspaceHref } from "@/lib/paths";

const NEXT = [
  ["01", "Plan", "Your goal becomes a spec, a data model and a map of small, checkable tasks."],
  ["02", "Route & talk", "Each task goes to the AI best at it; Corvane briefs them and reads every reply."],
  ["03", "Verify", "Builds, tests and browser checks on every change, until it all passes."],
] as const;

/**
 * New build: where every conversation with Corvane starts. The marketing site only introduces the product; the
 * prompt lives here, inside the app. Launching starts a run through the data seam and opens its workspace.
 */
export default function NewBuildPage() {
  const router = useRouter();
  const [launching, setLaunching] = React.useState(false);

  function launch(req: RunRequest) {
    setLaunching(true);
    const runId = startRun(req);
    router.push(workspaceHref(runId));
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:px-6">
      <AppBanner src="/arctic/aurora-alaska.jpg" kicker="New build" title="New build" line="Say what to *build*" position="50% 35%">
        Describe it in a sentence or two. Pick how Corvane may spend, set a cap if you like, and launch.
      </AppBanner>

      <div className="mx-auto max-w-3xl">
        <PromptBar onLaunch={launch} launching={launching} />
      </div>

      <AppSection n="→" title="What happens next" className="mt-20">
        <ol className="grid gap-8 md:grid-cols-3">
          {NEXT.map(([n, t, d]) => (
            <li key={n}>
              <span className="font-mono text-[11px] text-[#f3efe6]/40">{n}</span>
              <p className="mt-3 font-[family-name:var(--font-display)] text-2xl italic text-[#f3efe6]">{t}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-[#f3efe6]/70">{d}</p>
            </li>
          ))}
        </ol>
      </AppSection>
    </div>
  );
}
