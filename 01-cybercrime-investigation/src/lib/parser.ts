import { isExcelFileName, parseNcrpCsvContent } from "./excelIntake";
import {
  BankRow,
  CafRow,
  CdrRow,
  EvidenceRecordType,
  CryptoTxRow,
  IpdrRow,
  NcrpTrailRow,
  NoteRow,
  RejectedRow,
} from "./types";
import { parseCryptoCsvContent } from "./cryptoWorkbench";

function parseCsvLine(line: string): string[] {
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
}

export function detectRecordType(
  fileName: string,
  content: string
): EvidenceRecordType {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".pdf") && content.includes("[SCANNED_IMAGE_PDF_NO_TEXT_LAYER]")) {
    return "SCANNED_PDF";
  }
  if (isExcelFileName(fileName) || lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    return "NCRP_TRAIL";
  }
  if (
    !lower.endsWith(".csv") &&
    !lower.endsWith(".txt") &&
    !lower.endsWith(".json") &&
    !lower.endsWith(".pdf")
  ) {
    return "UNSUPPORTED";
  }
  const sample = content.slice(0, 1500).toLowerCase();
  if (
    sample.includes("beneficiary account") ||
    sample.includes("beneficiary_account") ||
    sample.includes("acknowledgement") ||
    sample.includes("acknowledgment") ||
    (sample.includes("layer") && sample.includes("source account")) ||
    lower.includes("ncrp") ||
    lower.includes("cfcfrm")
  ) {
    return "NCRP_TRAIL";
  }
  if (
    sample.includes("tx_hash") ||
    sample.includes("from_wallet") ||
    sample.includes("to_wallet") ||
    lower.includes("crypto") ||
    lower.includes("usdt")
  ) {
    return "CRYPTO";
  }
  if (
    sample.includes("calling_number") ||
    sample.includes("callingnumber") ||
    sample.includes("called_number") ||
    (sample.includes("imei") && sample.includes("cell_id"))
  ) {
    return "CDR";
  }
  if (
    sample.includes("source_ip") ||
    sample.includes("dest_ip") ||
    sample.includes("public_nat_ip") ||
    sample.includes("session_start")
  ) {
    return "IPDR";
  }
  if (
    sample.includes("subscriber_name") ||
    sample.includes("sim_iccid") ||
    sample.includes("father_spouse") ||
    sample.includes("activation_date")
  ) {
    return "CAF";
  }
  if (
    sample.includes("narration") ||
    (sample.includes("debit") && sample.includes("credit")) ||
    sample.includes("account_number")
  ) {
    return "BANK";
  }
  if (lower.endsWith(".txt") || lower.includes("fir") || lower.includes("complaint")) {
    return "FIR_NOTES";
  }
  return "FIR_NOTES";
}

// Finds header line even when telecom operators prepend metadata lines (FR-5.1)
function findHeaderRowIndex(lines: string[], expectedTokens: string[]): number {
  for (let i = 0; i < Math.min(lines.length, 12); i++) {
    const lower = lines[i].toLowerCase();
    const hits = expectedTokens.filter((t) => lower.includes(t)).length;
    if (hits >= 2) return i;
  }
  return 0;
}

export interface ParseResult {
  cdr: CdrRow[];
  ipdr: IpdrRow[];
  caf: CafRow[];
  bank: BankRow[];
  notes: NoteRow[];
  ncrp: NcrpTrailRow[];
  crypto: CryptoTxRow[];
  rowsRead: number;
  rowsRejected: RejectedRow[];
  warnings: string[];
}

