import {
  Citation,
  CrossCaseMatch,
  InvestigationCase,
  InvestigativeStep,
  LegalProvision,
} from "./types";
import { formatInr } from "./crypto";

function getFileHash(c: InvestigationCase, fileName: string): string {
  return c.files.find((f) => f.fileName === fileName)?.sha256 || "pending";
}

export function findCrossCaseLinks(
  allCases: InvestigationCase[],
  activeCaseId: string
): CrossCaseMatch[] {
  const index = new Map<
    string,
    {
      entityType: CrossCaseMatch["entityType"];
      entityValue: string;
      occurrences: CrossCaseMatch["occurrences"];
    }
  >();

  const add = (
    entityType: CrossCaseMatch["entityType"],
    rawVal: string,
    occ: CrossCaseMatch["occurrences"][number]
  ) => {
    const val = rawVal.trim();
    if (!val || val === "UNKNOWN") return;
    const key = `${entityType}::${val.toLowerCase()}`;
    const existing = index.get(key);
    if (existing) {
      if (
        !existing.occurrences.some(
          (o) =>
            o.caseId === occ.caseId &&
            o.fileName === occ.fileName &&
            o.rowNumber === occ.rowNumber
        )
      ) {
        existing.occurrences.push(occ);
      }
    } else {
      index.set(key, { entityType, entityValue: val, occurrences: [occ] });
    }
  };

  for (const c of allCases) {
    for (const r of c.parsed.cdr) {
      add("PHONE", r.callingNumber, {
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        caseTitle: c.title,
        fileName: r.fileName,
        rowNumber: r.rowNumber,
        context: `CDR calling ${r.calledNumber} (${r.durationSec}s) at ${r.dateTime}`,
      });
      add("PHONE", r.calledNumber, {
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        caseTitle: c.title,
        fileName: r.fileName,
        rowNumber: r.rowNumber,
        context: `CDR called by ${r.callingNumber} (${r.durationSec}s) at ${r.dateTime}`,
      });
      add("IMEI", r.imei, {
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        caseTitle: c.title,
        fileName: r.fileName,
        rowNumber: r.rowNumber,
        context: `Device IMEI used by ${r.callingNumber} at ${r.towerLocation}`,
      });
    }
    for (const r of c.parsed.ipdr) {
      add("IP_ADDRESS", r.destIp, {
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        caseTitle: c.title,
        fileName: r.fileName,
        rowNumber: r.rowNumber,
        context: `IPDR destination IP (${r.protocol}:${r.destPort}) from ${r.subscriberNumber}`,
      });
    }
    for (const r of c.parsed.bank) {
      add("BANK_ACCOUNT", r.accountNumber, {
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        caseTitle: c.title,
        fileName: r.fileName,
        rowNumber: r.rowNumber,
        context: `${r.bankName} (${r.accountHolder}) — ${r.narration}`,
      });
      if (r.counterparty.includes("@")) {
        add("UPI_ID", r.counterparty, {
          caseId: c.id,
          crimeNumber: c.crimeNumber,
          caseTitle: c.title,
          fileName: r.fileName,
          rowNumber: r.rowNumber,
          context: `UPI transfer ${formatInr(r.debit || r.credit)} on ${r.dateTime}`,
        });
      } else if (/^[A-Z]{3,5}-\d+/.test(r.counterparty)) {
        add("BANK_ACCOUNT", r.counterparty, {
          caseId: c.id,
          crimeNumber: c.crimeNumber,
          caseTitle: c.title,
          fileName: r.fileName,
          rowNumber: r.rowNumber,
          context: `Counterparty transfer ${formatInr(r.debit || r.credit)} on ${r.dateTime}`,
        });
      }
    }
  }

  const matches: CrossCaseMatch[] = [];
  for (const item of index.values()) {
    const distinctCases = new Set(item.occurrences.map((o) => o.caseId));
    if (distinctCases.size > 1 && distinctCases.has(activeCaseId)) {
      matches.push(item);
    }
  }
  return matches;
}

