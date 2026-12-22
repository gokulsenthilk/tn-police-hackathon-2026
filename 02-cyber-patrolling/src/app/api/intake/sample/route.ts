import { rateLimit } from "@/lib/guard";
import { sampleBatch } from "@/lib/intake";
import { appendAudit, getState } from "@/lib/store";
import { withSession } from "@/lib/session";

export async function POST(request: Request) {
  return withSession(request, async () => {
  const limited = rateLimit("write", 40);
  if (limited) return limited;
  const state = getState();
  const batch = sampleBatch();
  state.batch = batch;
  state.records = [];
  state.indicators = [];
  state.patrolEvents = [];
  state.patrolCompletedAt = null;
  state.monitoring = [];
  state.notices = [];
  appendAudit(
    "intake",
    "intake.sample",
    batch.id,
    `Loaded synthetic NCRP batch ${batch.filename} SHA-256 ${batch.fileSha256}`,
  );
  return Response.json(batch);
  });
}
