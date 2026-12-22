import { rateLimit } from "@/lib/guard";
import { getState } from "@/lib/store";
import { withSession } from "@/lib/session";

export async function GET(request: Request) {
  return withSession(request, async () => {
  const limited = rateLimit("read", 180);
  if (limited) return limited;
  const state = getState();
  const records = [...state.records].sort((a, b) => b.risk.riskScore - a.risk.riskScore);
  return Response.json({ records });
  });
}
