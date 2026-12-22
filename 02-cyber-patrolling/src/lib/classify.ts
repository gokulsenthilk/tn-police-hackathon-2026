import { fixtureFor } from "./inspect";
import type { Complaint, FraudCategory, InspectionResult } from "./types";

export function classifySite(
  complaint: Complaint,
  domain: string,
  inspection: InspectionResult,
  whitelisted: boolean,
): { websiteType: FraudCategory; fraudType: FraudCategory; confidence: number } {
  if (whitelisted) {
    return {
      websiteType: "Benign/legitimate website",
      fraudType: "Benign/legitimate website",
      confidence: 92,
    };
  }

  const fixture = fixtureFor(domain);
  const text = `${complaint.crimeAdditionalInfo} ${complaint.suspectDetails} ${complaint.category} ${domain} ${fixture.claimedBrand} ${inspection.snapshot?.visibleText ?? ""}`
    .toLowerCase()
    .replace(/\b[a-z0-9.\-_]+@[a-z]+\b/g, " ");

  const rules: Array<{ test: boolean; category: FraudCategory; confidence: number }> = [
    { test: /\b(crypto|usdt|wallet|vda)\b/.test(text), category: "Cryptocurrency/virtual-asset scam website", confidence: 86 },
    {
      test: /\b(kyc|otp|ipin|netbanking|login|password)\b/.test(text) && /\b(sbi|hdfc|yono|bank)\b/.test(text),
      category: "Phishing website",
      confidence: 90,
    },
    { test: /\b(tnesevai|esevai|tnpsc|tnega|government)\b/.test(text), category: "Fake government website", confidence: 88 },
    { test: /\b(nse|invest|trading|wealth|ipo|returns)\b/.test(text), category: "Fake investment/trading website", confidence: 87 },
    { test: /\b(loan|processing fee)\b/.test(text), category: "Fake loan website", confidence: 82 },
    { test: /\b(job|task|tasks|recruit|recruitment|intern|wfh)\b/.test(text), category: "Fake job/recruitment website", confidence: 85 },
    { test: /\b(qr|checkout|mule)\b/.test(text), category: "Fraudulent payment website", confidence: 80 },
    { test: /\b(sbi|hdfc|yono|bank)\b/.test(text), category: "Fake banking/financial website", confidence: 84 },
    { test: /customer.?care|support/.test(text), category: "Fake customer-care/support website", confidence: 74 },
  ];

  const hit = rules.find((rule) => rule.test);
  if (inspection.failure && !hit) {
    return {
      websiteType: "Suspicious website – category undetermined",
      fraudType: "Suspicious website – category undetermined",
      confidence: 58,
    };
  }
  if (!hit) {
    return {
      websiteType: "Scam/fraud landing page",
      fraudType: "Other cyber-fraud website",
      confidence: 62,
    };
  }
  return { websiteType: hit.category, fraudType: hit.category, confidence: hit.confidence };
}