export function parseEvidenceContent(params: {
  caseId: string;
  fileId: string;
  fileName: string;
  recordType: EvidenceRecordType;
  rawContent: string;
}): ParseResult {
  const { caseId, fileId, fileName, recordType, rawContent } = params;
  const cdr: CdrRow[] = [];
  const ipdr: IpdrRow[] = [];
  const caf: CafRow[] = [];
  const bank: BankRow[] = [];
  const notes: NoteRow[] = [];
  const ncrp: NcrpTrailRow[] = [];
  const crypto: CryptoTxRow[] = [];
  const rowsRejected: RejectedRow[] = [];
  const warnings: string[] = [];

  if (recordType === "UNSUPPORTED" || recordType === "SCANNED_PDF") {
    return { cdr, ipdr, caf, bank, notes, ncrp, crypto, rowsRead: 0, rowsRejected, warnings };
  }

  // Handle JSON upload gracefully
  if (fileName.toLowerCase().endsWith(".json")) {
    try {
      const parsed = JSON.parse(rawContent);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      arr.forEach((item, idx) => {
        notes.push({
          caseId,
          fileId,
          fileName,
          rowNumber: idx + 1,
          text: JSON.stringify(item),
        });
      });
      return {
        cdr,
        ipdr,
        caf,
        bank,
        notes,
        ncrp,
        crypto,
        rowsRead: arr.length,
        rowsRejected,
        warnings,
      };
    } catch {
      rowsRejected.push({
        rowNumber: 1,
        reason: "Invalid JSON syntax",
        rawSnippet: rawContent.slice(0, 80),
      });
      return { cdr, ipdr, caf, bank, notes, ncrp, crypto, rowsRead: 0, rowsRejected, warnings };
    }
  }

  const lines = rawContent
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trimEnd());

  if (recordType === "FIR_NOTES") {
    let readCount = 0;
    lines.forEach((line, idx) => {
      if (line.trim().length > 0) {
        readCount++;
        notes.push({
          caseId,
          fileId,
          fileName,
          rowNumber: idx + 1,
          text: line.trim(),
        });
      }
    });
    return { cdr, ipdr, caf, bank, notes, ncrp, crypto, rowsRead: readCount, rowsRejected, warnings };
  }

  if (recordType === "NCRP_TRAIL") {
    const parsed = parseNcrpCsvContent({
      caseId,
      fileId,
      fileName,
      rawContent,
    });
    return {
      cdr,
      ipdr,
      caf,
      bank,
      notes,
      ncrp: parsed.rows,
      crypto,
      rowsRead: parsed.rows.length,
      rowsRejected: parsed.rejected,
      warnings: parsed.warnings,
    };
  }

  if (recordType === "CDR") {
    const headerIdx = findHeaderRowIndex(lines, ["calling", "called", "imei", "date"]);
    if (headerIdx > 0) {
      warnings.push(
        `Skipped ${headerIdx} telecom metadata preamble line(s) before CSV header (FR-5.1).`
      );
    }
    const headers = parseCsvLine(lines[headerIdx] || "").map((h) => h.toLowerCase());
    const idxOf = (keys: string[]) =>
      headers.findIndex((h) => keys.some((k) => h.includes(k)));

    const iCalling = idxOf(["calling"]);
    const iCalled = idxOf(["called"]);
    const iDate = idxOf(["date", "time"]);
    const iDur = idxOf(["dur"]);
    const iType = idxOf(["type"]);
    const iImei = idxOf(["imei"]);
    const iImsi = idxOf(["imsi"]);
    const iCell = idxOf(["cell"]);
    const iTower = idxOf(["tower", "loc"]);

    for (let r = headerIdx + 1; r < lines.length; r++) {
      const line = lines[r].trim();
      if (!line) continue;
      const cols = parseCsvLine(line);
      const calling = cols[iCalling >= 0 ? iCalling : 0] || "";
      const called = cols[iCalled >= 0 ? iCalled : 1] || "";
      const dt = cols[iDate >= 0 ? iDate : 2] || "";
      if (!calling || !called || !dt) {
        rowsRejected.push({
          rowNumber: r + 1,
          reason: "Missing mandatory CDR field (calling/called/date_time)",
          rawSnippet: line.slice(0, 90),
        });
        continue;
      }
      const rawType = (cols[iType >= 0 ? iType : 4] || "VOICE_OUT").toUpperCase();
      const callType: CdrRow["callType"] =
        rawType === "VOICE_IN" ||
        rawType === "SMS_OUT" ||
        rawType === "SMS_IN" ||
        rawType === "CALL_FWD"
          ? rawType
          : "VOICE_OUT";
      cdr.push({
        caseId,
        fileId,
        fileName,
        rowNumber: r + 1,
        callingNumber: calling,
        calledNumber: called,
        dateTime: dt,
        durationSec: Number(cols[iDur >= 0 ? iDur : 3]) || 0,
        callType,
        imei: cols[iImei >= 0 ? iImei : 5] || "UNKNOWN",
        imsi: cols[iImsi >= 0 ? iImsi : 6] || "UNKNOWN",
        cellId: cols[iCell >= 0 ? iCell : 7] || "UNKNOWN",
        towerLocation: cols[iTower >= 0 ? iTower : 8] || "Tamil Nadu Circle",
      });
    }
    return { cdr, ipdr, caf, bank, notes, ncrp, crypto, rowsRead: cdr.length, rowsRejected, warnings };
  }

  if (recordType === "IPDR") {
    const headerIdx = findHeaderRowIndex(lines, ["source_ip", "dest_ip", "session"]);
    const headers = parseCsvLine(lines[headerIdx] || "").map((h) => h.toLowerCase());
    const idxOf = (keys: string[]) =>
      headers.findIndex((h) => keys.some((k) => h.includes(k)));

    const iSub = idxOf(["subscriber", "mobile", "number"]);
    const iSrcIp = idxOf(["source_ip", "src_ip"]);
    const iSrcPort = idxOf(["source_port", "src_port"]);
    const iDstIp = idxOf(["dest_ip", "dst_ip"]);
    const iDstPort = idxOf(["dest_port", "dst_port"]);
    const iNat = idxOf(["nat", "public"]);
    const iStart = idxOf(["start"]);
    const iEnd = idxOf(["end"]);
    const iVol = idxOf(["vol", "kb", "bytes"]);
    const iProto = idxOf(["proto"]);

    for (let r = headerIdx + 1; r < lines.length; r++) {
      const line = lines[r].trim();
      if (!line) continue;
      const cols = parseCsvLine(line);
      const srcIp = cols[iSrcIp >= 0 ? iSrcIp : 1] || "";
      const dstIp = cols[iDstIp >= 0 ? iDstIp : 3] || "";
      if (!srcIp || !dstIp) {
        rowsRejected.push({
          rowNumber: r + 1,
          reason: "Missing source or destination IP address",
          rawSnippet: line.slice(0, 90),
        });
        continue;
      }
      ipdr.push({
        caseId,
        fileId,
        fileName,
        rowNumber: r + 1,
        subscriberNumber: cols[iSub >= 0 ? iSub : 0] || "",
        sourceIp: srcIp,
        sourcePort: Number(cols[iSrcPort >= 0 ? iSrcPort : 2]) || 0,
        destIp: dstIp,
        destPort: Number(cols[iDstPort >= 0 ? iDstPort : 4]) || 443,
        publicNatIp: cols[iNat >= 0 ? iNat : 5] || srcIp,
        sessionStart: cols[iStart >= 0 ? iStart : 6] || "",
        sessionEnd: cols[iEnd >= 0 ? iEnd : 7] || "",
        dataVolumeKb: Number(cols[iVol >= 0 ? iVol : 8]) || 0,
        protocol: cols[iProto >= 0 ? iProto : 9] || "TCP",
      });
    }
    return { cdr, ipdr, caf, bank, notes, ncrp, crypto, rowsRead: ipdr.length, rowsRejected, warnings };
  }

  if (recordType === "CAF") {
    const headerIdx = findHeaderRowIndex(lines, ["mobile", "subscriber", "address", "iccid"]);
    for (let r = headerIdx + 1; r < lines.length; r++) {
      const line = lines[r].trim();
      if (!line) continue;
      const cols = parseCsvLine(line);
      if (cols.length < 5 || !cols[0] || !cols[1]) {
        rowsRejected.push({
          rowNumber: r + 1,
          reason: "Incomplete CAF subscriber record",
          rawSnippet: line.slice(0, 90),
        });
        continue;
      }
      caf.push({
        caseId,
        fileId,
        fileName,
        rowNumber: r + 1,
        mobileNumber: cols[0],
        subscriberName: cols[1],
        fatherOrSpouseName: cols[2] || "",
        dob: cols[3] || "",
        address: cols[4] || "",
        idType: cols[5] || "Aadhaar",
        idNumber: cols[6] || "",
        simIccid: cols[7] || "",
        imeiAtActivation: cols[8] || "",
        activationDate: cols[9] || "",
        operator: cols[10] || "Airtel",
        circle: cols[11] || "Tamil Nadu",
      });
    }
    return { cdr, ipdr, caf, bank, notes, ncrp, crypto, rowsRead: caf.length, rowsRejected, warnings };
  }

  if (recordType === "BANK") {
    const headerIdx = findHeaderRowIndex(lines, ["account", "narration", "debit", "credit"]);
    for (let r = headerIdx + 1; r < lines.length; r++) {
      const line = lines[r].trim();
      if (!line) continue;
      const cols = parseCsvLine(line);
      if (cols.length < 8 || !cols[0] || !cols[3]) {
        rowsRejected.push({
          rowNumber: r + 1,
          reason: "Malformed bank statement transaction row",
          rawSnippet: line.slice(0, 90),
        });
        continue;
      }
      const rawMode = (cols[8] || "IMPS").toUpperCase();
      const mode: BankRow["mode"] =
        rawMode === "NEFT" ||
        rawMode === "RTGS" ||
        rawMode === "UPI" ||
        rawMode === "ATM" ||
        rawMode === "POS"
          ? rawMode
          : "IMPS";
      bank.push({
        caseId,
        fileId,
        fileName,
        rowNumber: r + 1,
        accountNumber: cols[0],
        bankName: cols[1] || "HDFC Bank",
        accountHolder: cols[2] || "",
        dateTime: cols[3],
        narration: cols[4] || "",
        debit: Number(cols[5]) || 0,
        credit: Number(cols[6]) || 0,
        balance: Number(cols[7]) || 0,
        mode,
        counterparty: cols[9] || "",
        referenceNo: cols[10] || "",
      });
    }
    return { cdr, ipdr, caf, bank, notes, ncrp, crypto, rowsRead: bank.length, rowsRejected, warnings };
  }

  if (recordType === "CRYPTO") {
    const parsed = parseCryptoCsvContent({
      caseId,
      fileId,
      fileName,
      rawContent,
    });
    return {
      cdr,
      ipdr,
      caf,
      bank,
      notes,
      ncrp,
      crypto: parsed.rows,
      rowsRead: parsed.rows.length,
      rowsRejected: parsed.rejected,
      warnings: parsed.warnings,
    };
  }

  return { cdr, ipdr, caf, bank, notes, ncrp, crypto, rowsRead: 0, rowsRejected, warnings };
}
