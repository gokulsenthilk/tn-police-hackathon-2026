import { correlateAll, primaryStatus } from "./correlate";
import { enrichDomain } from "./enrich";
import { extractFromComplaint, websiteTargets } from "./extract";
import { inspectDomain } from "./inspect";
import { analysePayment } from "./payment";
import { scoreRecord } from "./score";
import { appendAudit, getState } from "./store";
import type { PatrolEvent, TriageRecord } from "./types";

function event(
  agent: string,
  message: string,
  level: PatrolEvent["level"] = "info",
  extra?: Partial<PatrolEvent>,
): PatrolEvent {
  return {
    id: `EVT-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    at: new Date().toISOString(),
    agent,
    level,
    message,
    ...extra,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runPatrol(emit: (item: PatrolEvent) => void): Promise<void> {
  const state = getState();
  if (!state.batch) throw new Error("Load an NCRP batch before running the patrol.");
  if (state.patrolRunning) throw new Error("A patrol run is already in progress.");

  state.patrolRunning = true;
  state.patrolEvents = [];
  state.records = [];
  state.indicators = [];
  state.monitoring = [];
  state.notices = [];
  appendAudit("orchestrator", "patrol.start", state.batch.id, "Agentic patrol started");

  const push = (item: PatrolEvent) => {
    state.patrolEvents.push(item);
    emit(item);
  };

  try {
    push(event("Orchestrator", "Delegating daily NCRP batch to specialist agents."));
    await sleep(120);

    const indicators = state.batch.accepted.flatMap((complaint) => extractFromComplaint(complaint));
    state.indicators = indicators;
    for (const complaint of state.batch.accepted) {
      const count = indicators.filter((item) => item.complaintId === complaint.complaintId).length;
      push(
        event(
          "Extraction Agent",
          `Extracted ${count} indicators from ${complaint.complaintId} with source spans.`,
          "success",
          { complaintId: complaint.complaintId },
        ),
      );
      appendAudit("extraction-agent", "extract", complaint.complaintId, `${count} indicators`);
      await sleep(40);
    }

    const correlations = correlateAll(indicators);
    push(
      event(
        "Correlation Agent",
        `Correlated ${correlations.length} indicators against the local intelligence database.`,
        "success",
      ),
    );
    appendAudit("correlation-agent", "correlate", state.batch.id, `${correlations.length} hits`);
    await sleep(80);

    const targets = websiteTargets(indicators);
    const ipCount = new Map<string, number>();
    const nsCount = new Map<string, number>();
    const upiCount = new Map<string, number>();

    for (const target of targets) {
      const intel = enrichDomain(target.domain);
      if (intel.ip && intel.ip !== "Unresolved") ipCount.set(intel.ip, (ipCount.get(intel.ip) ?? 0) + 1);
      for (const ns of intel.nameservers) nsCount.set(ns, (nsCount.get(ns) ?? 0) + 1);
    }

    for (const target of targets) {
      const complaint = state.batch.accepted.find((item) => item.complaintId === target.complaintId);
      if (!complaint) continue;
      const recordIndicators = indicators.filter((item) => item.complaintId === target.complaintId);
      const recordCorrelations = correlations.filter((item) =>
        recordIndicators.some((indicator) => indicator.id === item.indicatorId),
      );

      const inspection = inspectDomain(target.domain, target.url);
      push(
        event(
          "Inspection Agent",
          inspection.failure
            ? `${target.domain}: capture failed (${inspection.failure.replace("_", " ")}). ${inspection.failureDetail}`
            : `${target.domain}: passive capture complete. SHA-256 ${inspection.evidenceHash.slice(0, 12)}…`,
          inspection.failure ? "warn" : "success",
          { complaintId: target.complaintId },
        ),
      );
      appendAudit("inspection-agent", "inspect", target.domain, inspection.evidenceHash);
      await sleep(50);

      const enrichment = enrichDomain(target.domain);
      push(
        event(
          "Enrichment Agent",
          `${target.domain}: registrar ${enrichment.registrar}; IP ${enrichment.ip}; blacklist ${enrichment.blacklistVerdict}.`,
          "info",
          { complaintId: target.complaintId },
        ),
      );
      appendAudit("enrichment-agent", "enrich", target.domain, enrichment.blacklistVerdict);
      await sleep(40);

      const payment = analysePayment(target.domain, state.scoring);
      for (const upi of payment.upiIds) upiCount.set(upi, (upiCount.get(upi) ?? 0) + 1);
      push(
        event(
          "Payment Intelligence Agent",
          `${target.domain}: modes ${payment.modes.join(", ") || "none"}; ${payment.redFlagCount} payment red flags; Payment Risk ${payment.paymentRiskPct}%.`,
          payment.redFlagCount > 0 ? "warn" : "info",
          { complaintId: target.complaintId },
        ),
      );
      appendAudit("payment-agent", "payment", target.domain, `${payment.paymentRiskPct}%`);
      await sleep(40);

      const sharedInfra =
        (enrichment.ip !== "Unresolved" && (ipCount.get(enrichment.ip) ?? 0) > 1) ||
        enrichment.nameservers.some((ns) => (nsCount.get(ns) ?? 0) > 1) ||
        payment.upiIds.some((upi) => (upiCount.get(upi) ?? 0) > 1);

      const risk = scoreRecord({
        complaint,
        domain: target.domain,
        inspection,
        enrichment,
        payment,
        correlations: recordCorrelations,
        sharedInfra,
        scoring: state.scoring,
      });

      const record: TriageRecord = {
        id: `TR-${target.complaintId}-${target.domain}`,
        complaintId: target.complaintId,
        url: target.url,
        domain: target.domain,
        indicators: recordIndicators,
        correlations: recordCorrelations,
        primaryStatus: primaryStatus(recordCorrelations, target.domain),
        inspection,
        enrichment,
        payment,
        risk,
        review: {
          verification: "Pending",
          decision: null,
          officerCategory: null,
          confirmedFlagIds: risk.flags.filter((flag) => flag.triggered).map((flag) => flag.id),
          remarks: "",
          reviewedAt: null,
          reviewer: "Unassigned",
        },
        noticeId: null,
      };
      state.records.push(record);
      push(
        event(
          "Scoring & Classification Agent",
          `${target.domain}: ${risk.fraudType}; risk ${risk.riskScore} (${risk.riskLevel}); ${risk.triggeredCount}/${risk.applicableCount} flags.`,
          risk.riskLevel === "Critical" || risk.riskLevel === "High" ? "warn" : "success",
          { complaintId: target.complaintId, recordId: record.id },
        ),
      );
      appendAudit("scoring-agent", "score", record.id, `${risk.riskScore}:${risk.riskLevel}`);
      await sleep(40);
    }

    state.monitoring = state.records
      .filter((record) => record.primaryStatus !== "Whitelisted")
      .map((record) => ({
        domain: record.domain,
        recordId: record.id,
        lastCheckedAt: record.inspection.capturedAt,
        status: record.inspection.failure ? record.inspection.failure : "reachable",
        ip: record.enrichment.ip,
        upiIds: record.payment.upiIds,
        redirectTarget: record.inspection.finalUrl,
        alerts: [],
        checks: 1,
      }));

    state.patrolCompletedAt = new Date().toISOString();
    push(
      event(
        "Orchestrator",
        `Patrol complete. ${state.records.length} websites queued for officer verification.`,
        "success",
      ),
    );
    appendAudit("orchestrator", "patrol.complete", state.batch.id, `${state.records.length} records`);
  } finally {
    state.patrolRunning = false;
  }
}
