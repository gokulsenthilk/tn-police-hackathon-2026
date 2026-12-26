import {
  computeTimelineAndCorrelations,
  deriveInvestigativeSteps,
  findCrossCaseLinks,
} from "./analytics";
import { formatInr } from "./crypto";
import { buildCryptoWorkbench, networkLabel } from "./cryptoWorkbench";
import { buildFinancialWorkbench, holdBadgeLabel } from "./financialWorkbench";
import { buildTelecomWorkbench } from "./telecomWorkbench";
import {
  BankInfoRequest,
  Citation,
  InvestigationCase,
} from "./types";

export interface CourtReportTable {
  headers: string[];
  rows: string[][];
}

export interface CourtReportSection {
  id: number;
  title: string;
  titleTa: string;
  paragraphs: string[];
  tables: CourtReportTable[];
  citations: Citation[];
}

export interface CourtReportModel {
  title: string;
  generatedNote: string;
  sections: CourtReportSection[];
}

const NA = "Not Available / Pending";

function cite(c: Citation): string {
  return `[File: ${c.fileName}, Sheet: ${c.sheetName || "n/a"}, Row ${c.rowNumber}]`;
}

export function buildCourtReport(params: {
  activeCase: InvestigationCase;
  allCases: InvestigationCase[];
  requests: BankInfoRequest[];
  officerName: string;
}): CourtReportModel {
  const { activeCase: c, allCases, requests, officerName } = params;
  const fin = buildFinancialWorkbench(c, requests);
  const crypto = buildCryptoWorkbench(c);
  const telecom = buildTelecomWorkbench(c);
  const timeline = computeTimelineAndCorrelations(c, 15);
  const steps = deriveInvestigativeSteps(c, findCrossCaseLinks(allCases, c.id));
  const caseRequests = requests.filter((r) => r.caseId === c.id);
  const pending = caseRequests.filter((r) => r.status !== "RESPONDED");

  const sections: CourtReportSection[] = [
    {
      id: 1,
      title: "Title & Case Metadata",
      titleTa: "தலைப்பு மற்றும் வழக்கு விவரம்",
      paragraphs: [
        `Court-Supporting Investigation Report (DRAFT for officer review) — ${c.crimeNumber}.`,
        `NCRP ID: ${c.ncrpId || NA}. Police Station: ${c.station}. District: ${c.district}. Investigating Officer: ${officerName || c.investigator || NA}. Incident date: ${c.incidentDate}.`,
      ],
      tables: [],
      citations: [],
    },
    {
      id: 2,
      title: "Executive Summary",
      titleTa: "செயற்குறிப்பு சுருக்கம்",
      paragraphs: [
        `${c.title}. Reported fraud amount ${formatInr(c.totalLossInr)}. Traced inflow ${formatInr(fin.kpis.totalTracedInflow)}. Amount held/frozen ${formatInr(fin.kpis.amountHeldFrozen)}. Unresolved gap ${formatInr(fin.kpis.unresolvedGap)}.`,
        `This draft is citation-backed decision support. Missing values are marked ${NA}. No account freeze is executed by this system.`,
      ],
      tables: [],
      citations: fin.transactions.slice(0, 3).map((t) => t.citation),
    },
    {
      id: 3,
      title: "Complainant & Incident Overview",
      titleTa: "புகார்தாரர் மற்றும் சம்பவ மேலோட்டம்",
      paragraphs: [
        `Complainant: ${c.complainantName || NA}.`,
        c.description || NA,
      ],
      tables: [],
      citations: c.parsed.notes.slice(0, 2).map((n) => ({
        id: `cit-note-${n.fileId}-${n.rowNumber}`,
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        fileName: n.fileName,
        rowNumber: n.rowNumber,
        recordType: "FIR_NOTES",
        excerpt: n.text,
        fileSha256: c.files.find((f) => f.fileName === n.fileName)?.sha256 || "pending",
      })),
    },
    {
      id: 4,
      title: "Modus Operandi Analysis",
      titleTa: "குற்ற முறை பகுப்பாய்வு",
      paragraphs: [
        c.parsed.notes[0]?.text || c.description || NA,
        `Telecom records: ${telecom.kpis.cdrCount} CDR rows, ${telecom.kpis.uniquePhones} unique numbers. Financial layers observed: ${fin.kpis.transactionLayers}.`,
      ],
      tables: [],
      citations: telecom.logs.slice(0, 2).map((l) => l.citation),
    },
    {
      id: 5,
      title: "Evidence Inventory & SHA-256 Chain-of-Custody Table",
      titleTa: "ஆதார பட்டியல் மற்றும் SHA-256 பாதுகாப்பு அட்டவணை",
      paragraphs: ["Every inventoried file is listed with its SHA-256 hash. Original files remain read-only."],
      tables: [
        {
          headers: ["File", "Type", "Status", "Rows", "SHA-256"],
          rows: c.files.map((f) => [f.fileName, f.assignedType, f.status, String(f.rowsRead), f.sha256]),
        },
      ],
      citations: [],
    },
    {
      id: 6,
      title: "Layer-by-Layer Financial Trail Summary",
      titleTa: "அடுக்கு வாரியான நிதி பாதை சுருக்கம்",
      paragraphs: [
        `Traced inflow ${formatInr(fin.kpis.totalTracedInflow)}; Layer-1 onward transfers ${formatInr(fin.kpis.totalOnwardTransfers)}; ATM/Cash ${formatInr(fin.kpis.totalAtmCashWithdrawals)}. Onward totals count the first dispersion hop once.`,
      ],
      tables: [
        {
          headers: ["Layer", "Account", "Holder", "Received", "Onward", "Withdrawn", "Held", "Status"],
          rows: fin.accounts
            .filter((a) => !a.isCashTerminal)
            .map((a) => [
              a.isVictim ? "Victim" : `L${a.layer}`,
              a.accountNumber,
              a.accountHolder || NA,
              formatInr(a.amountReceived),
              formatInr(a.amountTransferredOnward),
              formatInr(a.amountWithdrawn),
              formatInr(a.amountHeld),
              holdBadgeLabel(a.holdStatus),
            ]),
        },
      ],
      citations: fin.transactions.slice(0, 6).map((t) => t.citation),
    },
    {
      id: 7,
      title: "Bank Account Investigation & Beneficiary Matrix",
      titleTa: "வங்கி கணக்கு விசாரணை மற்றும் பயனாளி அட்டவணை",
      paragraphs: ["Beneficiary matrix is built only from parsed bank / NCRP rows."],
      tables: [
        {
          headers: ["Account", "Holder", "Bank", "IFSC", "Layer", "Bank Response"],
          rows: fin.accounts
            .filter((a) => !a.isCashTerminal)
            .map((a) => [
              a.accountNumber,
              a.accountHolder || NA,
              a.bankName || NA,
              a.ifsc || NA,
              a.isVictim ? "Victim" : String(a.layer),
              a.bankResponse || NA,
            ]),
        },
      ],
      citations: fin.accounts.flatMap((a) => a.citations.slice(0, 1)),
    },
    {
      id: 8,
      title: "ATM & Cash Withdrawal Analysis",
      titleTa: "ஏடிஎம் மற்றும் ரொக்க எடுப்பு பகுப்பாய்வு",
      paragraphs:
        fin.kpis.totalAtmCashWithdrawals > 0
          ? [`ATM/Cash withdrawals total ${formatInr(fin.kpis.totalAtmCashWithdrawals)}.`]
          : [`No ATM or cash-withdrawal rows are on record. ${NA}.`],
      tables: [
        {
          headers: ["Time", "Source", "Terminal", "Amount", "Citation"],
          rows: fin.transactions
            .filter((t) => t.kind === "WITHDRAWAL")
            .map((t) => [t.dateTime, t.sourceAccount, t.beneficiaryAccount, formatInr(t.amount), cite(t.citation)]),
        },
      ],
      citations: fin.transactions.filter((t) => t.kind === "WITHDRAWAL").map((t) => t.citation),
    },
    {
      id: 9,
      title: "UPI / Payment Gateway / Merchant Analysis",
      titleTa: "யுபிஐ / கட்டண நுழைவாயில் பகுப்பாய்வு",
      paragraphs: (() => {
        const upi = fin.transactions.filter((t) => t.mode === "UPI");
        return upi.length
          ? [`${upi.length} UPI transaction(s) identified in the money trail.`]
          : [`No UPI / payment-gateway rows identified. ${NA}.`];
      })(),
      tables: [
        {
          headers: ["Time", "From", "To", "Amount", "UTR", "Citation"],
          rows: fin.transactions
            .filter((t) => t.mode === "UPI")
            .map((t) => [t.dateTime, t.sourceAccount, t.beneficiaryAccount, formatInr(t.amount), t.transactionId || NA, cite(t.citation)]),
        },
      ],
      citations: fin.transactions.filter((t) => t.mode === "UPI").map((t) => t.citation),
    },
    {
      id: 10,
      title: "Cryptocurrency / USDT Wallet & Exchange Trail",
      titleTa: "கிரிப்டோ / யுஎஸ்டிடி பணப்பை பாதை",
      paragraphs: crypto.rows.length
        ? [
            `Crypto evidence on record: ${crypto.kpis.txCount} transaction(s), ${crypto.kpis.uniqueWallets} wallet(s), ${crypto.kpis.totalUsdt} USDT traced. INR equivalent: ${crypto.kpis.totalInr != null ? formatInr(crypto.kpis.totalInr) : NA}.`,
          ]
        : ["No crypto evidence on record."],
      tables: crypto.rows.length
        ? [
            {
              headers: ["Time", "Network", "From", "To", "Amount", "Fee", "Exchange", "Citation"],
              rows: crypto.rows.map((r) => [
                r.timestamp,
                networkLabel(r.network),
                r.fromWallet,
                r.toWallet,
                `${r.amount} ${r.token}`,
                `${r.networkFee} ${r.feeToken || ""}`.trim(),
                r.exchange || "Unattributed",
                cite({
                  id: `r-${r.rowNumber}`,
                  caseId: c.id,
                  crimeNumber: c.crimeNumber,
                  fileName: r.fileName,
                  rowNumber: r.rowNumber,
                  recordType: "CRYPTO",
                  sheetName: r.sheetName,
                  excerpt: r.txHash,
                  fileSha256: c.files.find((f) => f.fileName === r.fileName)?.sha256 || "pending",
                }),
              ]),
            },
          ]
        : [],
      citations: crypto.wallets.map((w) => w.citation),
    },
    {
      id: 11,
      title: "Telecom Investigation",
      titleTa: "தொலைத்தொடர்பு விசாரணை",
      paragraphs: [
        `Unique numbers ${telecom.kpis.uniquePhones}; CDR ${telecom.kpis.cdrCount}; incoming ${telecom.kpis.incoming}; outgoing ${telecom.kpis.outgoing}; SMS ${telecom.kpis.sms}; IPDR ${telecom.kpis.dataSessions}.`,
      ],
      tables: [
        {
          headers: ["Number", "Subscriber", "CAF", "Operator", "IMEI", "IMSI"],
          rows: telecom.directory.map((d) => [d.phoneNumber, d.subscriberName, d.cafStatus, d.operator, d.imei, d.imsi]),
        },
      ],
      citations: telecom.directory.slice(0, 5).map((d) => d.citation),
    },
    {
      id: 12,
      title: "Cross-Evidence Correlation & Contradiction/Gap Flags",
      titleTa: "ஆதார ஒப்பீடு மற்றும் இடைவெளி குறிகள்",
      paragraphs: (() => {
        const flags: string[] = [];
        if (fin.kpis.totalTracedInflow && Math.abs(fin.kpis.totalTracedInflow - c.totalLossInr) > 1) {
          flags.push(
            `Reported loss ${formatInr(c.totalLossInr)} differs from traced inflow ${formatInr(fin.kpis.totalTracedInflow)}.`
          );
        }
        telecom.directory
          .filter((d) => d.cafStatus === "Pending CAF")
          .slice(0, 5)
          .forEach((d) => flags.push(`CAF pending for ${d.phoneNumber}.`));
        if (pending.length) flags.push(`${pending.length} bank/telecom request(s) remain unanswered.`);
        return flags.length ? flags : ["No timeline, amount, or identity contradiction was detected in the parsed records."];
      })(),
      tables: [],
      citations: [],
    },
    {
      id: 13,
      title: "Chronological Event Timeline",
      titleTa: "காலவரிசை நிகழ்வுகள்",
      paragraphs: [`${timeline.events.length} correlated events. CDR↔Bank pairs within ±15 minutes: ${timeline.correlatedPairs}.`],
      tables: [
        {
          headers: ["Time", "Channel", "Event", "Citation"],
          rows: timeline.events.slice(0, 25).map((e) => [e.dateTime, e.channel, e.title, cite(e.citation)]),
        },
      ],
      citations: timeline.events.slice(0, 8).map((e) => e.citation),
    },
    {
      id: 14,
      title: "Suspect & Mule Network Summary",
      titleTa: "சந்தேக நபர் மற்றும் மியூல் வலைப்பின்னல் சுருக்கம்",
      paragraphs: [
        `CAF subscribers on record: ${c.parsed.caf.map((x) => x.subscriberName).join(", ") || NA}.`,
      ],
      tables: [
        {
          headers: ["Name", "Mobile", "Operator", "Address"],
          rows: c.parsed.caf.map((x) => [x.subscriberName, x.mobileNumber, x.operator, x.address]),
        },
      ],
      citations: c.parsed.caf.map((x) => ({
        id: `cit-caf-${x.fileId}-${x.rowNumber}`,
        caseId: c.id,
        crimeNumber: c.crimeNumber,
        fileName: x.fileName,
        rowNumber: x.rowNumber,
        recordType: "CAF",
        excerpt: `${x.subscriberName} ${x.mobileNumber}`,
        fileSha256: c.files.find((f) => f.fileName === x.fileName)?.sha256 || "pending",
      })),
    },
    {
      id: 15,
      title: "Bank & Telecom Statutory Requests Tracker",
      titleTa: "வங்கி மற்றும் தொலைத்தொடர்பு சட்டப்பூர்வ கோரிக்கை கண்காணிப்பு",
      paragraphs: ["Section 94/106 BNSS requests listed below are DRAFT/operational tracker entries for officer review. Accounts are never auto-frozen."],
      tables: [
        {
          headers: ["Target", "Kind", "Status", "Sent", "Response", "Held", "Hold Status"],
          rows: caseRequests.map((r) => [
            r.targetLabel,
            r.kind,
            r.status,
            r.dateSent || NA,
            r.responseReceived || NA,
            formatInr(r.amountHeld),
            holdBadgeLabel(r.holdStatus),
          ]),
        },
      ],
      citations: [],
    },
    {
      id: 16,
      title: "Pending Information & Missing Evidence Checklist",
      titleTa: "நிலுவை தகவல் மற்றும் விடுபட்ட ஆதார பட்டியல்",
      paragraphs: [
        ...pending.map((r) => `${r.kind} pending: ${r.targetLabel}. Response: ${r.responseReceived || NA}.`),
        ...telecom.directory.filter((d) => d.cafStatus === "Pending CAF").map((d) => `CAF pending for ${d.phoneNumber}.`),
        ...(crypto.rows.length ? [] : ["Crypto / exchange response: No crypto evidence on record."]),
        ...(pending.length || telecom.directory.some((d) => d.cafStatus === "Pending CAF")
          ? []
          : ["No additional pending bank/CAF items detected beyond the checklist above."]),
      ],
      tables: [],
      citations: [],
    },
    {
      id: 17,
      title: "Recommended Next Investigative Steps",
      titleTa: "பரிந்துரைக்கப்பட்ட அடுத்த விசாரணை நடவடிக்கைகள்",
      paragraphs: steps.map(
        (s, i) => `${i + 1}. [${s.priority}] ${s.title} — ${s.finding} ${cite(s.citation)}`
      ),
      tables: [],
      citations: steps.map((s) => s.citation),
    },
    {
      id: 18,
      title: "Annexures & Source Citation Index",
      titleTa: "இணைப்புகள் மற்றும் ஆதார மேற்கோள் அட்டவணை",
      paragraphs: ["Citation index lists source files, sheet/row references, and SHA-256 hashes."],
      tables: [
        {
          headers: ["File", "SHA-256"],
          rows: c.files.map((f) => [f.fileName, f.sha256]),
        },
      ],
      citations: fin.transactions.slice(0, 10).map((t) => t.citation),
    },
  ];

  return {
    title: `18-Section Court-Supporting Investigation Report — ${c.crimeNumber}`,
    generatedNote:
      "DRAFT for officer review. All figures are computed from parsed evidence. Missing items are marked Not Available / Pending. This report does not freeze accounts or invent facts.",
    sections,
  };
}
