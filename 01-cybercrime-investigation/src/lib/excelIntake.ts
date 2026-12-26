import * as XLSX from "xlsx";
import {
  ColumnMapping,
  HoldStatus,
  MoneyTrailMode,
  NcrpTrailRow,
  RejectedRow,
  WorkbenchField,
} from "./types";

export const WORKBENCH_FIELDS: { key: WorkbenchField; label: string; required?: boolean }[] = [
  { key: "acknowledgementNo", label: "Acknowledgement / NCRP No." },
  { key: "crimeNo", label: "Crime No." },
  { key: "layer", label: "Layer" },
  { key: "sourceAccount", label: "Source Account", required: true },
  { key: "sourceHolder", label: "Source Account Holder" },
  { key: "sourceBank", label: "Source Bank" },
  { key: "sourceIfsc", label: "Source IFSC" },
  { key: "beneficiaryAccount", label: "Beneficiary Account", required: true },
  { key: "accountHolder", label: "Account Holder" },
  { key: "bankName", label: "Bank Name" },
  { key: "ifsc", label: "IFSC" },
  { key: "transactionId", label: "Transaction ID / UTR" },
  { key: "amount", label: "Amount", required: true },
  { key: "dateTime", label: "Transaction Date/Time" },
  { key: "mode", label: "Mode / Channel" },
  { key: "holdStatus", label: "Hold / Freeze Status" },
  { key: "amountHeld", label: "Amount Held" },
  { key: "bankResponse", label: "Bank Response / Reason" },
  { key: "balance", label: "Balance" },
];

const FIELD_ALIASES: Record<WorkbenchField, string[]> = {
  acknowledgementNo: [
    "acknowledgement",
    "acknowledgment",
    "ack no",
    "ack_no",
    "ncrp",
    "complaint no",
    "complaint_no",
  ],
  crimeNo: ["crime no", "crime_no", "fir", "cr no", "cr. no", "case no"],
  layer: ["layer", "hop", "level"],
  sourceAccount: [
    "source account",
    "source_account",
    "debit account",
    "from account",
    "remitter account",
    "victim account",
    "payer account",
  ],
  sourceHolder: [
    "source account holder",
    "source holder",
    "source_holder",
    "remitter name",
    "payer name",
    "victim name",
  ],
  sourceBank: ["source bank", "source_bank", "remitter bank", "payer bank"],
  sourceIfsc: ["source ifsc", "source_ifsc", "remitter ifsc"],
  beneficiaryAccount: [
    "beneficiary account",
    "beneficiary_account",
    "bene account",
    "credit account",
    "to account",
    "receiver account",
    "destination account",
    "account number",
    "account_number",
  ],
  accountHolder: [
    "account holder",
    "account_holder",
    "beneficiary name",
    "bene name",
    "holder name",
  ],
  bankName: ["bank name", "bank_name", "beneficiary bank", "bene bank"],
  ifsc: ["ifsc", "ifs code", "ifsc code"],
  transactionId: [
    "transaction id",
    "transaction_id",
    "utr",
    "rrn",
    "reference",
    "txn id",
    "ref no",
  ],
  amount: ["amount", "txn amount", "transaction amount", "transfer amount", "inr"],
  dateTime: [
    "transaction date",
    "date_time",
    "datetime",
    "txn date",
    "date time",
    "timestamp",
    "date",
  ],
  mode: ["mode", "channel", "txn type", "transaction type", "payment mode"],
  holdStatus: ["hold freeze status", "hold status", "freeze status", "lien status", "hold", "freeze", "lien"],
  amountHeld: ["amount held", "amount_held", "held amount", "lien amount", "freeze amount"],
  bankResponse: ["bank response", "response", "reason", "remarks", "bank remark"],
  balance: ["balance", "available balance", "closing balance"],
};

export const EMPTY_MAPPING: ColumnMapping = {
  acknowledgementNo: "",
  crimeNo: "",
  layer: "",
  sourceAccount: "",
  sourceHolder: "",
  sourceBank: "",
  sourceIfsc: "",
  beneficiaryAccount: "",
  accountHolder: "",
  bankName: "",
  ifsc: "",
  transactionId: "",
  amount: "",
  dateTime: "",
  mode: "",
  holdStatus: "",
  amountHeld: "",
  bankResponse: "",
  balance: "",
};

