/** "/Corvane" in the GitHub Pages copy, "" everywhere else (see next.config.ts). */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** The one workspace page the static copy has; the run's id rides in the query string instead of the path. */
export const STATIC_WORKSPACE = "run";

/** Where a run's workspace lives: /workspace/<id>, or /workspace/run?id=<id> in the static copy. */
export function workspaceHref(id: string) {
  return process.env.NEXT_PUBLIC_STATIC_EXPORT ? `/workspace/${STATIC_WORKSPACE}?id=${encodeURIComponent(id)}` : `/workspace/${id}`;
}
