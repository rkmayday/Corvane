import { NextResponse } from "next/server";
import { runs } from "@/lib/engine/store";
import { toMarkdown } from "@/lib/log-format";

export const dynamic = "force-dynamic";

/** The run's execution log: ?format=json (default) or ?format=md (downloads as a file). */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = runs.get(id);
  if (!run) return NextResponse.json({ error: "Run not found" }, { status: 404 });

  const format = new URL(req.url).searchParams.get("format");
  if (format === "md") {
    return new Response(toMarkdown(run.events), {
      headers: {
        "content-type": "text/markdown; charset=utf-8",
        "content-disposition": `attachment; filename="corvane-run-${id.slice(0, 8)}.md"`,
      },
    });
  }
  return NextResponse.json({ id: run.id, goal: run.goal, events: run.events });
}
