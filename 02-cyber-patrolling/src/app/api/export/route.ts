import { rateLimit } from "@/lib/guard";
import { triageCsv } from "@/lib/notice";
import { appendAudit, getState } from "@/lib/store";
import { withSession } from "@/lib/session";

export async function GET(request: Request) {
  return withSession(request, async () => {
  const limited = rateLimit("write", 40);
  if (limited) return limited;
  const state = getState();
  const csv = triageCsv(state.records);
  appendAudit("officer", "export.csv", "triage", `${state.records.length} records`);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="kaval-triage-export.csv"',
    },
  });
  });
}
