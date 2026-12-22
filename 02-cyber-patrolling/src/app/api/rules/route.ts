import { rateLimit, readJsonBody } from "@/lib/guard";
import { analysePayment } from "@/lib/payment";
import { scoreRecord } from "@/lib/score";
import { appendAudit, getState } from "@/lib/store";
import type { ScoringConfig } from "@/lib/types";
import { withSession } from "@/lib/session";

export async function GET(request: Request) {
  return withSession(request, async () => {
  const limited = rateLimit("read", 180);
  if (limited) return limited;
  return Response.json(getState().scoring);
  });
}

export async function PUT(request: Request) {
  return withSession(request, async () => {
  const limited = rateLimit("write", 40);
  if (limited) return limited;
  let body: ScoringConfig;
  try {
    body = await readJsonBody<ScoringConfig>(request, 64_000);
  } catch {
    return Response.json({ error: "Invalid scoring configuration." }, { status: 400 });
  }
  const state = getState();
  if (!body?.rules || !body.paymentRules || !body.thresholds) {
    return Response.json({ error: "Invalid scoring configuration." }, { status: 400 });
  }
  state.scoring = {
    rules: body.rules.map((rule) => ({
      ...rule,
      weight: Math.max(0, Math.min(20, Number(rule.weight) || 0)),
    })),
    paymentRules: body.paymentRules.map((rule) => ({
      ...rule,
      weight: Math.max(0, Math.min(20, Number(rule.weight) || 0)),
    })),
    thresholds: {
      medium: Number(body.thresholds.medium) || 25,
      high: Number(body.thresholds.high) || 50,
      critical: Number(body.thresholds.critical) || 75,
    },
  };

  const ipCount = new Map<string, number>();
  for (const record of state.records) {
    ipCount.set(record.enrichment.ip, (ipCount.get(record.enrichment.ip) ?? 0) + 1);
  }

  for (const record of state.records) {
    const complaint = state.batch?.accepted.find((item) => item.complaintId === record.complaintId);
    if (!complaint) continue;
    record.payment = analysePayment(record.domain, state.scoring);
    record.risk = scoreRecord({
      complaint,
      domain: record.domain,
      inspection: record.inspection,
      enrichment: record.enrichment,
      payment: record.payment,
      correlations: record.correlations,
      sharedInfra: (ipCount.get(record.enrichment.ip) ?? 0) > 1,
      scoring: state.scoring,
    });
  }

  appendAudit("admin", "rules.update", "scoring", "Rule weights or thresholds updated; scores recalculated");
  return Response.json({ scoring: state.scoring, records: state.records.length });
  });
}
