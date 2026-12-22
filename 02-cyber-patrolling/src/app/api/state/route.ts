import { rateLimit } from "@/lib/guard";
import { getState } from "@/lib/store";
import { withSession } from "@/lib/session";

export async function GET(request: Request) {
  return withSession(request, async () => {
  const limited = rateLimit("read", 180);
  if (limited) return limited;
  const state = getState();
  return Response.json({
    batch: state.batch
      ? {
          id: state.batch.id,
          filename: state.batch.filename,
          fileSha256: state.batch.fileSha256,
          ingestedAt: state.batch.ingestedAt,
          source: state.batch.source,
          acceptedCount: state.batch.accepted.length,
          rejectedCount: state.batch.rejected.length,
          duplicateCount: state.batch.duplicates.length,
          accepted: state.batch.accepted,
          rejected: state.batch.rejected.map((row) => ({
            rowNumber: row.rowNumber,
            reason: row.reason,
          })),
          duplicates: state.batch.duplicates,
        }
      : null,
    indicatorCount: state.indicators.length,
    recordCount: state.records.length,
    patrolRunning: state.patrolRunning,
    patrolCompletedAt: state.patrolCompletedAt,
    pendingVerification: state.records.filter((record) => record.review.verification === "Pending").length,
    criticalCount: state.records.filter((record) => record.risk.riskLevel === "Critical").length,
    highCount: state.records.filter((record) => record.risk.riskLevel === "High").length,
    notices: state.notices.length,
    alerts: state.monitoring.reduce((sum, item) => sum + item.alerts.length, 0),
  });
  });
}
