import { fixtureFor } from "./inspect";
import type {
  CorrelationHit,
  DomainIntel,
  InspectionResult,
  PaymentIntel,
  RiskLevel,
  RiskProfile,
  ScoringConfig,
} from "./types";
import { classifySite } from "./classify";
import type { Complaint } from "./types";

function levelFor(score: number, scoring: ScoringConfig): RiskLevel {
  if (score >= scoring.thresholds.critical) return "Critical";
  if (score >= scoring.thresholds.high) return "High";
  if (score >= scoring.thresholds.medium) return "Medium";
  return "Low";
}

export function scoreRecord(input: {
  complaint: Complaint;
  domain: string;
  inspection: InspectionResult;
  enrichment: DomainIntel;
  payment: PaymentIntel;
  correlations: CorrelationHit[];
  sharedInfra: boolean;
  scoring: ScoringConfig;
}): RiskProfile {
  const fixture = fixtureFor(input.domain);
  const status = input.correlations.find((hit) => hit.value === input.domain)?.status;
  const lookalike = input.correlations.some(
    (hit) =>
      (hit.value === input.domain || hit.value.includes(input.domain)) &&
      /look-alike|typo|tld variant|similar/i.test(hit.matchBasis),
  );
  const whitelisted = status === "Whitelisted";
  const classified = classifySite(input.complaint, input.domain, input.inspection, whitelisted);

  const triggered: Record<string, { on: boolean; applicable: boolean; explanation: string }> = {
    dom_recent: {
      on: input.enrichment.domainAgeDays > 0 && input.enrichment.domainAgeDays < 90,
      applicable: Boolean(fixture.createdOn),
      explanation: `Domain age ${input.enrichment.domainAgeDays || "unknown"} days.`,
    },
    dom_privacy: {
      on: fixture.privacyProtected,
      applicable: true,
      explanation: fixture.privacyProtected
        ? "Registrant identity is privacy-protected or unavailable."
        : "Registration contact is available.",
    },
    dom_infra_shift: {
      on: fixture.infraChurn,
      applicable: true,
      explanation: fixture.infraChurn
        ? "Infrastructure churn observed on nameserver, IP, or certificate."
        : "No recent infrastructure churn recorded.",
    },
    dom_malicious_host: {
      on: fixture.maliciousHost,
      applicable: Boolean(fixture.ip),
      explanation: fixture.maliciousHost
        ? `IP ${fixture.ip} / ${fixture.asn} is associated with known fraud hosting in the demo intel set.`
        : "Hosting is not linked to the malicious-infrastructure set.",
    },
    dom_shared_cluster: {
      on: input.sharedInfra,
      applicable: true,
      explanation: input.sharedInfra
        ? "Domain shares IP, nameserver, certificate, or UPI with other flagged indicators."
        : "No shared suspicious infrastructure in this batch.",
    },
    dom_lookalike: {
      on: lookalike,
      applicable: true,
      explanation: lookalike
        ? "Look-alike, typosquat, or TLD-variant characteristics detected."
        : "No look-alike pattern detected.",
    },
    dom_blacklist: {
      on: input.enrichment.blacklistVerdict === "Confirmed Blacklisted" || status === "Blacklisted",
      applicable: true,
      explanation: `Blacklist verdict: ${input.enrichment.blacklistVerdict}. Treated as an intelligence indicator only.`,
    },
    dom_tls: {
      on: fixture.tlsIssuer === "Let's Encrypt" && !whitelisted,
      applicable: fixture.tlsIssuer !== "None",
      explanation: `Certificate issuer ${fixture.tlsIssuer}; validity ${fixture.tlsValidFrom} to ${fixture.tlsValidTo}.`,
    },
    dom_dns_churn: {
      on: fixture.dnsChurn,
      applicable: true,
      explanation: fixture.dnsChurn ? "DNS/IP movement recorded." : "No DNS/IP churn recorded.",
    },
    web_misleading: {
      on: fixture.content.misleading,
      applicable: Boolean(input.inspection.snapshot) || fixture.content.misleading,
      explanation: fixture.content.misleading ? "Misleading claims present in complaint or capture." : "No misleading claim recorded.",
    },
    web_impersonation: {
      on: fixture.content.impersonation,
      applicable: true,
      explanation: fixture.content.impersonation
        ? `Page impersonates ${fixture.claimedBrand}.`
        : "No institutional impersonation recorded.",
    },
    web_unrealistic: {
      on: fixture.content.unrealistic,
      applicable: true,
      explanation: fixture.content.unrealistic ? "Unrealistic returns, jobs, or loan offers." : "No unrealistic offer recorded.",
    },
    web_urgency: {
      on: fixture.content.urgency,
      applicable: true,
      explanation: fixture.content.urgency ? "Urgent payment or account-freeze pressure." : "No urgency language recorded.",
    },
    web_sensitive: {
      on: fixture.content.sensitive,
      applicable: true,
      explanation: fixture.content.sensitive ? "Sensitive identifiers or credentials requested." : "No sensitive-data request recorded.",
    },
    web_fake_support: {
      on: fixture.content.fakeSupport,
      applicable: true,
      explanation: fixture.content.fakeSupport ? "Unofficial support channel advertised." : "No fake support channel recorded.",
    },
    web_login: {
      on: fixture.content.login && !whitelisted,
      applicable: true,
      explanation: fixture.content.login ? "Credential or login form observed." : "No credential form recorded.",
    },
    web_brand_mismatch: {
      on: fixture.content.brandMismatch,
      applicable: true,
      explanation: fixture.content.brandMismatch
        ? `Claimed brand ${fixture.claimedBrand} does not match domain ${input.domain}.`
        : "Brand and domain identity are consistent.",
    },
    web_redirect: {
      on: input.inspection.redirectChain.length > 1 || input.inspection.finalUrl !== input.inspection.originalUrl,
      applicable: input.inspection.redirectChain.length > 0,
      explanation:
        input.inspection.redirectChain.length > 1
          ? `Redirect chain ends at ${input.inspection.finalUrl}.`
          : "No suspicious redirect recorded.",
    },
    web_new_high_risk: {
      on:
        input.enrichment.domainAgeDays > 0 &&
        input.enrichment.domainAgeDays < 90 &&
        (fixture.content.login || input.payment.modes.length > 0 || fixture.content.impersonation),
      applicable: Boolean(fixture.createdOn),
      explanation: "Young domain combined with payment, login, or impersonation content.",
    },
    web_prior_content: {
      on: fixture.content.priorContentMatch,
      applicable: true,
      explanation: fixture.content.priorContentMatch
        ? "Content matches previously reported fraudulent websites."
        : "No prior content match.",
    },
    pay_anonymous: {
      on: input.payment.anonymous,
      applicable: input.payment.modes.length > 0,
      explanation: "Anonymous payment indicator from payment intelligence.",
    },
    pay_personal: {
      on: input.payment.flags.find((flag) => flag.id === "p02")?.triggered ?? false,
      applicable: input.payment.modes.length > 0,
      explanation: "Personal account/UPI used for commercial or institutional claims.",
    },
    pay_unrelated: {
      on: input.payment.flags.find((flag) => flag.id === "p03")?.triggered ?? false,
      applicable: input.payment.modes.length > 0,
      explanation: "Unrelated beneficiary indicated.",
    },
    pay_gateway: {
      on: input.payment.flags.find((flag) => flag.id === "p07")?.triggered ?? false,
      applicable: input.payment.modes.length > 0,
      explanation: "Suspicious or unidentified gateway.",
    },
    pay_illegal_gw: {
      on: input.payment.illegalGateway !== "No",
      applicable: input.payment.modes.length > 0,
      explanation: `Illegal/unauthorised gateway indicator: ${input.payment.illegalGateway}.`,
    },
    pay_domain_mismatch: {
      on:
        (input.payment.flags.find((flag) => flag.id === "p09")?.triggered ?? false) ||
        (input.payment.flags.find((flag) => flag.id === "p10")?.triggered ?? false),
      applicable: input.payment.modes.length > 0,
      explanation: "Payment or gateway domain mismatch.",
    },
    pay_crypto: {
      on: input.payment.flags.find((flag) => flag.id === "p11")?.triggered ?? false,
      applicable: input.payment.modes.length > 0,
      explanation: "Cryptocurrency-only payment.",
    },
    pay_gift: {
      on: input.payment.flags.find((flag) => flag.id === "p12")?.triggered ?? false,
      applicable: input.payment.modes.length > 0,
      explanation: "Gift-card or voucher payment request.",
    },
    pay_qr: {
      on:
        (input.payment.flags.find((flag) => flag.id === "p13")?.triggered ?? false) ||
        (input.payment.flags.find((flag) => flag.id === "p06")?.triggered ?? false),
      applicable: input.payment.modes.length > 0,
      explanation: "Suspicious QR or payment link.",
    },
    pay_multi: {
      on: input.payment.flags.find((flag) => flag.id === "p05")?.triggered ?? false,
      applicable: input.payment.modes.length > 0,
      explanation: "Multiple unexplained payment identifiers.",
    },
    intel_ncrp: {
      on: status === "Previously Reported" || status === "Under Monitoring" || status === "Previously Actioned",
      applicable: true,
      explanation: `Local status: ${status ?? "New"}.`,
    },
    intel_internal: {
      on: Boolean(status && status !== "New" && status !== "Whitelisted"),
      applicable: true,
      explanation: "Internal intelligence correlation result.",
    },
    intel_actioned: {
      on: status === "Previously Actioned",
      applicable: true,
      explanation: status === "Previously Actioned" ? "Previous blocking/takedown action recorded." : "No prior action recorded.",
    },
    intel_blacklist_assoc: {
      on: status === "Blacklisted" || input.correlations.some((hit) => hit.status === "Blacklisted"),
      applicable: true,
      explanation: "Association with a blacklisted domain or kit.",
    },
    intel_malicious_infra: {
      on: fixture.maliciousHost || input.sharedInfra,
      applicable: true,
      explanation: "Association with known or clustered malicious infrastructure.",
    },
    intel_similar: {
      on: lookalike,
      applicable: true,
      explanation: "Similarity to a known fraudulent or official website.",
    },
    intel_repeat_pay: {
      on: input.correlations.some((hit) => hit.type === "upi" && hit.status !== "New" && hit.status !== "Whitelisted"),
      applicable: input.payment.upiIds.length > 0,
      explanation: "Payment identifier previously reported or under monitoring.",
    },
  };

  const flags = input.scoring.rules.map((rule) => {
    const evaluation = triggered[rule.id] ?? {
      on: false,
      applicable: false,
      explanation: "Rule not evaluated.",
    };
    const applicable = rule.enabled && evaluation.applicable && !whitelisted;
    return {
      id: rule.id,
      name: rule.name,
      category: rule.category,
      applicable,
      triggered: applicable && evaluation.on,
      weight: rule.weight,
      explanation: whitelisted
        ? "Allow-listed domain; fraud rules are not applied as a final finding."
        : evaluation.explanation,
    };
  });

  const applicable = flags.filter((flag) => flag.applicable);
  const fired = flags.filter((flag) => flag.triggered);
  const weightedApplicable = applicable.reduce((sum, flag) => sum + flag.weight, 0);
  const weightedTriggered = fired.reduce((sum, flag) => sum + flag.weight, 0);
  const riskScore =
    whitelisted || weightedApplicable === 0
      ? whitelisted
        ? 4
        : 0
      : Math.round((weightedTriggered / weightedApplicable) * 100);

  const riskLevel = levelFor(riskScore, input.scoring);
  const actionRecommended =
    whitelisted
      ? "Monitor"
      : riskLevel === "Critical"
        ? "Notice"
        : riskLevel === "High"
          ? "Block"
          : riskLevel === "Medium"
            ? "Verify"
            : "Monitor";

  return {
    flags,
    triggeredCount: fired.length,
    applicableCount: applicable.length,
    weightedTriggered,
    weightedApplicable,
    riskScore,
    redFlagPercentage: riskScore,
    riskLevel,
    aiConfidence: classified.confidence,
    websiteType: classified.websiteType,
    fraudType: classified.fraudType,
    actionRecommended,
  };
}

export function rescoreAll(
  records: Array<{
    risk: RiskProfile;
    domain: string;
    inspection: InspectionResult;
    enrichment: DomainIntel;
    payment: PaymentIntel;
    correlations: CorrelationHit[];
    complaintId: string;
  }>,
  complaints: Complaint[],
  scoring: ScoringConfig,
  shared: Set<string>,
): void {
  for (const record of records) {
    const complaint = complaints.find((item) => item.complaintId === record.complaintId);
    if (!complaint) continue;
    record.risk = scoreRecord({
      complaint,
      domain: record.domain,
      inspection: record.inspection,
      enrichment: record.enrichment,
      payment: record.payment,
      correlations: record.correlations,
      sharedInfra: shared.has(record.domain),
      scoring,
    });
  }
}