export interface ExcelWorkbookView {
  sheets: string[];
  selectedSheet: string;
  headers: string[];
  previewRows: string[][];
  mapping: ColumnMapping;
  allRows: string[][];
  headerRowNumber: number;
}

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[_./-]+/g, " ").replace(/\s+/g, " ").trim();
}

function cellText(value: unknown): string {
  if (value == null) return "";
  if (value instanceof Date) {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())} ${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`;
  }
  return String(value).trim();
}

export function isExcelFileName(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return lower.endsWith(".xlsx") || lower.endsWith(".xls");
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export function readWorkbookSheets(bytes: Uint8Array): XLSX.WorkBook {
  return XLSX.read(bytes, { type: "array", cellDates: true, dense: false });
}

function sheetToMatrix(workbook: XLSX.WorkBook, sheetName: string): string[][] {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];
  const rows = XLSX.utils.sheet_to_json<(string | number | Date | null)[]>(sheet, {
    header: 1,
    raw: false,
    defval: "",
    blankrows: false,
  });
  return rows.map((row) => (Array.isArray(row) ? row.map(cellText) : [cellText(row)]));
}

function findHeaderRow(matrix: string[][]): number {
  let bestIdx = 0;
  let bestHits = -1;
  const limit = Math.min(matrix.length, 12);
  for (let i = 0; i < limit; i++) {
    const joined = matrix[i].map(normalizeHeader).join(" | ");
    const hits = Object.values(FIELD_ALIASES)
      .flat()
      .filter((alias) => joined.includes(alias)).length;
    if (hits > bestHits) {
      bestHits = hits;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function headerMatchesAlias(headerNorm: string, alias: string): boolean {
  if (!headerNorm || !alias) return false;
  if (headerNorm === alias) return true;
  const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`);
  return re.test(headerNorm);
}

export function autoDetectMapping(headers: string[]): ColumnMapping {
  const mapping = { ...EMPTY_MAPPING };
  const used = new Set<string>();
  const normalized = headers.map((h) => ({ raw: h, norm: normalizeHeader(h) }));
  const fields = (Object.keys(FIELD_ALIASES) as WorkbenchField[]).sort((a, b) => {
    const aLen = Math.max(...FIELD_ALIASES[a].map((x) => x.length));
    const bLen = Math.max(...FIELD_ALIASES[b].map((x) => x.length));
    return bLen - aLen;
  });

  const assign = (exactOnly: boolean) => {
    fields.forEach((field) => {
      if (mapping[field]) return;
      const aliases = [...FIELD_ALIASES[field]].sort((a, b) => b.length - a.length);
      const match = normalized.find((h) => {
        if (!h.raw || used.has(h.raw)) return false;
        return aliases.some((alias) =>
          exactOnly ? h.norm === alias : headerMatchesAlias(h.norm, alias)
        );
      });
      if (match) {
        mapping[field] = match.raw;
        used.add(match.raw);
      }
    });
  };

  assign(true);
  assign(false);
  return mapping;
}

export function inspectWorkbook(
  bytes: Uint8Array,
  preferredSheet?: string
): ExcelWorkbookView {
  const workbook = readWorkbookSheets(bytes);
  const sheets = workbook.SheetNames.filter(Boolean);
  const selectedSheet =
    (preferredSheet && sheets.includes(preferredSheet) && preferredSheet) ||
    sheets.find((name) => /ncrp|trail|cfcfrm|money|bank/i.test(name)) ||
    sheets[0] ||
    "";
  const matrix = selectedSheet ? sheetToMatrix(workbook, selectedSheet) : [];
  const headerIdx = matrix.length ? findHeaderRow(matrix) : 0;
  const headers = (matrix[headerIdx] || []).map((h, i) => h || `Column ${i + 1}`);
  const dataRows = matrix.slice(headerIdx + 1);
  return {
    sheets,
    selectedSheet,
    headers,
    previewRows: dataRows.slice(0, 8),
    mapping: autoDetectMapping(headers),
    allRows: dataRows,
    headerRowNumber: headerIdx + 1,
  };
}

