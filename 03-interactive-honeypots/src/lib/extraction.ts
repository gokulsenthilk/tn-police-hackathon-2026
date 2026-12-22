import {
  CorrelationLink,
  ExtractedIndicator,
  FraudCategory,
  IndicatorType,
  PlatformType,
} from "./types";

interface RawMatch {
  type: IndicatorType;
  value: string;
  confidence: number;
}

const KNOWN_UPI_HANDLES = [
  "ybl", "okaxis", "okhdfcbank", "okicici", "oksbi", "paytm", "ibl", "axl",
  "upi", "apl", "barodampay", "icici", "hdfcbank", "sbi", "kotak", "indus",
  "federal", "pnb", "cnrb", "airtel", "jio", "freecharge", "ikwik"
];

const KNOWN_LOCATIONS = [
  "Chennai", "Coimbatore", "Madurai", "Trichy", "Salem", "Vellore", "Erode",
  "T. Nagar", "Anna Nagar", "Velachery", "Tambaram", "Bengaluru", "Hyderabad",
  "Mumbai", "Delhi", "Noida", "Surat", "Jaipur", "Kolkata", "Pune", "Dubai",
  "Singapore", "Cambodia"
];

export function extractIndicatorsFromText(params: {
  text: string;
  caseRef: string;
  conversationId?: string;
  sourceMessageId?: string;
  sourcePlatform: PlatformType;
  sourceAccount: string;
  extractedBy?: "Agent 3 (Intelligence Extraction)" | "Agent 2 (Adaptive E-Commerce)";
}): ExtractedIndicator[] {
  const {
    text,
    caseRef,
    conversationId,
    sourceMessageId,
    sourcePlatform,
    sourceAccount,
    extractedBy = "Agent 3 (Intelligence Extraction)",
  } = params;

  const matches: RawMatch[] = [];
  const seen = new Set<string>();

  const add = (type: IndicatorType, rawValue: string, confidence: number) => {
    const value = rawValue.trim().replace(/[.,;:!?)]+$/, "");
    const key = type + "::" + value.toLowerCase();
    if (!value || seen.has(key)) return;
    seen.add(key);
    matches.push({ type, value, confidence });
  };

  // 1. UPI QR payloads & UPI IDs
  const upiUriMatches = text.matchAll(/upi:\/\/pay\?[^\s"'<>]+/gi);
  for (const m of upiUriMatches) {
    add("qr_payload", m[0], 0.98);
    const pa = m[0].match(/pa=([^&\s]+)/i);
    if (pa?.[1]) add("upi", decodeURIComponent(pa[1]), 0.97);
  }

  const atTokenMatches = text.matchAll(/\b([a-zA-Z0-9._-]{2,40})@([a-zA-Z]{2,20}(?:\.[a-zA-Z]{2,10})?)\b/g);
  for (const m of atTokenMatches) {
    const full = m[0];
    const domain = m[2].toLowerCase();
    if (domain.includes(".")) {
      add("email", full.toLowerCase(), 0.94);
    } else if (KNOWN_UPI_HANDLES.includes(domain)) {
      add("upi", full.toLowerCase(), 0.96);
    }
  }

  // 2. Indian mobile numbers (+91 or 10-digit starting 6-9)
  const phoneMatches = text.matchAll(/(?:\+91[\s-]?)?\b([6-9]\d{9})\b/g);
  for (const m of phoneMatches) {
    add("phone", "+91-" + m[1], 0.95);
  }

  // 3. IFSC codes
  const ifscMatches = text.matchAll(/\b([A-Z]{4}0[A-Z0-9]{6})\b/g);
  for (const m of ifscMatches) {
    add("ifsc", m[1], 0.97);
  }

  // 4. Bank account numbers
  const bankContext = /\b(?:a\/c|acct|account|bank|neft|imps|rtgs|transfer|beneficiary)\b/i.test(text);
  const acctMatches = text.matchAll(/\b(\d{11,18})\b/g);
  for (const m of acctMatches) {
    if (bankContext || m[1].length >= 12) {
      add("bank_account", m[1], bankContext ? 0.92 : 0.78);
    }
  }

  // 5. Crypto wallet addresses (TRC20 / ERC20)
  const trcMatches = text.matchAll(/\b(T[1-9A-HJ-NP-Za-km-z]{33})\b/g);
  for (const m of trcMatches) add("crypto_wallet", m[1], 0.95);
  const ethMatches = text.matchAll(/\b(0x[a-fA-F0-9]{40})\b/g);
  for (const m of ethMatches) add("crypto_wallet", m[1], 0.95);

  // 6. URLs and domains
  const urlMatches = text.matchAll(/((?:https?:\/\/|www\.)[^\s"'<>]+|\/test-stores\/store-[ab])/gi);
  for (const m of urlMatches) {
    add("domain_url", m[1], 0.93);
  }
  const bareDomainMatches = text.matchAll(/\b([a-z0-9-]{3,}\.(?:in|com|shop|store|vip|xyz|online|co\.in))\b/gi);
  for (const m of bareDomainMatches) {
    const val = m[1].toLowerCase();
    if (!text.toLowerCase().includes("@" + val)) {
      add("domain_url", val, 0.85);
    }
  }

  // 7. Social handles (@username not part of email/UPI)
  const handleMatches = text.matchAll(/(?:^|[\s(])(@[a-zA-Z0-9_]{4,30})\b/g);
  for (const m of handleMatches) {
    add("handle", m[1], 0.9);
  }

  // 8. Claimed aliases / names
  const aliasPattern = /\b(?:my name is|i am|this is|call me|manager|executive|director|mr\.|ms\.)\s+([A-Z][a-z]{2,18}(?:\s+[A-Z][a-z]{2,18})?)/g;
  for (const m of text.matchAll(aliasPattern)) {
    const candidate = m[1].trim();
    if (!["The", "Our", "Your", "Please", "Today", "Sir", "Madam"].includes(candidate)) {
      add("alias", candidate, 0.82);
    }
  }

  // 9. Claimed locations
  for (const loc of KNOWN_LOCATIONS) {
    const rx = new RegExp("\\b" + loc.replace(".", "\\.") + "\\b", "i");
    if (rx.test(text)) {
      add("location", loc, 0.86);
    }
  }

  const now = new Date().toISOString();
  return matches.map((m, idx) => ({
    id: "ind-" + Date.now() + "-" + idx + "-" + Math.random().toString(36).slice(2, 6),
    caseRef,
    conversationId,
    sourceMessageId,
    sourceExcerpt: text.length > 180 ? text.slice(0, 177) + "..." : text,
    sourcePlatform,
    sourceAccount,
    type: m.type,
    value: m.value,
    confidence: m.confidence,
    extractedAt: now,
    extractedBy,
    verification: "Pending",
  }));
}

export function classifyModusOperandi(text: string): {
  category: FraudCategory;
  ttpTags: string[];
} {
  const lower = text.toLowerCase();
  const ttpTags: string[] = [];

  if (/urgent|only \d+ left|flash|expires|limited stock|today only|last slot/i.test(lower)) {
    ttpTags.push("Artificial Urgency / Scarcity");
  }
  if (/upi|gpay|phonepe|paytm|qr|neft|imps|advance|booking fee|processing fee|customs/i.test(lower)) {
    ttpTags.push("Advance-Fee / Direct UPI Mule Collection");
  }
  if (/whatsapp|telegram|shift to|message me on|dm/i.test(lower)) {
    ttpTags.push("Off-Platform Channel Migration");
  }
  if (/usdt|trc20|binance|crypto|trading|guaranteed|roi|profit|vip group/i.test(lower)) {
    ttpTags.push("Guaranteed-Return / Crypto Mule Funnel");
  }
  if (/prepaid task|youtube|like|subscribe|review|commission|rating/i.test(lower)) {
    ttpTags.push("Prepaid Task Escalation");
  }
  if (/refund|kyc|customer care|anydesk|teamviewer|otp/i.test(lower)) {
    ttpTags.push("Impersonation / Remote-Access Lure");
  }

  let category: FraudCategory = "Fraudulent E-Commerce";
  if (/trading|stock|nifty|crypto|usdt|roi|investment|profit/i.test(lower)) {
    category = "Online Investment & Trading Fraud";
  } else if (/task|review|like|commission|prepaid/i.test(lower)) {
    category = "Task-Based Scam";
  } else if (/job|hiring|recruitment|offer letter|hr fee/i.test(lower)) {
    category = "Fake Employment & Recruitment";
  } else if (/customer care|refund|kyc|helpline|support desk/i.test(lower)) {
    category = "Customer-Care Impersonation";
  } else if (/loan|instant approval|processing fee|cibil/i.test(lower)) {
    category = "Loan & Financial-Service Fraud";
  }

  return { category, ttpTags };
}

export function computeCrossPlatformCorrelations(
  indicators: ExtractedIndicator[],
  existingLinks: CorrelationLink[]
): CorrelationLink[] {
  const result = [...existingLinks];
  const existingKeys = new Set(
    existingLinks.map(
      (l) =>
        [l.sourceAccount, l.targetAccount].sort().join("::") +
        "::" +
        l.sharedIndicatorValue.toLowerCase()
    )
  );

  const correlatableTypes: IndicatorType[] = [
    "upi",
    "phone",
    "bank_account",
    "crypto_wallet",
    "email",
    "domain_url",
    "handle",
  ];

  const byValue = new Map<string, ExtractedIndicator[]>();
  for (const ind of indicators) {
    if (!correlatableTypes.includes(ind.type)) continue;
    const norm = ind.value.toLowerCase();
    const arr = byValue.get(norm) ?? [];
    arr.push(ind);
    byValue.set(norm, arr);
  }

  for (const [, group] of byValue.entries()) {
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        if (a.sourceAccount === b.sourceAccount && a.sourcePlatform === b.sourcePlatform) continue;
        const pairKey =
          [a.sourceAccount, b.sourceAccount].sort().join("::") +
          "::" +
          a.value.toLowerCase();
        if (existingKeys.has(pairKey)) continue;
        existingKeys.add(pairKey);

        result.push({
          id: "corr-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
          sourceAccount: a.sourceAccount,
          sourcePlatform: a.sourcePlatform,
          targetAccount: b.sourceAccount,
          targetPlatform: b.sourcePlatform,
          sharedIndicatorType: a.type,
          sharedIndicatorValue: a.value,
          confidence: a.type === "upi" || a.type === "bank_account" || a.type === "phone" ? 0.94 : 0.84,
          rationale:
            "Shared " +
            a.type.toUpperCase() +
            " identifier (" +
            a.value +
            ") observed across " +
            a.sourcePlatform +
            " (" +
            a.sourceAccount +
            ") and " +
            b.sourcePlatform +
            " (" +
            b.sourceAccount +
            "). Requires investigator verification — shared indicator alone does not prove single-operator identity.",
          verification: "Pending",
        });
      }
    }
  }

  return result;
}
