import * as React from "react";
import type { Metadata } from "next";
import { STATIC_WORKSPACE } from "@/lib/paths";
import { WorkspaceView } from "./workspace-view";

export const metadata: Metadata = { title: "Workspace" };

/** The static copy (GitHub Pages) can only ship pages known at build time: one workspace page, the run id in ?id=. */
export function generateStaticParams() {
  return [{ projectId: STATIC_WORKSPACE }];
}

export default async function WorkspacePage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  return (
    <React.Suspense>
      <WorkspaceView projectId={projectId} />
    </React.Suspense>
  );
}