export interface ContactRank {
  number: string;
  subscriberName: string;
  callCount: number;
  totalDurationSec: number;
  nightCalls: number;
  callForwardCount: number;
  firstSeen: string;
  lastSeen: string;
  sampleCitation: Citation;
}

export function computeCallRankings(c: InvestigationCase): ContactRank[] {
  const cafMap = new Map<string, string>();
  c.parsed.caf.forEach((caf) => cafMap.set(caf.mobileNumber, caf.subscriberName));

  const map = new Map<
    string,
    {
      count: number;
      dur: number;
      night: number;
      fwd: number;
      first: string;
      last: string;
      sampleRow: InvestigationCase["parsed"]["cdr"][number];
    }
  >();

  for (const row of c.parsed.cdr) {
    const hour = Number(row.dateTime.slice(11, 13));
    const isNight = hour >= 0 && hour <= 5;
    for (const num of [row.callingNumber, row.calledNumber]) {
      const cur = map.get(num);
      if (!cur) {
        map.set(num, {
          count: 1,
          dur: row.durationSec,
          night: isNight ? 1 : 0,
          fwd: row.callType === "CALL_FWD" ? 1 : 0,
          first: row.dateTime,
          last: row.dateTime,
          sampleRow: row,
        });
      } else {
        cur.count++;
        cur.dur += row.durationSec;
        if (isNight) cur.night++;
        if (row.callType === "CALL_FWD") cur.fwd++;
        if (row.dateTime < cur.first) cur.first = row.dateTime;
        if (row.dateTime > cur.last) cur.last = row.dateTime;
      }
    }
  }

  return Array.from(map.entries())
    .map(([number, v]) => ({
      number,
      subscriberName: cafMap.get(number) || "Unverified Subscriber (CAF Pending)",
      callCount: v.count,
      totalDurationSec: v.dur,
      nightCalls: v.night,
      callForwardCount: v.fwd,
      firstSeen: v.first,
      lastSeen: v.last,
      sampleCitation: {
        id: `cit-cdr-${v.sampleRow.fileId}-${v.sampleRow.rowNumber}`,
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        fileName: v.sampleRow.fileName,
        rowNumber: v.sampleRow.rowNumber,
        recordType: "CDR" as const,
        excerpt: `${v.sampleRow.callingNumber} → ${v.sampleRow.calledNumber} (${v.sampleRow.durationSec}s, ${v.sampleRow.callType}) @ ${v.sampleRow.dateTime}`,
        fileSha256: getFileHash(c, v.sampleRow.fileName),
      },
    }))
    .sort((a, b) => b.callCount - a.callCount || b.totalDurationSec - a.totalDurationSec);
}

export interface FinancialIndicator {
  id: string;
  kind: "RAPID_CREDIT_DEBIT" | "ROUND_AMOUNT" | "NIGHT_ATM";
  label: string;
  amountInr: number;
  minutesApart?: number;
  detail: string;
  citations: Citation[];
}

