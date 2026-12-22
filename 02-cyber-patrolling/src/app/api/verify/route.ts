import { rateLimit, readJsonBody } from "@/lib/guard";
import { appendAudit, getState } from "@/lib/store";
import type { FraudCategory } from "@/lib/types";
import { withSession } from "@/lib/session";

export async function POST(request: Request) {
  return withSession(request, async () => {
  const limited = rateLimit("write", 40);
  if (limited) return limited;
  let body: {
    recordId?: string;
    decision?: "accept" | "reject" | "override" | "further" | "benign";
    category?: FraudCategory;
    confirmedFlagIds?: string[];
    remarks?: string;
    confirm?: boolean;
  };
  try {
    body = await readJsonBody(request);
  } catch {
    return Response.json({ error: "Invalid verification request." }, { status: 400 });
  }
  const state = getState();
  const record = state.records.find((item) => item.id === body.recordId);
  if (!record) return Response.json({ error: "Record not found." }, { status: 404 });
  if (!body.decision) return Response.json({ error: "Decision required." }, { status: 400 });

  record.review.decision = body.decision;
  record.review.remarks = (body.remarks ?? "").slice(0, 2000);
  record.review.confirmedFlagIds = body.confirmedFlagIds ?? record.review.confirmedFlagIds;
  record.review.reviewer = "Cyber Patrolling Officer";
  record.review.reviewedAt = new Date().toISOString();

  if (body.decision === "accept") record.review.officerCategory = record.risk.fraudType;
  if (body.decision === "override") record.review.officerCategory = body.category ?? record.risk.fraudType;
  if (body.decision === "further") record.review.officerCategory = "Requires Further Examination";
  if (body.decision === "benign") record.review.officerCategory = "Benign/legitimate website";
  if (body.decision === "reject") record.review.officerCategory = body.category ?? "Suspicious website – category undetermined";

  record.review.verification = body.confirm
    ? body.decision === "reject"
      ? "Rejected"
      : "Confirmed"
    : "Pending";

  if (record.review.verification !== "Confirmed") {
    record.noticeId = null;
    state.notices = state.notices.filter((notice) => notice.recordId !== record.id);
  }

  appendAudit(
    "officer",
    "verify",
    record.id,
    `${body.decision}; verification ${record.review.verification}; remarks ${record.review.remarks || "none"}`,
  );
  return Response.json({ record });
  });
}