export function sheetMatrixToCsv(headers: string[], rows: string[][]): string {
  const escape = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  return [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
}

function mappedValue(row: string[], headers: string[], headerName: string): string {
  if (!headerName) return "";
  const idx = headers.findIndex((h) => h === headerName);
  return idx >= 0 ? (row[idx] || "").trim() : "";
}

export function parseAmount(raw: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/[₹,\s]/g, "").replace(/rs\.?/i, "");
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function normalizeMode(raw: string): MoneyTrailMode {
  const v = raw.toUpperCase();
  if (v.includes("ATM")) return "ATM";
  if (v.includes("CASH")) return "CASH";
  if (v.includes("UPI")) return "UPI";
  if (v.includes("NEFT")) return "NEFT";
  if (v.includes("RTGS")) return "RTGS";
  if (v.includes("IMPS")) return "IMPS";
  if (v.includes("POS")) return "POS";
  return raw ? "OTHER" : "IMPS";
}

export function normalizeHoldStatus(raw: string): HoldStatus {
  const v = raw.toUpperCase();
  if (!v) return "NONE";
  if (v.includes("PARTIAL")) return "PARTIAL_HOLD";
  if (v.includes("FROZEN") || v.includes("FREEZE") || v.includes("LIEN")) return "FROZEN";
  if (v.includes("RELEASE")) return "RELEASED";
  if (v.includes("PENDING") || v.includes("AWAIT")) return "PENDING_RESPONSE";
  if (v.includes("REQUEST") || v.includes("HOLD")) return "HOLD_REQUESTED";
  if (v === "NONE" || v === "NO" || v === "NA") return "NONE";
  return "NONE";
}

export function parseMappedTrailRows(params: {
  caseId: string;
  fileId: string;
  fileName: string;
  sheetName: string;
  headers: string[];
  rows: string[][];
  mapping: ColumnMapping;
  headerRowNumber?: number;
}): { rows: NcrpTrailRow[]; rejected: RejectedRow[]; warnings: string[] } {
  const {
    caseId,
    fileId,
    fileName,
    sheetName,
    headers,
    rows,
    mapping,
    headerRowNumber = 1,
  } = params;
  const parsed: NcrpTrailRow[] = [];
  const rejected: RejectedRow[] = [];
  const warnings: string[] = [];

  const requiredMissing = WORKBENCH_FIELDS.filter(
    (f) => f.required && !mapping[f.key]
  ).map((f) => f.label);
  if (requiredMissing.length) {
    warnings.push(
      `Column mapping is missing required field(s): ${requiredMissing.join(", ")}.`
    );
  }

  rows.forEach((row, idx) => {
    const rowNumber = headerRowNumber + 1 + idx;
    const rawSnippet = row.filter(Boolean).join(" | ").slice(0, 120);
    if (!row.some((c) => c.trim())) return;

    const amount = parseAmount(mappedValue(row, headers, mapping.amount));
    const sourceAccount = mappedValue(row, headers, mapping.sourceAccount);
    const beneficiaryAccount = mappedValue(row, headers, mapping.beneficiaryAccount);
    if (amount == null || amount <= 0) {
      rejected.push({
        rowNumber,
        reason: "Missing or invalid Amount",
        rawSnippet,
      });
      return;
    }
    if (!sourceAccount && !beneficiaryAccount) {
      rejected.push({
        rowNumber,
        reason: "Missing Source Account and Beneficiary Account",
        rawSnippet,
      });
      return;
    }

    const layerRaw = mappedValue(row, headers, mapping.layer);
    const layerNum = Number(layerRaw);
    parsed.push({
      caseId,
      fileId,
      fileName,
      sheetName,
      rowNumber,
      acknowledgementNo: mappedValue(row, headers, mapping.acknowledgementNo),
      crimeNo: mappedValue(row, headers, mapping.crimeNo),
      layer: Number.isFinite(layerNum) && layerNum > 0 ? layerNum : 1,
      sourceAccount: sourceAccount || "UNKNOWN-SOURCE",
      sourceHolder: mappedValue(row, headers, mapping.sourceHolder),
      sourceBank: mappedValue(row, headers, mapping.sourceBank),
      sourceIfsc: mappedValue(row, headers, mapping.sourceIfsc),
      beneficiaryAccount: beneficiaryAccount || "UNKNOWN-BENEFICIARY",
      accountHolder: mappedValue(row, headers, mapping.accountHolder),
      bankName: mappedValue(row, headers, mapping.bankName),
      ifsc: mappedValue(row, headers, mapping.ifsc),
      transactionId: mappedValue(row, headers, mapping.transactionId),
      amount,
      dateTime: mappedValue(row, headers, mapping.dateTime),
      mode: normalizeMode(mappedValue(row, headers, mapping.mode)),
      holdStatus: normalizeHoldStatus(mappedValue(row, headers, mapping.holdStatus)),
      amountHeld: parseAmount(mappedValue(row, headers, mapping.amountHeld)) || 0,
      bankResponse: mappedValue(row, headers, mapping.bankResponse),
      balance: parseAmount(mappedValue(row, headers, mapping.balance)) || 0,
    });
  });

  return { rows: parsed, rejected, warnings };
}

export function parseCsvMatrix(rawContent: string): string[][] {
  const lines = rawContent
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l, idx, arr) => !(idx === arr.length - 1 && l === ""));
  const parseCsvLine = (line: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };
  return lines.map(parseCsvLine);
}