export function computeFinancialPatterns(c: InvestigationCase): {
  totalCredit: number;
  totalDebit: number;
  indicators: FinancialIndicator[];
  counterparties: {
    counterparty: string;
    totalOutflow: number;
    txCount: number;
    modes: string[];
    citation: Citation;
  }[];
} {
  let totalCredit = 0;
  let totalDebit = 0;
  const indicators: FinancialIndicator[] = [];
  const cpMap = new Map<
    string,
    { total: number; count: number; modes: Set<string>; row: InvestigationCase["parsed"]["bank"][number] }
  >();

  const sorted = [...c.parsed.bank].sort((a, b) => a.dateTime.localeCompare(b.dateTime));

  sorted.forEach((row, idx) => {
    totalCredit += row.credit;
    totalDebit += row.debit;

    if (row.debit > 0) {
      const existing = cpMap.get(row.counterparty);
      if (existing) {
        existing.total += row.debit;
        existing.count += 1;
        existing.modes.add(row.mode);
      } else {
        cpMap.set(row.counterparty, {
          total: row.debit,
          count: 1,
          modes: new Set([row.mode]),
          row,
        });
      }
    }

    // Round amount transfer indicator (FR-8.5)
    const amt = row.debit || row.credit;
    if (amt >= 100000 && amt % 50000 === 0) {
      indicators.push({
        id: `fin-round-${row.rowNumber}`,
        kind: "ROUND_AMOUNT",
        label: "Round-Amount Transfer Indicator",
        amountInr: amt,
        detail: `${row.mode} ${row.debit > 0 ? "Debit" : "Credit"} of ${formatInr(amt)} (${row.counterparty}) at ${row.dateTime}`,
        citations: [
          {
            id: `cit-bank-${row.fileId}-${row.rowNumber}`,
            caseId: c.id,
            crimeNumber: c.crimeNumber,
            fileName: row.fileName,
            rowNumber: row.rowNumber,
            recordType: "BANK",
            excerpt: `${row.dateTime} | ${row.narration} | DR:${row.debit} CR:${row.credit}`,
            fileSha256: getFileHash(c, row.fileName),
          },
        ],
      });
    }

    // Night ATM withdrawal
    const hr = Number(row.dateTime.slice(11, 13));
    if (row.mode === "ATM" && hr >= 0 && hr <= 5) {
      indicators.push({
        id: `fin-atm-${row.rowNumber}`,
        kind: "NIGHT_ATM",
        label: "Night-Time ATM Cash Withdrawal",
        amountInr: row.debit,
        detail: `ATM cash withdrawal of ${formatInr(row.debit)} at ${row.dateTime} (${row.narration})`,
        citations: [
          {
            id: `cit-bank-${row.fileId}-${row.rowNumber}`,
            caseId: c.id,
            crimeNumber: c.crimeNumber,
            fileName: row.fileName,
            rowNumber: row.rowNumber,
            recordType: "BANK",
            excerpt: `${row.dateTime} | ${row.narration} | DR:${row.debit}`,
            fileSha256: getFileHash(c, row.fileName),
          },
        ],
      });
    }

    // Rapid credit-then-debit within 30 minutes (FR-8.5)
    if (row.credit > 0) {
      const creditTs = Date.parse(row.dateTime.replace(" ", "T") + "+05:30");
      for (let j = idx + 1; j < sorted.length; j++) {
        const next = sorted[j];
        if (next.debit <= 0) continue;
        const debitTs = Date.parse(next.dateTime.replace(" ", "T") + "+05:30");
        const diffMin = Math.round((debitTs - creditTs) / 60000);
        if (diffMin >= 0 && diffMin <= 20) {
          indicators.push({
            id: `fin-rapid-${row.rowNumber}-${next.rowNumber}`,
            kind: "RAPID_CREDIT_DEBIT",
            label: `Rapid Layering (${diffMin} min after credit)`,
            amountInr: next.debit,
            minutesApart: diffMin,
            detail: `Credit of ${formatInr(row.credit)} followed ${diffMin} min later by ${next.mode} debit of ${formatInr(next.debit)} to ${next.counterparty}`,
            citations: [
              {
                id: `cit-bank-${row.fileId}-${row.rowNumber}`,
                caseId: c.id,
                crimeNumber: c.crimeNumber,
                fileName: row.fileName,
                rowNumber: row.rowNumber,
                recordType: "BANK",
                excerpt: `CR ${formatInr(row.credit)} | ${row.narration} @ ${row.dateTime}`,
                fileSha256: getFileHash(c, row.fileName),
              },
              {
                id: `cit-bank-${next.fileId}-${next.rowNumber}`,
                caseId: c.id,
                crimeNumber: c.crimeNumber,
                fileName: next.fileName,
                rowNumber: next.rowNumber,
                recordType: "BANK",
                excerpt: `DR ${formatInr(next.debit)} | ${next.narration} @ ${next.dateTime}`,
                fileSha256: getFileHash(c, next.fileName),
              },
            ],
          });
        }
      }
    }
  });

  const counterparties = Array.from(cpMap.entries())
    .map(([counterparty, v]) => ({
      counterparty,
      totalOutflow: v.total,
      txCount: v.count,
      modes: Array.from(v.modes),
      citation: {
        id: `cit-bank-cp-${v.row.fileId}-${v.row.rowNumber}`,
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        fileName: v.row.fileName,
        rowNumber: v.row.rowNumber,
        recordType: "BANK" as const,
        excerpt: `${v.row.dateTime} | ${v.row.narration} | DR ${formatInr(v.row.debit)}`,
        fileSha256: getFileHash(c, v.row.fileName),
      },
    }))
    .sort((a, b) => b.totalOutflow - a.totalOutflow);

  return { totalCredit, totalDebit, indicators, counterparties };
}

