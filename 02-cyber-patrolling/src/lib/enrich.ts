import { INTEL_DB } from "./intel";
import { fixtureFor } from "./inspect";
import type { BlacklistVerdict, DomainIntel } from "./types";

function ageDays(createdOn: string): number {
  if (!createdOn) return 0;
  const created = new Date(`${createdOn}T00:00:00+05:30`).getTime();
  const now = new Date("2026-12-21T00:00:00+05:30").getTime();
  return Math.max(0, Math.round((now - created) / 86_400_000));
}

export function enrichDomain(domain: string): DomainIntel {
  const fixture = fixtureFor(domain);
  const intel = INTEL_DB.find((entry) => entry.value === domain);
  const hits = [];
  let verdict: BlacklistVerdict = "Not Found";

  if (intel?.status === "Blacklisted") {
    hits.push({
      source: intel.source,
      listedAt: "2026-11-18T11:00:00+05:30",
      category: "Phishing / credential theft",
      confidence: "High",
      verdict: "Confirmed Blacklisted" as const,
    });
    verdict = "Confirmed Blacklisted";
  } else if (intel?.status === "Previously Actioned" || intel?.status === "Previously Reported") {
    hits.push({
      source: intel.source,
      listedAt: "2026-11-30T16:20:00+05:30",
      category: "Reported fraudulent website",
      confidence: "Medium",
      verdict: "Reported" as const,
    });
    verdict = "Reported";
  } else if (fixture.maliciousHost) {
    hits.push({
      source: "Internal suspected-infrastructure feed (demo)",
      listedAt: "2026-12-15T08:00:00+05:30",
      category: "Suspected fraud hosting",
      confidence: "Low",
      verdict: "Suspected" as const,
    });
    verdict = "Suspected";
  } else if (intel?.status === "Whitelisted") {
    verdict = "Not Found";
  } else if (!fixture.createdOn) {
    verdict = "Unknown";
  }

  return {
    domain,
    registrar: fixture.registrar,
    createdOn: fixture.createdOn || "Unavailable",
    expiresOn: fixture.expiresOn || "Unavailable",
    domainAgeDays: ageDays(fixture.createdOn),
    status: fixture.domainStatus,
    abuseEmail: fixture.abuseEmail,
    legalEmail: fixture.legalEmail,
    nameservers: fixture.nameservers,
    mx: fixture.mx,
    ip: fixture.ip || "Unresolved",
    hosting: fixture.hosting,
    asn: fixture.asn || "Unavailable",
    cdn: fixture.cdn,
    tlsIssuer: fixture.tlsIssuer,
    tlsValidFrom: fixture.tlsValidFrom || "Unavailable",
    tlsValidTo: fixture.tlsValidTo || "Unavailable",
    tlsSerial: fixture.tlsSerial || "Unavailable",
    blacklist: hits,
    blacklistVerdict: verdict,
  };
}
