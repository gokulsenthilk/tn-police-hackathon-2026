import { rateLimit } from "@/lib/guard";
import { runPatrol } from "@/lib/pipeline";
import { currentSessionId, runWithSessionId, withSession } from "@/lib/session";
import { getState } from "@/lib/store";

export async function GET(request: Request) {
  return withSession(request, () => {
    const limited = rateLimit("read", 180);
    if (limited) return limited;
    const state = getState();
    return Response.json({
      running: state.patrolRunning,
      completedAt: state.patrolCompletedAt,
      events: state.patrolEvents,
      records: state.records.length,
    });
  });
}

export async function POST(request: Request) {
  return withSession(request, () => {
    const limited = rateLimit("patrol", 6);
    if (limited) return limited;
    const sessionId = currentSessionId();
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        await runWithSessionId(sessionId, async () => {
          const send = (payload: unknown) => {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
          };
          try {
            await runPatrol((event) => send({ type: "event", event }));
            send({ type: "done", records: getState().records.length });
          } catch (error) {
            const message = error instanceof Error ? error.message : "Patrol failed.";
            send({ type: "error", error: message });
          } finally {
            controller.close();
          }
        });
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  });
}