export function inspectCsvTrail(rawContent: string): ExcelWorkbookView & { headerRowNumber: number } {
  const matrix = parseCsvMatrix(rawContent);
  const headerIdx = matrix.length ? findHeaderRow(matrix) : 0;
  const headers = (matrix[headerIdx] || []).map((h, i) => h || `Column ${i + 1}`);
  const dataRows = matrix.slice(headerIdx + 1);
  return {
    sheets: ["CSV"],
    selectedSheet: "CSV",
    headers,
    previewRows: dataRows.slice(0, 8),
    mapping: autoDetectMapping(headers),
    allRows: dataRows,
    headerRowNumber: headerIdx + 1,
  };
}

export function parseNcrpCsvContent(params: {
  caseId: string;
  fileId: string;
  fileName: string;
  rawContent: string;
  mapping?: ColumnMapping;
  sheetName?: string;
}): { rows: NcrpTrailRow[]; rejected: RejectedRow[]; warnings: string[]; headers: string[] } {
  const view = inspectCsvTrail(params.rawContent);
  const mapping = params.mapping || view.mapping;
  const parsed = parseMappedTrailRows({
    caseId: params.caseId,
    fileId: params.fileId,
    fileName: params.fileName,
    sheetName: params.sheetName || "CSV",
    headers: view.headers,
    rows: view.allRows,
    mapping,
    headerRowNumber: view.headerRowNumber,
  });
  return { ...parsed, headers: view.headers };
}

export function isNcrpUploadFileName(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return isExcelFileName(fileName) || lower.endsWith(".csv");
}

export interface InferredNcrpCaseFields {
  acknowledgementNo: string;
  crimeNo: string;
  title: string;
  reportedFraudInr: number;
  incidentDate: string;
  complainantName: string;
}

export function formatCrimeNumberFromNcrp(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^cr\.?\s*no\.?\s*/i.test(trimmed)) {
    return trimmed.replace(/^cr\.?\s*no\.?\s*/i, "Cr. No. ");
  }
  return `Cr. No. ${trimmed}`;
}

