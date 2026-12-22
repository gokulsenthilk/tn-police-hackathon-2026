import { buildGraph } from "@/lib/graph";
import { rateLimit } from "@/lib/guard";
import { getState } from "@/lib/store";
import { withSession } from "@/lib/session";

export async function GET(request: Request) {
  return withSession(request, async () => {
  const limited = rateLimit("read", 180);
  if (limited) return limited;
  return Response.json(buildGraph(getState().records));
  });
}
