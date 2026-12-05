import { runs } from "@/lib/engine/store";
import type { RunEvent } from "@/lib/events";

export const dynamic = "force-dynamic";

/**
 * Server-Sent Events stream of a run. Replays history (after Last-Event-ID on reconnect), then streams live.
 * The client closes the stream once it sees run.finished.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = runs.get(id);
  if (!run) return new Response("Run not found", { status: 404 });

  const after = Number(req.headers.get("last-event-id") ?? 0) || 0;
  const encoder = new TextEncoder();
  let cleanup = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const write = (chunk: string) => {
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };
      const send = (e: RunEvent) => write(`id: ${e.seq}\ndata: ${JSON.stringify(e)}\n\n`);

      write("retry: 2000\n\n");
      for (const e of run.events) if (e.seq > after) send(e);
      run.listeners.add(send);
      const ping = setInterval(() => write(": ping\n\n"), 15_000);

      cleanup = () => {
        run.listeners.delete(send);
        clearInterval(ping);
      };
      req.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