export function inferNcrpCaseFields(rows: NcrpTrailRow[]): InferredNcrpCaseFields {
  const acknowledgementNo = rows.map((r) => r.acknowledgementNo.trim()).find(Boolean) || "";
  const crimeRaw = rows.map((r) => r.crimeNo.trim()).find(Boolean) || "";
  const layerOne = rows.filter((r) => r.layer <= 1 && r.mode !== "ATM" && r.mode !== "CASH");
  const fraudSource = layerOne.length ? layerOne : rows.filter((r) => r.mode !== "ATM" && r.mode !== "CASH");
  const reportedFraudInr = fraudSource.reduce((sum, r) => sum + (r.amount > 0 ? r.amount : 0), 0);
  const first = layerOne[0] || rows[0];
  const dateMatch = (first?.dateTime || "").match(/\d{4}-\d{2}-\d{2}/);
  const complainantName = first?.sourceHolder?.trim() || "";
  const title = acknowledgementNo
    ? complainantName
      ? `NCRP ${acknowledgementNo} — ${complainantName}`
      : `NCRP ${acknowledgementNo} Money Trail`
    : complainantName
      ? `NCRP Trail — ${complainantName}`
      : "NCRP / CFCFRMS Money Trail";
  return {
    acknowledgementNo,
    crimeNo: formatCrimeNumberFromNcrp(crimeRaw),
    title,
    reportedFraudInr,
    incidentDate: dateMatch?.[0] || "",
    complainantName,
  };
}

const SAMPLE_HEADERS = [
  "Acknowledgement No",
  "Crime No",
  "Layer",
  "Source Account",
  "Source Account Holder",
  "Source Bank",
  "Source IFSC",
  "Beneficiary Account",
  "Account Holder",
  "Bank Name",
  "IFSC",
  "Transaction ID / UTR",
  "Amount",
  "Transaction Date/Time",
  "Mode / Channel",
  "Hold / Freeze Status",
  "Amount Held",
  "Bank Response / Reason",
  "Balance",
];

