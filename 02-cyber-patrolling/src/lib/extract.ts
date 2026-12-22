import type { Complaint, ExtractedIndicator, IndicatorType } from "./types";

interface Pattern {
  type: IndicatorType;
  regex: RegExp;
  normalize: (value: string) => string;
}

const PATTERNS: Pattern[] = [
  {
    type: "url",
    regex: /https?:\/\/[^\s<>"']+/gi,
    normalize: (v) => v.replace(/[),.;]+$/, "").toLowerCase(),
  },
  {
    type: "whatsapp",
    regex: /(?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com\/send\?phone=)\/?\+?\d{10,15}/gi,
    normalize: (v) => v.toLowerCase(),
  },
  {
    type: "telegram",
    regex: /(?:https?:\/\/)?t\.me\/[A-Za-z0-9_]{4,}|(?:telegram|tg)\s*[:\-]?\s*@[A-Za-z0-9_]{4,}/gi,
    normalize: (v) => v.replace(/^telegram\s*/i, "").replace(/^@/, "").toLowerCase(),
  },
  {
    type: "instagram",
    regex: /(?:https?:\/\/)?(?:www\.)?instagram\.com\/[A-Za-z0-9._]+|instagram\s*@?[A-Za-z0-9._]{3,}/gi,
    normalize: (v) => v.toLowerCase(),
  },
  {
    type: "facebook",
    regex: /(?:https?:\/\/)?(?:www\.)?(?:facebook|fb)\.com\/[A-Za-z0-9.]+/gi,
    normalize: (v) => v.toLowerCase(),
  },
  {
    type: "email",
    regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    normalize: (v) => v.toLowerCase(),
  },
  {
    type: "upi",
    regex: /\b[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}\b/g,
    normalize: (v) => v.toLowerCase(),
  },
  {
    type: "phone",
    regex: /(?:\+91[\s-]?)?[6-9]\d{9}\b/g,
    normalize: (v) => v.replace(/\D/g, "").slice(-10),
  },
  {
    type: "handle",
    regex: /@[A-Za-z0-9._]{3,}/g,
    normalize: (v) => v.replace(/^@/, "").toLowerCase(),
  },
  {
    type: "domain",
    regex: /\b(?:[a-z0-9-]+\.)+(?:com|in|net|org|live|shop|xyz|top|club|biz|online|site|io|sbi|gov\.in)\b/gi,
    normalize: (v) => v.toLowerCase(),
  },
];

function domainFromUrl(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return null;
  }
}

export function extractFromComplaint(complaint: Complaint): ExtractedIndicator[] {
  const fields: Array<ExtractedIndicator["field"]> = [
    "crimeAdditionalInfo",
    "suspectDetails",
  ];
  const found: ExtractedIndicator[] = [];
  const seen = new Set<string>();

  for (const field of fields) {
    const text = complaint[field] ?? "";
    for (const pattern of PATTERNS) {
      pattern.regex.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = pattern.regex.exec(text))) {
        const raw = match[0];
        const spanStart = match.index;
        const spanEnd = match.index + raw.length;
        let type = pattern.type;
        const value = raw.replace(/[),.;]+$/, "");
        const normalized = pattern.normalize(value);

        if (type === "upi" && value.includes(".") && !value.includes("@")) continue;
        if (type === "email" && !/\.[a-z]{2,}$/i.test(value.split("@")[1] ?? "")) {
          type = "upi";
        }
        if (type === "upi" && /\.[a-z]{2,}$/i.test(value.split("@")[1] ?? "")) {
          type = "email";
        }
        if (type === "handle") {
          const prev = spanStart > 0 ? text[spanStart - 1] : "";
          if (/[A-Za-z0-9._-]/.test(prev)) continue;
          if (found.some((item) => item.spanStart === spanStart && item.field === field)) continue;
        }

        const key = `${complaint.complaintId}|${type}|${normalized}|${field}|${spanStart}`;
        if (seen.has(key)) continue;
        seen.add(key);

        found.push({
          id: `IND-${complaint.complaintId}-${found.length + 1}`,
          type,
          value,
          normalized,
          complaintId: complaint.complaintId,
          field,
          spanStart,
          spanEnd,
          spanText: text.slice(Math.max(0, spanStart - 24), Math.min(text.length, spanEnd + 24)),
        });

        if (type === "url") {
          const host = domainFromUrl(normalized.startsWith("http") ? normalized : value);
          if (host) {
            const dKey = `${complaint.complaintId}|domain|${host}|${field}|${spanStart}`;
            if (!seen.has(dKey)) {
              seen.add(dKey);
              found.push({
                id: `IND-${complaint.complaintId}-${found.length + 1}`,
                type: "domain",
                value: host,
                normalized: host,
                complaintId: complaint.complaintId,
                field,
                spanStart,
                spanEnd,
                spanText: text.slice(Math.max(0, spanStart - 24), Math.min(text.length, spanEnd + 24)),
              });
            }
          }
        }
      }
    }
  }

  return found;
}

export function websiteTargets(indicators: ExtractedIndicator[]): { url: string; domain: string; complaintId: string }[] {
  const out: { url: string; domain: string; complaintId: string }[] = [];
  const seen = new Set<string>();
  for (const indicator of indicators) {
    if (indicator.type !== "url" && indicator.type !== "domain") continue;
    const domain =
      indicator.type === "domain"
        ? indicator.normalized
        : domainFromUrl(indicator.normalized) ?? indicator.normalized;
    if (!domain || domain.includes("wa.me") || domain.includes("t.me") || domain.includes("instagram.com") || domain.includes("facebook.com")) {
      continue;
    }
    const key = `${indicator.complaintId}|${domain}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const urlIndicator = indicators.find(
      (item) =>
        item.complaintId === indicator.complaintId &&
        item.type === "url" &&
        item.normalized.includes(domain),
    );
    out.push({
      complaintId: indicator.complaintId,
      domain,
      url: urlIndicator?.value ?? `https://${domain}/`,
    });
  }
  return out;
}
