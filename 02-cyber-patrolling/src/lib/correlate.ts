import { BRAND_WATCHLIST, INTEL_DB } from "./intel";
import type { CorrelationHit, ExtractedIndicator, IntelStatus } from "./types";

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i += 1) dp[i][0] = i;
  for (let j = 0; j <= b.length; j += 1) dp[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[a.length][b.length];
}

function sld(domain: string): string {
  const parts = domain.split(".");
  if (parts.length >= 3 && parts[parts.length - 2] === "gov") return parts.slice(0, -3).join(".");
  return parts.slice(0, -1).join(".");
}

function tld(domain: string): string {
  const parts = domain.split(".");
  if (parts.length >= 3 && parts[parts.length - 2] === "gov") return parts.slice(-3).join(".");
  return parts.slice(-1)[0] ?? domain;
}

function lookalikeBasis(domain: string): { relatedTo: string; basis: string } | null {
  for (const brand of BRAND_WATCHLIST) {
    if (brand.official.includes(domain)) return null;
  }

  for (const entry of INTEL_DB.filter((item) => item.kind === "domain")) {
    if (entry.value === domain) continue;
    if (sld(entry.value) === sld(domain) && tld(entry.value) !== tld(domain)) {
      return {
        relatedTo: entry.value,
        basis: `TLD variant of ${entry.value} (${tld(entry.value)} → ${tld(domain)})`,
      };
    }
    const distance = levenshtein(entry.value, domain);
    if (distance > 0 && distance <= 2) {
      return {
        relatedTo: entry.value,
        basis: `Typographical variation of ${entry.value} (edit distance ${distance})`,
      };
    }
    if (sld(domain).includes(sld(entry.value)) || sld(entry.value).includes(sld(domain))) {
      if (Math.min(sld(domain).length, sld(entry.value).length) >= 6) {
        return {
          relatedTo: entry.value,
          basis: `Similar second-level label to ${entry.value}`,
        };
      }
    }
  }

  for (const brand of BRAND_WATCHLIST) {
    if (domain.includes(brand.brand) && !brand.official.includes(domain)) {
      return {
        relatedTo: brand.official[0],
        basis: `Look-alike / brand impersonation of ${brand.official[0]} (token "${brand.brand}")`,
      };
    }
  }
  return null;
}

export function correlateIndicator(indicator: ExtractedIndicator): CorrelationHit {
  const value = indicator.normalized.replace(/^www\./, "");
  const exact = INTEL_DB.find((entry) => entry.value === value || entry.value === indicator.normalized);
  if (exact) {
    return {
      indicatorId: indicator.id,
      value: indicator.normalized,
      type: indicator.type,
      status: exact.status,
      matchBasis: `Exact match in local intelligence database (${exact.source})`,
      intelSource: exact.source,
    };
  }

  if (indicator.type === "domain" || indicator.type === "url") {
    const domain = indicator.type === "domain" ? value : value.replace(/^https?:\/\//, "").split("/")[0];
    const lookalike = lookalikeBasis(domain);
    if (lookalike) {
      const related = INTEL_DB.find((entry) => entry.value === lookalike.relatedTo);
      const relatedStatus = related?.status;
      const status: IntelStatus =
        !relatedStatus || relatedStatus === "Whitelisted" ? "New" : relatedStatus;
      return {
        indicatorId: indicator.id,
        value: indicator.normalized,
        type: indicator.type,
        status,
        matchBasis: lookalike.basis,
        relatedTo: lookalike.relatedTo,
        intelSource: related?.source,
      };
    }
  }

  return {
    indicatorId: indicator.id,
    value: indicator.normalized,
    type: indicator.type,
    status: "New",
    matchBasis: "No match in local intelligence database",
  };
}

export function correlateAll(indicators: ExtractedIndicator[]): CorrelationHit[] {
  return indicators.map(correlateIndicator);
}

export function primaryStatus(hits: CorrelationHit[], domain: string): IntelStatus {
  const domainHits = hits.filter(
    (hit) => hit.value === domain || hit.value.includes(domain) || hit.relatedTo === domain,
  );
  const order: IntelStatus[] = [
    "Blacklisted",
    "Previously Actioned",
    "Under Monitoring",
    "Previously Reported",
    "Whitelisted",
    "New",
  ];
  for (const status of order) {
    if (domainHits.some((hit) => hit.status === status) || hits.some((hit) => hit.value === domain && hit.status === status)) {
      return status;
    }
  }
  const exact = hits.find((hit) => hit.value === domain);
  return exact?.status ?? "New";
}