export const SAMPLE_NCRP_ROWS: string[][] = [
  [
    "31911260048291",
    "142/2026",
    "1",
    "SBI-30918471201",
    "Dr. Ramanathan S",
    "State Bank of India",
    "SBIN0000842",
    "HDFC-50200084912044",
    "Prakash Traders",
    "HDFC Bank",
    "HDFC0001234",
    "UTR20261114008812",
    "850000",
    "2026-11-14 11:39:18",
    "RTGS",
    "PARTIAL_HOLD",
    "42000",
    "Partial lien marked on residual mule balance",
    "54200",
  ],
  [
    "31911260048291",
    "142/2026",
    "1",
    "SBI-30918471201",
    "Dr. Ramanathan S",
    "State Bank of India",
    "SBIN0000842",
    "HDFC-50200084912044",
    "Prakash Traders",
    "HDFC Bank",
    "HDFC0001234",
    "UTR20261114009941",
    "1000000",
    "2026-11-14 14:44:10",
    "RTGS",
    "PARTIAL_HOLD",
    "42000",
    "Partial lien marked on residual mule balance",
    "4200",
  ],
  [
    "31911260048291",
    "142/2026",
    "2",
    "HDFC-50200084912044",
    "Prakash Traders",
    "HDFC Bank",
    "HDFC0001234",
    "AXIS-91902004812910",
    "Senthil Nathan M",
    "Axis Bank",
    "UTIB0000456",
    "IMPS631911480501",
    "500000",
    "2026-11-14 11:48:05",
    "IMPS",
    "FROZEN",
    "200000",
    "Debit freeze confirmed by Axis nodal officer",
    "310000",
  ],
  [
    "31911260048291",
    "142/2026",
    "2",
    "HDFC-50200084912044",
    "Prakash Traders",
    "HDFC Bank",
    "HDFC0001234",
    "ICICI-004105091288",
    "Arun Kumar Enterprises",
    "ICICI Bank",
    "ICIC0000410",
    "IMPS631911514209",
    "300000",
    "2026-11-14 11:51:42",
    "IMPS",
    "PENDING_RESPONSE",
    "0",
    "Hold request sent — awaiting ICICI nodal reply",
    "300000",
  ],
  [
    "31911260048291",
    "142/2026",
    "2",
    "HDFC-50200084912044",
    "Prakash Traders",
    "HDFC Bank",
    "HDFC0001234",
    "AXIS-91902004812910",
    "Senthil Nathan M",
    "Axis Bank",
    "UTIB0000456",
    "NEFT631914532988",
    "600000",
    "2026-11-14 14:53:29",
    "NEFT",
    "FROZEN",
    "200000",
    "Debit freeze confirmed by Axis nodal officer",
    "910000",
  ],
  [
    "31911260048291",
    "142/2026",
    "2",
    "HDFC-50200084912044",
    "Prakash Traders",
    "HDFC Bank",
    "HDFC0001234",
    "YESB-008291044112",
    "Crypto P2P Escrow",
    "Yes Bank",
    "YESB0000082",
    "IMPS631914581144",
    "400000",
    "2026-11-14 14:58:11",
    "IMPS",
    "PENDING_RESPONSE",
    "0",
    "No bank response within 24 hours",
    "400000",
  ],
  [
    "31911260048291",
    "142/2026",
    "2",
    "HDFC-50200084912044",
    "Prakash Traders",
    "HDFC Bank",
    "HDFC0001234",
    "ATM-TBM-4012",
    "ATM Cash Withdrawal",
    "HDFC Bank",
    "HDFC0001234",
    "ATM202611150222",
    "50000",
    "2026-11-15 02:22:00",
    "ATM",
    "NONE",
    "0",
    "Cash withdrawn at Tambaram West — CCTV preservation pending",
    "4200",
  ],
  [
    "31911260048291",
    "142/2026",
    "3",
    "AXIS-91902004812910",
    "Senthil Nathan M",
    "Axis Bank",
    "UTIB0000456",
    "ATM-VLCY-1188",
    "ATM Cash Withdrawal",
    "Axis Bank",
    "UTIB0000456",
    "ATM202611150418",
    "150000",
    "2026-11-15 04:18:22",
    "ATM",
    "NONE",
    "0",
    "Cash withdrawn at Velachery ATM after Layer-2 credit",
    "760000",
  ],
  [
    "31911260048291",
    "142/2026",
    "3",
    "ICICI-004105091288",
    "Arun Kumar Enterprises",
    "ICICI Bank",
    "ICIC0000410",
    "KVB-441209918833",
    "Layer Three Traders",
    "Karur Vysya Bank",
    "KVBL0004412",
    "UPI202611151102",
    "120000",
    "2026-11-15 11:02:40",
    "UPI",
    "HOLD_REQUESTED",
    "0",
    "Layer-3 UPI hop identified — freeze request in draft",
    "180000",
  ],
  [
    "31911260048291",
    "142/2026",
    "2",
    "HDFC-50200084912044",
    "Prakash Traders",
    "HDFC Bank",
    "HDFC0001234",
    "",
    "",
    "",
    "",
    "BADROW-MISSING-BENE",
    "not-a-number",
    "2026-11-15 12:00:00",
    "IMPS",
    "NONE",
    "0",
    "Synthetic rejected row for validation demo",
    "",
  ],
];

export function buildSampleNcrpWorkbookBytes(): Uint8Array {
  const workbook = XLSX.utils.book_new();
  const trail = XLSX.utils.aoa_to_sheet([SAMPLE_HEADERS, ...SAMPLE_NCRP_ROWS]);
  XLSX.utils.book_append_sheet(workbook, trail, "NCRP_Money_Trail");
  const notes = XLSX.utils.aoa_to_sheet([
    ["Field", "Officer note"],
    ["Purpose", "Synthetic NCRP / I4C CFCFRMS money-trail workbook for Kaval AI Investigator"],
    ["Disclaimer", "All accounts, names, and amounts are fictional demonstration data."],
    ["Validation", "The last trail row is intentionally malformed so rejected-row reporting can be tested."],
  ]);
  XLSX.utils.book_append_sheet(workbook, notes, "Officer_Notes");
  const out = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  return new Uint8Array(out as ArrayBuffer);
}

export function downloadSampleNcrpExcel(): void {
  const bytes = buildSampleNcrpWorkbookBytes();
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "NCRP_CFCFRMS_Sample_MoneyTrail.xlsx";
  a.click();
  URL.revokeObjectURL(url);
}

export function mappingIsComplete(mapping: ColumnMapping): boolean {
  return Boolean(mapping.amount && (mapping.sourceAccount || mapping.beneficiaryAccount));
}
