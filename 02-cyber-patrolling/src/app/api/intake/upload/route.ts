import { rateLimit } from "@/lib/guard";
import { parseUpload } from "@/lib/intake";
import { appendAudit, getState } from "@/lib/store";
import { withSession } from "@/lib/session";

export async function POST(request: Request) {
  return withSession(request, async () => {
  const limited = rateLimit("upload", 12);
  if (limited) return limited;
  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > 2.5 * 1024 * 1024) {
    return Response.json({ error: "File exceeds the 2 MB demo limit." }, { status: 400 });
  }
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return Response.json({ error: "No file uploaded." }, { status: 400 });
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const batch = parseUpload(file.name, bytes);
    const state = getState();
    state.batch = batch;
    state.records = [];
    state.indicators = [];
    state.patrolEvents = [];
    state.patrolCompletedAt = null;
    state.monitoring = [];
    state.notices = [];
    appendAudit(
      "intake",
      "intake.upload",
      batch.id,
      `Uploaded ${file.name} SHA-256 ${batch.fileSha256}; accepted ${batch.accepted.length}, rejected ${batch.rejected.length}, duplicates ${batch.duplicates.length}`,
    );
    return Response.json(batch);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Upload failed.";
    return Response.json({ error: message }, { status: 400 });
  }
  });
}
