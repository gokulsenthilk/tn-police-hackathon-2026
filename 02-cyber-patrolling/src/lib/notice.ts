import type { Complaint, NoticeDraft, TriageRecord } from "./types";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildNotice(record: TriageRecord, complaint: Complaint | undefined): NoticeDraft {
  const category = record.review.officerCategory ?? record.risk.fraudType;
  const reference = `CCW/TN/79(3)(b)/${record.complaintId}/${record.domain}`;
  const createdAt = new Date().toISOString();
  const flags = record.risk.flags
    .filter((flag) => record.review.confirmedFlagIds.includes(flag.id) || flag.triggered)
    .map((flag) => `<li>${escapeHtml(flag.name)} — ${escapeHtml(flag.explanation)}</li>`)
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>DRAFT Section 79(3)(b) Notice — ${escapeHtml(record.domain)}</title>
  <style>
    body { font-family: Georgia, serif; color: #111; margin: 40px; position: relative; }
    .watermark { position: fixed; inset: 30% 10%; font-size: 92px; color: rgba(180,0,0,0.12); transform: rotate(-24deg); text-align: center; font-weight: 700; pointer-events: none; }
    h1 { font-size: 20px; margin-bottom: 4px; }
    .meta { color: #444; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    td, th { border: 1px solid #ccc; padding: 6px 8px; text-align: left; font-size: 13px; overflow-wrap: anywhere; word-break: break-word; }
    .draft { border: 2px solid #a00; color: #a00; display: inline-block; padding: 2px 8px; font-weight: 700; }
    @media (max-width: 640px) {
      body { margin: 16px; }
      .watermark { inset: 36% 4%; font-size: 48px; }
      h1 { font-size: 17px; line-height: 1.3; }
      .meta, p, li { font-size: 14px; line-height: 1.5; }
      table, tbody, tr, th, td { display: block; width: 100%; }
      tr { margin-bottom: 10px; border: 1px solid #ccc; }
      th, td { border: 0; padding: 6px 10px; }
      th { background: #f4f4f4; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; }
    }
    @media print {
      body { margin: 40px; }
      table, tbody, tr, th, td { display: revert; width: auto; }
      tr { margin: 0; border: 0; }
      th, td { border: 1px solid #ccc; padding: 6px 8px; background: transparent; font-size: 13px; text-transform: none; letter-spacing: 0; }
    }
  </style>
</head>
<body>
  <div class="watermark">DRAFT</div>
  <p class="draft">DRAFT — NOT FOR ISSUE</p>
  <h1>Office of the Cyber Crime Wing, Tamil Nadu Police</h1>
  <p class="meta">Draft notice under Section 79(3)(b) of the Information Technology Act, 2000</p>
  <p><strong>Reference:</strong> ${escapeHtml(reference)}<br/>
  <strong>Date:</strong> ${escapeHtml(createdAt)}<br/>
  <strong>Status:</strong> Draft for officer review. AI output is decision support only.</p>
  <p>To,<br/>The Designated Grievance / Nodal Officer<br/>Intermediary / Registrar / Hosting Provider</p>
  <p>Subject: Request for disabling access to unlawful information hosted at <strong>${escapeHtml(record.url)}</strong></p>
  <p>Madam / Sir,</p>
  <p>Under Section 79(3)(b) of the Information Technology Act, 2000, an intermediary is required to observe due diligence and, upon receiving actual knowledge, expeditiously disable access to unlawful information. This draft is generated only after mandatory human verification by a Cyber Patrolling Officer.</p>
  <table>
    <tr><th>Complaint ID</th><td>${escapeHtml(record.complaintId)}</td></tr>
    <tr><th>District</th><td>${escapeHtml(complaint?.district ?? "Tamil Nadu")}</td></tr>
    <tr><th>URL</th><td>${escapeHtml(record.url)}</td></tr>
    <tr><th>Final URL</th><td>${escapeHtml(record.inspection.finalUrl)}</td></tr>
    <tr><th>Domain</th><td>${escapeHtml(record.domain)}</td></tr>
    <tr><th>Officer-verified category</th><td>${escapeHtml(category)}</td></tr>
    <tr><th>AI recommendation</th><td>${escapeHtml(record.risk.fraudType)} (not conclusive)</td></tr>
    <tr><th>Risk score</th><td>${record.risk.riskScore} (${escapeHtml(record.risk.riskLevel)})</td></tr>
    <tr><th>Evidence SHA-256</th><td>${escapeHtml(record.inspection.evidenceHash)}</td></tr>
    <tr><th>Captured at</th><td>${escapeHtml(record.inspection.capturedAt)}</td></tr>
    <tr><th>Hosting / IP</th><td>${escapeHtml(record.enrichment.hosting)} / ${escapeHtml(record.enrichment.ip)}</td></tr>
    <tr><th>Payment identifiers</th><td>${escapeHtml(record.payment.upiIds.join(", ") || "None recorded")}</td></tr>
    <tr><th>Officer remarks</th><td>${escapeHtml(record.review.remarks || "None")}</td></tr>
  </table>
  <p>Supporting red flags confirmed or retained after verification:</p>
  <ul>${flags || "<li>None listed</li>"}</ul>
  <p>You are requested to preserve associated logs and disable public access to the identified URL/handle, subject to applicable law and your due-diligence obligations. This document is a <strong>draft</strong> and does not itself constitute a final blocking order.</p>
  <p>Cyber Patrolling Officer<br/>Cyber Crime Wing, Tamil Nadu Police</p>
</body>
</html>`;

  return {
    id: `NTC-${record.id}`,
    recordId: record.id,
    createdAt,
    html,
    reference,
  };
}

export function triageCsv(records: TriageRecord[]): string {
  const headers = [
    "Complaint ID",
    "URL",
    "Final URL",
    "Domain",
    "Website Type",
    "Fraud Type",
    "Blacklist Status",
    "Blacklist Source",
    "Domain Age",
    "Hosting/IP",
    "Payment Mode",
    "Payment Gateway",
    "Anonymous Transfer",
    "Suspicious Payment Indicator",
    "Payment Red Flags",
    "Website Red Flags",
    "Red-Flag Percentage",
    "Risk Level",
    "AI Confidence",
    "Evidence Available",
    "Human Verification",
    "Reviewer Remarks",
    "Action Recommended",
    "Date/Time",
  ];
  const lines = [headers.join(",")];
  for (const record of records) {
    const websiteFlags = record.risk.flags.filter((flag) => flag.triggered).map((flag) => flag.name).join("; ");
    const paymentFlags = record.payment.flags.filter((flag) => flag.triggered).map((flag) => flag.name).join("; ");
    const values = [
      record.complaintId,
      record.url,
      record.inspection.finalUrl,
      record.domain,
      record.risk.websiteType,
      record.review.officerCategory ?? record.risk.fraudType,
      record.enrichment.blacklistVerdict,
      record.enrichment.blacklist[0]?.source ?? "",
      String(record.enrichment.domainAgeDays),
      `${record.enrichment.hosting} / ${record.enrichment.ip}`,
      record.payment.modes.join("; "),
      record.payment.gateway,
      record.payment.anonymous ? "Yes" : "No",
      record.payment.suspicious ? "Yes" : "No",
      paymentFlags,
      websiteFlags,
      String(record.risk.redFlagPercentage),
      record.risk.riskLevel,
      String(record.risk.aiConfidence),
      record.inspection.evidenceAvailable ? "Yes" : "No",
      record.review.verification,
      record.review.remarks,
      record.risk.actionRecommended,
      record.inspection.capturedAt,
    ].map((value) => `"${String(value).replace(/"/g, '""')}"`);
    lines.push(values.join(","));
  }
  return lines.join("\n");
}