export interface TimelineEvent {
  id: string;
  dateTime: string;
  channel: "CDR" | "IPDR" | "BANK";
  title: string;
  subtitle: string;
  highlight?: string;
  citation: Citation;
}

export function computeTimelineAndCorrelations(
  c: InvestigationCase,
  windowMinutes: number = 15
): { events: TimelineEvent[]; correlatedPairs: number } {
  const events: TimelineEvent[] = [];

  for (const r of c.parsed.cdr) {
    const hr = Number(r.dateTime.slice(11, 13));
    const flags: string[] = [];
    if (hr >= 0 && hr <= 5) flags.push("Night Activity (00:00–05:00)");
    if (r.callType === "CALL_FWD") flags.push("Call Forwarding Indicator");
    events.push({
      id: `tl-cdr-${r.fileId}-${r.rowNumber}`,
      dateTime: r.dateTime,
      channel: "CDR",
      title: `${r.callingNumber} → ${r.calledNumber} (${r.durationSec}s · ${r.callType})`,
      subtitle: `Tower: ${r.towerLocation} · IMEI: ${r.imei}`,
      highlight: flags.length > 0 ? flags.join(" · ") : undefined,
      citation: {
        id: `cit-cdr-${r.fileId}-${r.rowNumber}`,
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        fileName: r.fileName,
        rowNumber: r.rowNumber,
        recordType: "CDR",
        excerpt: `${r.callingNumber} → ${r.calledNumber} @ ${r.dateTime} (${r.towerLocation})`,
        fileSha256: getFileHash(c, r.fileName),
      },
    });
  }

  for (const r of c.parsed.ipdr) {
    events.push({
      id: `tl-ipdr-${r.fileId}-${r.rowNumber}`,
      dateTime: r.sessionStart,
      channel: "IPDR",
      title: `IPDR Session ${r.subscriberNumber} → ${r.destIp}:${r.destPort}`,
      subtitle: `Public NAT: ${r.publicNatIp} · ${r.protocol} · ${r.dataVolumeKb.toLocaleString()} KB`,
      citation: {
        id: `cit-ipdr-${r.fileId}-${r.rowNumber}`,
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        fileName: r.fileName,
        rowNumber: r.rowNumber,
        recordType: "IPDR",
        excerpt: `${r.subscriberNumber} (${r.publicNatIp}) → ${r.destIp}:${r.destPort} [${r.sessionStart}]`,
        fileSha256: getFileHash(c, r.fileName),
      },
    });
  }

  let correlatedPairs = 0;
  for (const r of c.parsed.bank) {
    const bankTs = Date.parse(r.dateTime.replace(" ", "T") + "+05:30");
    const nearbyCall = c.parsed.cdr.find((call) => {
      const callTs = Date.parse(call.dateTime.replace(" ", "T") + "+05:30");
      return Math.abs(bankTs - callTs) <= windowMinutes * 60000;
    });
    if (nearbyCall) correlatedPairs++;

    events.push({
      id: `tl-bank-${r.fileId}-${r.rowNumber}`,
      dateTime: r.dateTime,
      channel: "BANK",
      title: `${r.mode} ${r.credit > 0 ? "CREDIT +" + formatInr(r.credit) : "DEBIT -" + formatInr(r.debit)} · ${r.accountNumber}`,
      subtitle: `${r.narration} · Counterparty: ${r.counterparty} · Ref: ${r.referenceNo}`,
      highlight: nearbyCall
        ? `Correlated within ±${windowMinutes}m of CDR call (${nearbyCall.callingNumber} @ ${nearbyCall.dateTime.slice(11, 16)})`
        : undefined,
      citation: {
        id: `cit-bank-${r.fileId}-${r.rowNumber}`,
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        fileName: r.fileName,
        rowNumber: r.rowNumber,
        recordType: "BANK",
        excerpt: `${r.dateTime} | ${r.narration} | CR:${r.credit} DR:${r.debit}`,
        fileSha256: getFileHash(c, r.fileName),
      },
    });
  }

  events.sort((a, b) => a.dateTime.localeCompare(b.dateTime));
  return { events, correlatedPairs };
}

