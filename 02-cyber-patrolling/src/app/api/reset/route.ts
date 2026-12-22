import { rateLimit } from "@/lib/guard";
import { resetState } from "@/lib/store";
import { withSession } from "@/lib/session";

export async function POST(request: Request) {
  return withSession(request, async () => {
  const limited = rateLimit("write", 40);
  if (limited) return limited;
  return Response.json({ ok: true, audit: resetState().audit.length });
  });
}
