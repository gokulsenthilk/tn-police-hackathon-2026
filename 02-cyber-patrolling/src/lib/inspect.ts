import { sha256 } from "./hash";
import { DOMAIN_FIXTURES, type DomainFixture } from "./sample-data";
import type { InspectionResult } from "./types";

const CAPTURED_AT = "2026-12-21T09:30:00+05:30";

export function fixtureFor(domain: string): DomainFixture {
  if (DOMAIN_FIXTURES[domain]) return DOMAIN_FIXTURES[domain];
  return {
    domain,
    url: `https://${domain}/`,
    httpStatus: 200,
    redirectChain: [{ url: `https://${domain}/`, status: 200 }],
    finalUrl: `https://${domain}/`,
    snapshot: {
      title: domain,
      headline: "Uncatalogued site captured from uploaded complaint",
      claims: ["Passive demo capture generated from complaint indicators"],
      elements: ["Landing page"],
      visibleText: `Uploaded indicator ${domain}`,
      brand: "Unknown",
      accent: "#334155",
    },
    registrar: "Unknown (demo enrichment)",
    createdOn: "2026-12-10",
    expiresOn: "2027-12-10",
    domainStatus: "ok",
    abuseEmail: "Unavailable",
    legalEmail: "Unavailable",
    nameservers: ["ns1.fraudcluster-dns.example", "ns2.fraudcluster-dns.example"],
    mx: [],
    ip: "185.22.14.99",
    hosting: "Offshore bulletproof VPS",
    asn: "AS209588",
    cdn: "None observed",
    tlsIssuer: "Let's Encrypt",
    tlsValidFrom: "2026-12-10",
    tlsValidTo: "2027-03-10",
    tlsSerial: "04:UP:LD:00:99",
    privacyProtected: true,
    infraChurn: false,
    dnsChurn: false,
    maliciousHost: true,
    payment: {
      modes: ["UPI"],
      gateway: "Not Identified",
      gatewayDomain: "",
      beneficiaryVisible: true,
      upiIds: ["intern.fee@ybl"],
      qrPayload: null,
      qrDecoded: null,
      personalAccount: true,
      unrelatedBeneficiary: true,
      anonymous: false,
      suspiciousGateway: false,
      illegalGateway: "No",
      cryptoOnly: false,
      giftCard: false,
      unidentifiedQr: false,
      inconsistentMethod: true,
      identifierChurn: false,
      embeddedInImage: false,
    },
    content: {
      misleading: true,
      impersonation: false,
      unrealistic: true,
      urgency: true,
      sensitive: false,
      fakeSupport: true,
      login: false,
      brandMismatch: true,
      priorContentMatch: false,
    },
    claimedBrand: "Unknown",
  };
}

export function inspectDomain(domain: string, url: string): InspectionResult {
  const fixture = fixtureFor(domain);
  const evidenceBody = {
    domain,
    url,
    finalUrl: fixture.finalUrl,
    status: fixture.httpStatus,
    failure: fixture.failure ?? null,
    redirectChain: fixture.redirectChain,
    snapshot: fixture.snapshot,
    capturedAt: CAPTURED_AT,
    mode: "passive-sandbox-simulation",
  };
  const evidenceHash = sha256(JSON.stringify(evidenceBody));
  return {
    originalUrl: url,
    finalUrl: fixture.finalUrl,
    redirectChain: fixture.redirectChain,
    httpStatus: fixture.httpStatus,
    capturedAt: CAPTURED_AT,
    evidenceHash,
    pageTitle: fixture.snapshot?.title ?? fixture.failureDetail ?? domain,
    snapshot: fixture.snapshot,
    failure: fixture.failure,
    failureDetail: fixture.failureDetail,
    evidenceAvailable: Boolean(fixture.snapshot) || Boolean(fixture.failure),
  };
}