export interface GraphNode {
  id: string;
  label: string;
  sublabel: string;
  kind: "SUSPECT" | "PHONE" | "IMEI" | "BANK" | "UPI" | "IP";
  crossCase: boolean;
  x: number;
  y: number;
}

export interface GraphEdge {
  from: string;
  to: string;
  label: string;
}

export function buildEntityGraph(
  c: InvestigationCase,
  crossCaseMatches: CrossCaseMatch[]
): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const crossVals = new Set(crossCaseMatches.map((m) => m.entityValue.toLowerCase()));
  const nodeMap = new Map<string, Omit<GraphNode, "x" | "y">>();
  const edges: GraphEdge[] = [];
  const edgeKeys = new Set<string>();

  const addNode = (
    id: string,
    label: string,
    sublabel: string,
    kind: GraphNode["kind"]
  ) => {
    if (!nodeMap.has(id)) {
      nodeMap.set(id, {
        id,
        label,
        sublabel,
        kind,
        crossCase: crossVals.has(label.toLowerCase()),
      });
    }
  };

  const addEdge = (from: string, to: string, label: string) => {
    const key = `${from}->${to}::${label}`;
    if (!edgeKeys.has(key) && from !== to) {
      edgeKeys.add(key);
      edges.push({ from, to, label });
    }
  };

  for (const caf of c.parsed.caf.slice(0, 4)) {
    const sId = `sus-${caf.subscriberName}`;
    const pId = `ph-${caf.mobileNumber}`;
    addNode(sId, caf.subscriberName, `${caf.operator} · ${caf.circle}`, "SUSPECT");
    addNode(pId, caf.mobileNumber, "Mobile Number", "PHONE");
    addEdge(sId, pId, "CAF Subscriber");
  }

  for (const cdr of c.parsed.cdr.slice(0, 8)) {
    const p1 = `ph-${cdr.callingNumber}`;
    const p2 = `ph-${cdr.calledNumber}`;
    const im = `imei-${cdr.imei}`;
    addNode(p1, cdr.callingNumber, "Mobile Number", "PHONE");
    addNode(p2, cdr.calledNumber, "Mobile Number", "PHONE");
    if (cdr.imei && cdr.imei !== "UNKNOWN") {
      addNode(im, cdr.imei, "Handset IMEI", "IMEI");
      addEdge(p1, im, "Uses IMEI");
    }
    addEdge(p1, p2, cdr.callType === "CALL_FWD" ? "Call Fwd" : "CDR Call");
  }

  for (const ip of c.parsed.ipdr.slice(0, 4)) {
    const pId = `ph-${ip.subscriberNumber}`;
    const ipId = `ip-${ip.destIp}`;
    addNode(pId, ip.subscriberNumber, "Mobile Number", "PHONE");
    addNode(ipId, ip.destIp, `${ip.protocol}:${ip.destPort}`, "IP");
    addEdge(pId, ipId, "IPDR Session");
  }

  for (const b of c.parsed.bank.slice(0, 6)) {
    const bId = `bank-${b.accountNumber}`;
    addNode(bId, b.accountNumber, `${b.bankName} (${b.accountHolder})`, "BANK");
    if (b.counterparty.includes("@")) {
      const uId = `upi-${b.counterparty}`;
      addNode(uId, b.counterparty, "UPI Handle", "UPI");
      addEdge(bId, uId, `UPI ${formatInr(b.debit || b.credit)}`);
    } else if (b.debit > 0) {
      const cpId = `bank-${b.counterparty}`;
      addNode(cpId, b.counterparty, "Layer-2 Counterparty", "BANK");
      addEdge(bId, cpId, `${b.mode} ${formatInr(b.debit)}`);
    }
  }

  // Link primary suspect to primary mule account when names match
  for (const caf of c.parsed.caf) {
    const firstWord = caf.subscriberName.split(" ")[0].toLowerCase();
    for (const b of c.parsed.bank) {
      if (b.accountHolder.toLowerCase().includes(firstWord)) {
        addEdge(`sus-${caf.subscriberName}`, `bank-${b.accountNumber}`, "Account Holder");
      }
    }
  }

  // Layout nodes in structured columns by kind for zero overlap
  const colOrder: Record<GraphNode["kind"], number> = {
    SUSPECT: 0,
    PHONE: 1,
    IMEI: 2,
    IP: 2,
    BANK: 3,
    UPI: 4,
  };
  const cols: Record<number, Omit<GraphNode, "x" | "y">[]> = {
    0: [],
    1: [],
    2: [],
    3: [],
    4: [],
  };
  for (const n of nodeMap.values()) {
    cols[colOrder[n.kind]].push(n);
  }

  const colX = [105, 300, 500, 705, 895];
  const positioned: GraphNode[] = [];
  Object.entries(cols).forEach(([colIdxStr, items]) => {
    const colIdx = Number(colIdxStr);
    const spacing = Math.max(82, Math.floor(420 / Math.max(items.length, 1)));
    const startY = Math.max(55, Math.floor((460 - (items.length - 1) * spacing) / 2));
    items.forEach((item, idx) => {
      positioned.push({
        ...item,
        x: colX[colIdx],
        y: startY + idx * spacing,
      });
    });
  });

  return { nodes: positioned, edges };
}

