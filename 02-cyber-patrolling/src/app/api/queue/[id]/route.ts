import { rateLimit } from "@/lib/guard";
import { getState } from "@/lib/store";
import { withSession } from "@/lib/session";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return withSession(request, async () => {
  const limited = rateLimit("read", 180);
  if (limited) return limited;
  const { id } = await context.params;
  if (!id || id.length > 200) return Response.json({ error: "Record not found." }, { status: 404 });
  const state = getState();
  const record = state.records.find((item) => item.id === decodeURIComponent(id));
  if (!record) return Response.json({ error: "Record not found." }, { status: 404 });
  const complaint = state.batch?.accepted.find((item) => item.complaintId === record.complaintId) ?? null;
  const notice = state.notices.find((item) => item.recordId === record.id) ?? null;
  return Response.json({ record, complaint, notice });
  });
}
