import { computeCallRankings } from "./analytics";
import { Citation, InvestigationCase } from "./types";

export interface TelecomDirectoryRow {
  phoneNumber: string;
  subscriberName: string;
  cafStatus: string;
  operator: string;
  imei: string;
  imsi: string;
  linkedAccounts: string;
  citation: Citation;
}

export interface TelecomLogRow {
  id: string;
  timestamp: string;
  direction: string;
  callingNumber: string;
  calledNumber: string;
  durationSec: number | null;
  towerOrLocation: string;
  ipAddress: string;
  citation: Citation;
}

export interface TelecomWorkbenchModel {
  kpis: {
    uniquePhones: number;
    cdrCount: number;
    incoming: number;
    outgoing: number;
    sms: number;
    dataSessions: number;
    uniqueImeis: number;
    uniqueImsis: number;
    uniqueTowers: number;
    uniqueIps: number;
  };
  rankings: ReturnType<typeof computeCallRankings>;
  directory: TelecomDirectoryRow[];
  logs: TelecomLogRow[];
}

function getFileHash(c: InvestigationCase, fileName: string): string {
  return c.files.find((f) => f.fileName === fileName)?.sha256 || "pending";
}

export function buildTelecomWorkbench(c: InvestigationCase): TelecomWorkbenchModel {
  const phones = new Set<string>();
  const imeis = new Set<string>();
  const imsis = new Set<string>();
  const towers = new Set<string>();
  const ips = new Set<string>();
  let incoming = 0;
  let outgoing = 0;
  let sms = 0;

  c.parsed.cdr.forEach((r) => {
    phones.add(r.callingNumber);
    phones.add(r.calledNumber);
    if (r.imei && r.imei !== "UNKNOWN") imeis.add(r.imei);
    if (r.imsi && r.imsi !== "UNKNOWN") imsis.add(r.imsi);
    if (r.cellId) towers.add(r.cellId);
    if (r.towerLocation) towers.add(r.towerLocation);
    if (r.callType === "VOICE_IN" || r.callType === "SMS_IN") incoming += 1;
    else outgoing += 1;
    if (r.callType === "SMS_IN" || r.callType === "SMS_OUT") sms += 1;
  });
  c.parsed.ipdr.forEach((r) => {
    phones.add(r.subscriberNumber);
    if (r.destIp) ips.add(r.destIp);
    if (r.sourceIp) ips.add(r.sourceIp);
  });
  c.parsed.caf.forEach((r) => {
    phones.add(r.mobileNumber);
    if (r.imeiAtActivation) imeis.add(r.imeiAtActivation);
  });

  const cafByPhone = new Map(c.parsed.caf.map((r) => [r.mobileNumber, r]));
  const directory: TelecomDirectoryRow[] = [...phones]
    .filter(Boolean)
    .sort()
    .map((phone) => {
      const caf = cafByPhone.get(phone);
      const cdr = c.parsed.cdr.find(
        (r) => r.callingNumber === phone || r.calledNumber === phone
      );
      const linked = c.parsed.bank
        .filter((b) => b.accountHolder && caf?.subscriberName && b.accountHolder.includes(caf.subscriberName.split(" ")[0]))
        .map((b) => b.accountNumber);
      const citation: Citation = caf
        ? {
            id: `cit-caf-${caf.fileId}-${caf.rowNumber}`,
            caseId: c.id,
            crimeNumber: c.crimeNumber,
            fileName: caf.fileName,
            rowNumber: caf.rowNumber,
            recordType: "CAF",
            excerpt: `${caf.mobileNumber} · ${caf.subscriberName} · ${caf.operator}`,
            fileSha256: getFileHash(c, caf.fileName),
          }
        : cdr
          ? {
              id: `cit-cdr-${cdr.fileId}-${cdr.rowNumber}`,
              caseId: c.id,
              crimeNumber: c.crimeNumber,
              fileName: cdr.fileName,
              rowNumber: cdr.rowNumber,
              recordType: "CDR",
              excerpt: `${cdr.callingNumber} → ${cdr.calledNumber} @ ${cdr.dateTime}`,
              fileSha256: getFileHash(c, cdr.fileName),
            }
          : {
              id: `cit-phone-${phone}`,
              caseId: c.id,
              crimeNumber: c.crimeNumber,
              fileName: c.files[0]?.fileName || "Not Available / Pending",
              rowNumber: 0,
              recordType: "CDR",
              excerpt: "Not Available / Pending",
              fileSha256: "pending",
            };
      return {
        phoneNumber: phone,
        subscriberName: caf?.subscriberName || "Not Available / Pending",
        cafStatus: caf ? "CAF on record" : "Pending CAF",
        operator: caf?.operator || "Not Available / Pending",
        imei: cdr?.imei || caf?.imeiAtActivation || "Not Available / Pending",
        imsi: cdr?.imsi || "Not Available / Pending",
        linkedAccounts: linked.length ? [...new Set(linked)].join(", ") : "Not Available / Pending",
        citation,
      };
    });

  const logs: TelecomLogRow[] = [
    ...c.parsed.cdr.map((r) => ({
      id: `cdr-${r.fileId}-${r.rowNumber}`,
      timestamp: r.dateTime,
      direction: r.callType,
      callingNumber: r.callingNumber,
      calledNumber: r.calledNumber,
      durationSec: r.durationSec,
      towerOrLocation: `${r.cellId} · ${r.towerLocation}`,
      ipAddress: "Not Available / Pending",
      citation: {
        id: `cit-cdr-${r.fileId}-${r.rowNumber}`,
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        fileName: r.fileName,
        rowNumber: r.rowNumber,
        recordType: "CDR" as const,
        excerpt: `${r.callingNumber} → ${r.calledNumber} (${r.callType}) @ ${r.dateTime}`,
        fileSha256: getFileHash(c, r.fileName),
      },
    })),
    ...c.parsed.ipdr.map((r) => ({
      id: `ipdr-${r.fileId}-${r.rowNumber}`,
      timestamp: r.sessionStart,
      direction: "DATA",
      callingNumber: r.subscriberNumber,
      calledNumber: `${r.destIp}:${r.destPort}`,
      durationSec: null,
      towerOrLocation: "Not Available / Pending",
      ipAddress: `${r.sourceIp} → ${r.destIp} (NAT ${r.publicNatIp})`,
      citation: {
        id: `cit-ipdr-${r.fileId}-${r.rowNumber}`,
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        fileName: r.fileName,
        rowNumber: r.rowNumber,
        recordType: "IPDR" as const,
        excerpt: `${r.subscriberNumber} → ${r.destIp}:${r.destPort}`,
        fileSha256: getFileHash(c, r.fileName),
      },
    })),
  ].sort((a, b) => a.timestamp.localeCompare(b.timestamp));

  return {
    kpis: {
      uniquePhones: phones.size,
      cdrCount: c.parsed.cdr.length,
      incoming,
      outgoing,
      sms,
      dataSessions: c.parsed.ipdr.length,
      uniqueImeis: imeis.size,
      uniqueImsis: imsis.size,
      uniqueTowers: towers.size,
      uniqueIps: ips.size,
    },
    rankings: computeCallRankings(c),
    directory,
    logs,
  };
}
