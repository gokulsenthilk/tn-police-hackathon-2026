import { rateLimit, readJsonBody, safeDownloadName } from "@/lib/guard";
import { buildNotice } from "@/lib/notice";
import { appendAudit, getState } from "@/lib/store";
import { withSession } from "@/lib/session";

export async function POST(request: Request) {
  return withSession(request, async () => {
  const limited = rateLimit("write", 40);
  if (limited) return limited;
  let body: { recordId?: string };
  try {
    body = await readJsonBody(request, 4096);
  } catch {
    return Response.json({ error: "Invalid notice request." }, { status: 400 });
  }
  const state = getState();
  const record = state.records.find((item) => item.id === body.recordId);
  if (!record) return Response.json({ error: "Record not found." }, { status: 404 });
  if (record.review.verification !== "Confirmed") {
    return Response.json(
      { error: "Draft Section 79(3)(b) notice is locked until officer verification is confirmed." },
      { status: 423 },
    );
  }
  const complaint = state.batch?.accepted.find((item) => item.complaintId === record.complaintId);
  const notice = buildNotice(record, complaint);
  state.notices = state.notices.filter((item) => item.recordId !== record.id);
  state.notices.push(notice);
  record.noticeId = notice.id;
  appendAudit("officer", "notice.draft", record.id, `${notice.reference} ${notice.id}`);
  return Response.json({ notice });
  });
}

export async function GET(request: Request) {
  return withSession(request, async () => {
  const limited = rateLimit("read", 180);
  if (limited) return limited;
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  const format = url.searchParams.get("format") ?? "html";
  if (!id || id.length > 200) return Response.json({ error: "Notice not found." }, { status: 404 });
  const state = getState();
  const notice = state.notices.find((item) => item.id === id || item.recordId === id);
  if (!notice) return Response.json({ error: "Notice not found." }, { status: 404 });
  const filename = safeDownloadName(notice.id, "notice");
  if (format === "doc") {
    return new Response(notice.html, {
      headers: {
        "Content-Type": "application/msword",
        "Content-Disposition": `attachment; filename="${filename}.doc"`,
      },
    });
  }
  return new Response(notice.html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}.html"`,
    },
  });
  });
}
