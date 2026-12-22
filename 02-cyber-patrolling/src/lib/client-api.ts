"use client";

import { buildGraph } from "./graph";
import { parseUpload, sampleBatch, sampleCsv } from "./intake";
import { buildNotice, triageCsv } from "./notice";
import { analysePayment } from "./payment";
import { runPatrol } from "./pipeline";
import { scoreRecord } from "./score";
import { appendAudit, getState, persistBrowserState, resetState } from "./store";
import type { FraudCategory, ScoringConfig } from "./types";

export const IS_STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

export function detailHref(kind: "queue" | "notices", id: string): string {
  const encoded = encodeURIComponent(id);
  return IS_STATIC_EXPORT ? `/${kind}/detail?id=${encoded}` : `/${kind}/${encoded}`;
}

export function triggerDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function safeDownloadName(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  return cleaned || fallback;
}

export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  if (!IS_STATIC_EXPORT) {
    return fetch(input, init);
  }

  const method = (init?.method ?? "GET").toUpperCase();
  const parsedUrl = new URL(input, "https://local.static");
  const path = parsedUrl.pathname;

  if (path === "/api/state" && method === "GET") {
    const state = getState();
    return jsonResponse({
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
            rejected: state.batch.rejected.map((r) => ({ rowNumber: r.rowNumber, reason: r.reason })),
            duplicates: state.batch.duplicates,
          }
        : null,
      indicatorCount: state.indicators.length,
      recordCount: state.records.length,
      patrolRunning: state.patrolRunning,
      patrolCompletedAt: state.patrolCompletedAt,
      pendingVerification: state.records.filter((r) => r.review.verification === "Pending").length,
      criticalCount: state.records.filter((r) => r.risk.riskLevel === "Critical").length,
      highCount: state.records.filter((r) => r.risk.riskLevel === "High").length,
      notices: state.notices.length,
      alerts: state.monitoring.reduce((sum, item) => sum + item.alerts.length, 0),
    });
  }

  if (path === "/api/queue" && method === "GET") {
    const records = [...getState().records].sort((a, b) => b.risk.riskScore - a.risk.riskScore);
    return jsonResponse({ records });
  }

  if (path.startsWith("/api/queue/") && method === "GET") {
    const id = decodeURIComponent(path.slice("/api/queue/".length));
    const state = getState();
    const record = state.records.find((item) => item.id === id);
    if (!record) return jsonResponse({ error: "Record not found." }, 404);
    const complaint = state.batch?.accepted.find((c) => c.complaintId === record.complaintId) ?? null;
    const notice = state.notices.find((n) => n.recordId === record.id) ?? null;
    return jsonResponse({ record, complaint, notice });
  }

  if (path === "/api/intake/sample" && method === "POST") {
    const state = getState();
    const batch = sampleBatch();
    state.batch = batch;
    state.records = [];
    state.indicators = [];
    state.patrolEvents = [];
    state.patrolCompletedAt = null;
    state.monitoring = [];
    state.notices = [];
    appendAudit("intake", "intake.sample", batch.id, `Loaded synthetic NCRP batch ${batch.filename} SHA-256 ${batch.fileSha256}`);
    return jsonResponse(batch);
  }

  if (path === "/api/intake/upload" && method === "POST") {
    try {
      const form = init?.body as FormData | undefined;
      const file = form?.get("file");
      if (!(file instanceof File)) return jsonResponse({ error: "No file uploaded." }, 400);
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
      return jsonResponse(batch);
    } catch (err) {
      return jsonResponse({ error: err instanceof Error ? err.message : "Upload failed." }, 400);
    }
  }

  if (path === "/api/patrol" && method === "GET") {
    const state = getState();
    return jsonResponse({
      running: state.patrolRunning,
      completedAt: state.patrolCompletedAt,
      events: state.patrolEvents,
      records: state.records.length,
    });
  }

  if (path === "/api/patrol" && method === "POST") {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (payload: unknown) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        };
        try {
          await runPatrol((event) => {
            persistBrowserState();
            send({ type: "event", event });
          });
          persistBrowserState();
          send({ type: "done", records: getState().records.length });
        } catch (err) {
          send({ type: "error", error: err instanceof Error ? err.message : "Patrol failed." });
        } finally {
          controller.close();
        }
      },
    });
    return new Response(stream, {
      headers: { "Content-Type": "text/event-stream" },
    });
  }

  if (path === "/api/graph" && method === "GET") {
    return jsonResponse(buildGraph(getState().records));
  }

  if (path === "/api/audit" && method === "GET") {
    return jsonResponse({ entries: [...getState().audit].reverse() });
  }

  if (path === "/api/monitoring" && method === "GET") {
    return jsonResponse({ targets: getState().monitoring });
  }

  if (path === "/api/monitoring" && method === "POST") {
    const body = JSON.parse(String(init?.body ?? "{}")) as { domain?: string };
    const state = getState();
    const target = state.monitoring.find((item) => item.domain === body.domain);
    if (!target) return jsonResponse({ error: "Domain is not on the watchlist." }, 404);
    target.checks += 1;
    target.lastCheckedAt = new Date().toISOString();
    const alerts = [];
    if (target.domain === "taskpay-checkout.shop" && target.checks === 2) {
      target.upiIds = ["rotated.mule@ybl"];
      alerts.push({
        id: `ALT-${target.domain}-upi`,
        at: target.lastCheckedAt,
        domain: target.domain,
        change: "Payment identifier changed from quickcash.help@ybl to rotated.mule@ybl.",
        severity: "critical" as const,
      });
    } else if (target.domain === "nse-wealthgrow.live" && target.checks === 2) {
      target.redirectTarget = "https://newdesk.wealthgrow-pay.live/upi";
      alerts.push({
        id: `ALT-${target.domain}-redir`,
        at: target.lastCheckedAt,
        domain: target.domain,
        change: "New redirect target observed: newdesk.wealthgrow-pay.live.",
        severity: "warning" as const,
      });
    } else if (target.domain === "earn-daily-tasks.xyz" && target.checks === 2) {
      target.status = "unavailable";
      alerts.push({
        id: `ALT-${target.domain}-down`,
        at: target.lastCheckedAt,
        domain: target.domain,
        change: "Site went down / became unavailable on re-check.",
        severity: "warning" as const,
      });
    } else {
      alerts.push({
        id: `ALT-${target.domain}-${target.checks}`,
        at: target.lastCheckedAt,
        domain: target.domain,
        change: "Re-check completed. No material change in IP, UPI, or redirect target.",
        severity: "info" as const,
      });
    }
    target.alerts.unshift(...alerts);
    appendAudit("monitor", "recheck", target.domain, alerts.map((i) => i.change).join(" "));
    return jsonResponse({ target });
  }

  if (path === "/api/verify" && method === "POST") {
    const body = JSON.parse(String(init?.body ?? "{}")) as {
      recordId?: string;
      decision?: "accept" | "reject" | "override" | "further" | "benign";
      category?: FraudCategory;
      confirmedFlagIds?: string[];
      remarks?: string;
      confirm?: boolean;
    };
    const state = getState();
    const record = state.records.find((item) => item.id === body.recordId);
    if (!record) return jsonResponse({ error: "Record not found." }, 404);
    if (!body.decision) return jsonResponse({ error: "Decision required." }, 400);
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
    record.review.verification = body.confirm ? (body.decision === "reject" ? "Rejected" : "Confirmed") : "Pending";
    if (record.review.verification !== "Confirmed") {
      record.noticeId = null;
      state.notices = state.notices.filter((n) => n.recordId !== record.id);
    }
    appendAudit("officer", "verify", record.id, `${body.decision}; verification ${record.review.verification}; remarks ${record.review.remarks || "none"}`);
    return jsonResponse({ record });
  }

  if (path === "/api/notice" && method === "POST") {
    const body = JSON.parse(String(init?.body ?? "{}")) as { recordId?: string };
    const state = getState();
    const record = state.records.find((item) => item.id === body.recordId);
    if (!record) return jsonResponse({ error: "Record not found." }, 404);
    if (record.review.verification !== "Confirmed") {
      return jsonResponse(
        { error: "Draft Section 79(3)(b) notice is locked until officer verification is confirmed." },
        423,
      );
    }
    const complaint = state.batch?.accepted.find((item) => item.complaintId === record.complaintId);
    const notice = buildNotice(record, complaint);
    state.notices = state.notices.filter((item) => item.recordId !== record.id);
    state.notices.push(notice);
    record.noticeId = notice.id;
    appendAudit("officer", "notice.draft", record.id, `${notice.reference} ${notice.id}`);
    return jsonResponse({ notice });
  }

  if (path === "/api/rules" && method === "GET") {
    return jsonResponse(getState().scoring);
  }

  if (path === "/api/rules" && method === "PUT") {
    const body = JSON.parse(String(init?.body ?? "{}")) as ScoringConfig;
    const state = getState();
    state.scoring = {
      rules: body.rules.map((r) => ({ ...r, weight: Math.max(0, Math.min(20, Number(r.weight) || 0)) })),
      paymentRules: body.paymentRules.map((r) => ({ ...r, weight: Math.max(0, Math.min(20, Number(r.weight) || 0)) })),
      thresholds: {
        medium: Number(body.thresholds.medium) || 25,
        high: Number(body.thresholds.high) || 50,
        critical: Number(body.thresholds.critical) || 75,
      },
    };
    const ipCount = new Map<string, number>();
    for (const r of state.records) ipCount.set(r.enrichment.ip, (ipCount.get(r.enrichment.ip) ?? 0) + 1);
    for (const r of state.records) {
      const complaint = state.batch?.accepted.find((c) => c.complaintId === r.complaintId);
      if (!complaint) continue;
      r.payment = analysePayment(r.domain, state.scoring);
      r.risk = scoreRecord({
        complaint,
        domain: r.domain,
        inspection: r.inspection,
        enrichment: r.enrichment,
        payment: r.payment,
        correlations: r.correlations,
        sharedInfra: (ipCount.get(r.enrichment.ip) ?? 0) > 1,
        scoring: state.scoring,
      });
    }
    appendAudit("admin", "rules.update", "scoring", "Rule weights or thresholds updated; scores recalculated");
    return jsonResponse({ scoring: state.scoring, records: state.records.length });
  }

  if (path === "/api/reset" && method === "POST") {
    return jsonResponse({ ok: true, audit: resetState().audit.length });
  }

  return jsonResponse({ error: `Unhandled static API route: ${method} ${path}` }, 404);
}

export function downloadDemoCsv(): void {
  triggerDownload(sampleCsv(), "ncrp-tn-upload-demo.csv", "text/csv; charset=utf-8");
}

export function downloadTriageCsv(): void {
  const state = getState();
  const csv = triageCsv(state.records);
  appendAudit("officer", "export.csv", "triage", `${state.records.length} records`);
  triggerDownload(csv, "kaval-triage-export.csv", "text/csv; charset=utf-8");
}

export function downloadNotice(id: string, format: "html" | "doc"): void {
  const state = getState();
  const notice = state.notices.find((n) => n.id === id || n.recordId === id);
  if (!notice) return;
  const filename = safeDownloadName(notice.id, "notice");
  if (format === "doc") {
    triggerDownload(notice.html, `${filename}.doc`, "application/msword");
  } else {
    triggerDownload(notice.html, `${filename}.html`, "text/html; charset=utf-8");
  }
}