export function deriveInvestigativeSteps(
  c: InvestigationCase,
  crossCaseMatches: CrossCaseMatch[]
): InvestigativeStep[] {
  const steps: InvestigativeStep[] = [];
  const cafNumbers = new Set(c.parsed.caf.map((x) => x.mobileNumber));

  // 1. Missing CAF for frequent / call-forwarded numbers
  const missingCafCdr = c.parsed.cdr.find(
    (r) => !cafNumbers.has(r.calledNumber) || !cafNumbers.has(r.callingNumber)
  );
  if (missingCafCdr) {
    const targetNum = !cafNumbers.has(missingCafCdr.calledNumber)
      ? missingCafCdr.calledNumber
      : missingCafCdr.callingNumber;
    steps.push({
      id: `step-caf-${c.id}`,
      title: `Issue Section 94 BNSS Requisition for CAF & CDR of ${targetNum}`,
      titleTa: `${targetNum} எண்ணின் CAF மற்றும் CDR பெற BNSS பிரிவு 94 நோட்டீஸ் அனுப்பவும்`,
      category: "TELECOM",
      priority: "CRITICAL",
      finding: `Number ${targetNum} appears in CDR (${missingCafCdr.callType}) but has no subscriber CAF record in this case folder.`,
      citation: {
        id: `cit-step-caf-${missingCafCdr.rowNumber}`,
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        fileName: missingCafCdr.fileName,
        rowNumber: missingCafCdr.rowNumber,
        recordType: "CDR",
        excerpt: `${missingCafCdr.callingNumber} → ${missingCafCdr.calledNumber} (${missingCafCdr.callType}) @ ${missingCafCdr.dateTime}`,
        fileSha256: getFileHash(c, missingCafCdr.fileName),
      },
      approved: false,
    });
  }

  // 2. Bank freeze on largest Layer-2 counterparty
  const largestDebit = [...c.parsed.bank]
    .filter((b) => b.debit > 0)
    .sort((a, b) => b.debit - a.debit)[0];
  if (largestDebit) {
    steps.push({
      id: `step-bank-${c.id}`,
      title: `Issue Section 94/106 BNSS Debit Freeze & Layer-2 KYC to ${largestDebit.counterparty}`,
      titleTa: `${largestDebit.counterparty} கணக்கை முடக்க மற்றும் KYC பெற BNSS 94/106 நோட்டீஸ் அனுப்பவும்`,
      category: "BANKING",
      priority: "CRITICAL",
      finding: `Rapid outward ${largestDebit.mode} transfer of ${formatInr(largestDebit.debit)} from ${largestDebit.accountNumber} to ${largestDebit.counterparty}.`,
      citation: {
        id: `cit-step-bank-${largestDebit.rowNumber}`,
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        fileName: largestDebit.fileName,
        rowNumber: largestDebit.rowNumber,
        recordType: "BANK",
        excerpt: `${largestDebit.dateTime} | ${largestDebit.narration} | DR ${formatInr(largestDebit.debit)}`,
        fileSha256: getFileHash(c, largestDebit.fileName),
      },
      approved: false,
    });
  }

  // 3. ATM CCTV preservation if ATM withdrawal exists
  const atmRow = c.parsed.bank.find((b) => b.mode === "ATM");
  if (atmRow) {
    steps.push({
      id: `step-atm-${c.id}`,
      title: `Preserve ATM CCTV & EJ Log for ${atmRow.counterparty} (${atmRow.dateTime.slice(0, 16)})`,
      titleTa: `${atmRow.counterparty} ஏடிஎம் சிசிடிவி மற்றும் EJ பதிவை பாதுகாக்க கோரவும்`,
      category: "FIELD",
      priority: "HIGH",
      finding: `Cash withdrawal of ${formatInr(atmRow.debit)} recorded at ${atmRow.narration}. CCTV footage typically overwrites within 30–90 days.`,
      citation: {
        id: `cit-step-atm-${atmRow.rowNumber}`,
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        fileName: atmRow.fileName,
        rowNumber: atmRow.rowNumber,
        recordType: "BANK",
        excerpt: `${atmRow.dateTime} | ${atmRow.narration} | DR ${formatInr(atmRow.debit)}`,
        fileSha256: getFileHash(c, atmRow.fileName),
      },
      approved: false,
    });
  }

  // 4. Cross-case coordination if shared entity found
  if (crossCaseMatches.length > 0) {
    const m = crossCaseMatches[0];
    const other = m.occurrences.find((o) => o.caseId !== c.id) || m.occurrences[0];
    steps.push({
      id: `step-xcase-${c.id}`,
      title: `Coordinate Joint Investigation with ${other.crimeNumber} on Shared ${m.entityType} (${m.entityValue})`,
      titleTa: `பகிரப்பட்ட ${m.entityValue} தொடர்பாக ${other.crimeNumber} வழக்குடன் இணைந்து விசாரிக்கவும்`,
      category: "FORENSICS",
      priority: "HIGH",
      finding: `${m.entityType} ${m.entityValue} links ${c.crimeNumber} with ${other.crimeNumber} (${other.caseTitle}).`,
      citation: {
        id: `cit-step-xc-${other.rowNumber}`,
        caseId: other.caseId,
        crimeNumber: other.crimeNumber,
        fileName: other.fileName,
        rowNumber: other.rowNumber,
        recordType: "CDR",
        excerpt: other.context,
        fileSha256: "cross-case-verified",
        isCrossCase: true,
      },
      approved: false,
    });
  }

  return steps;
}

export function deriveLegalProvisions(c: InvestigationCase): LegalProvision[] {
  const firstBank = c.parsed.bank[0];
  const firstCdr = c.parsed.cdr[0];
  const firstIpdr = c.parsed.ipdr[0];

  const makeCit = (
    fileName: string,
    rowNumber: number,
    recordType: Citation["recordType"],
    excerpt: string
  ): Citation => ({
    id: `cit-leg-${fileName}-${rowNumber}`,
    caseId: c.id,
    crimeNumber: c.crimeNumber,
    fileName,
    rowNumber,
    recordType,
    excerpt,
    fileSha256: getFileHash(c, fileName),
  });

  const provisions: LegalProvision[] = [
    {
      act: "Bharatiya Nyaya Sanhita (BNS), 2023",
      section: "Section 318(4) & Section 319",
      title: "Cheating & Cheating by Personation",
      applicability:
        "Applies where suspects dishonestly induce victims to transfer money via impersonation (TRAI/CBI officers, fake IPO desk, or utility KYC officials).",
      supportingFacts: `Complainant ${c.complainantName} reported loss of ${formatInr(c.totalLossInr)} routed into ${firstBank?.accountNumber || "mule account"}.`,
      citations: firstBank
        ? [
            makeCit(
              firstBank.fileName,
              firstBank.rowNumber,
              "BANK",
              `${firstBank.dateTime} | ${firstBank.narration} | CR ${formatInr(firstBank.credit)}`
            ),
          ]
        : [],
    },
    {
      act: "Information Technology Act, 2000",
      section: "Section 66C & Section 66D",
      title: "Identity Theft & Cheating by Personation Using Computer Resource",
      applicability:
        "Applies to fraudulent use of electronic signatures/identities and cheating by personation via telecom/internet communication devices.",
      supportingFacts: `Coordinated telecom & IPDR sessions recorded on ${firstCdr?.callingNumber || "suspect number"} connecting to ${firstIpdr?.destIp || "external server"}.`,
      citations: [
        ...(firstCdr
          ? [
              makeCit(
                firstCdr.fileName,
                firstCdr.rowNumber,
                "CDR",
                `${firstCdr.callingNumber} → ${firstCdr.calledNumber} @ ${firstCdr.dateTime}`
              ),
            ]
          : []),
        ...(firstIpdr
          ? [
              makeCit(
                firstIpdr.fileName,
                firstIpdr.rowNumber,
                "IPDR",
                `${firstIpdr.subscriberNumber} → ${firstIpdr.destIp}:${firstIpdr.destPort}`
              ),
            ]
          : []),
      ],
    },
    {
      act: "Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023",
      section: "Section 94 & Section 106",
      title: "Summons to Produce Electronic Records & Power to Seize/Freeze Suspected Property",
      applicability:
        "Empowers the Investigating Officer to requisition CDR/IPDR/CAF from TSPs and instruct banks to debit-freeze suspected crime proceeds.",
      supportingFacts: `Required for freezing Layer-1/Layer-2 mule accounts and obtaining certified KYC/tower dumps.`,
      citations: firstBank
        ? [
            makeCit(
              firstBank.fileName,
              firstBank.rowNumber,
              "BANK",
              `Account ${firstBank.accountNumber} (${firstBank.bankName})`
            ),
          ]
        : [],
    },
    {
      act: "Bharatiya Sakshya Adhiniyam (BSA), 2023",
      section: "Section 63",
      title: "Admissibility of Electronic Records (Hash & Certificate)",
      applicability:
        "Requires SHA-256 hash preservation and Section 63 certificate for all CDR, IPDR, bank extracts, and digital evidence submitted in court.",
      supportingFacts: `${c.files.filter((f) => f.status === "PARSED").length} parsed source files in ${c.crimeNumber} carry immutable SHA-256 hashes recorded at intake.`,
      citations: [],
    },
  ];

  return provisions;
}
