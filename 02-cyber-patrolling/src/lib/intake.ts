import { unzipSync, strFromU8 } from "fflate";
import { sha256 } from "./hash";
import { SAMPLE_COMPLAINTS, SAMPLE_CSV_HEADERS, sampleCsv } from "./sample-data";
import type { Complaint, DuplicateRow, IntakeBatch, RejectedRow } from "./types";

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_ROWS = 500;

const HEADER_ALIASES: Record<string, string[]> = {
  complaintId: ["complaint id", "complaintid", "ncrp id", "acknowledgement no", "ack no"],
  reportedOn: ["reported on", "date", "complaint date"],
  district: ["district"],
  category: ["category", "crime category"],
  crimeAdditionalInfo: [
    "crime additional information",
    "crime additional info",
    "additional information",
    "additional info",
  ],
  suspectName: ["suspect name", "suspect"],
  suspectDetails: ["suspect details", "suspect detail"],
  amountInr: ["amount inr", "amount", "fraud amount"],
};

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase().replace(/[_-]+/g, " ");
}

function mapHeaders(headers: string[]): Record<string, number> {
  const mapped: Record<string, number> = {};
  headers.forEach((header, index) => {
    const normalized = normalizeHeader(header);
    for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
      if (aliases.includes(normalized) || normalized === field.toLowerCase()) {
        mapped[field] = index;
      }
    }
  });
  return mapped;
}

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let current = "";
  let row: string[] = [];
  let quoted = false;
  const input = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < input.length; i += 1) {
    const char = input[i];
    if (quoted) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(current);
      current = "";
    } else if (char === "\n") {
      row.push(current);
      rows.push(row);
      row = [];
      current = "";
    } else if (char !== "\r") {
      current += char;
    }
  }
  if (current.length > 0 || row.length > 0) {
    row.push(current);
    rows.push(row);
  }
  return rows.filter((item) => item.some((cell) => cell.trim() !== ""));
}

function decodeXml(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function colIndex(cellRef: string): number {
  const letters = cellRef.replace(/[0-9]/g, "");
  let index = 0;
  for (const char of letters) index = index * 26 + (char.charCodeAt(0) - 64);
  return index - 1;
}

const MAX_XLSX_FILES = 40;
const MAX_XLSX_ENTRY_BYTES = 4 * 1024 * 1024;
const MAX_XLSX_TOTAL_BYTES = 8 * 1024 * 1024;
const MAX_XLSX_RATIO = 100;

export function parseXlsx(bytes: Uint8Array): string[][] {
  let extractedFiles = 0;
  let extractedBytes = 0;
  let rejectedArchive = false;

  const files = unzipSync(bytes, {
    filter(file) {
      extractedFiles += 1;
      const name = file.name.replace(/\\/g, "/");
      const originalSize = file.originalSize;
      const compressedSize = file.size ?? 0;
      if (
        extractedFiles > MAX_XLSX_FILES ||
        name.includes("..") ||
        name.startsWith("/") ||
        originalSize === undefined ||
        originalSize > MAX_XLSX_ENTRY_BYTES ||
        (compressedSize > 0 && originalSize / compressedSize > MAX_XLSX_RATIO)
      ) {
        rejectedArchive = true;
        return false;
      }
      extractedBytes += originalSize;
      if (extractedBytes > MAX_XLSX_TOTAL_BYTES) {
        rejectedArchive = true;
        return false;
      }
      return (
        name === "xl/sharedStrings.xml" ||
        (name.startsWith("xl/worksheets/sheet") && name.endsWith(".xml"))
      );
    },
  });

  if (rejectedArchive) {
    throw new Error("XLSX workbook expands beyond the demo size limit.");
  }
  const sharedXml = files["xl/sharedStrings.xml"] ? strFromU8(files["xl/sharedStrings.xml"]) : "";
  const sheetName =
    Object.keys(files).find((name) => name.startsWith("xl/worksheets/sheet") && name.endsWith(".xml")) ??
    "xl/worksheets/sheet1.xml";
  const sheetXml = files[sheetName] ? strFromU8(files[sheetName]) : "";
  if (!sheetXml) throw new Error("XLSX workbook has no readable worksheet.");

  const shared: string[] = [];
  const siMatches = sharedXml.match(/<si[\s\S]*?<\/si>/g) ?? [];
  for (const si of siMatches) {
    const texts = [...si.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((match) => decodeXml(match[1]));
    shared.push(texts.join(""));
  }

  const rows: string[][] = [];
  const rowMatches = sheetXml.match(/<row[\s\S]*?<\/row>/g) ?? [];
  for (const rowXml of rowMatches) {
    const cells: string[] = [];
    const cellMatches = rowXml.match(/<c[\s\S]*?<\/c>/g) ?? [];
    for (const cellXml of cellMatches) {
      const ref = cellXml.match(/r="([A-Z]+[0-9]+)"/)?.[1] ?? "A1";
      const type = cellXml.match(/t="([^"]+)"/)?.[1];
      const value = cellXml.match(/<v[^>]*>([\s\S]*?)<\/v>/)?.[1] ?? "";
      const inline = cellXml.match(/<t[^>]*>([\s\S]*?)<\/t>/)?.[1] ?? "";
      const index = colIndex(ref);
      let text = "";
      if (type === "s") text = shared[Number(value)] ?? "";
      else if (type === "inlineStr") text = decodeXml(inline);
      else text = decodeXml(value);
      cells[index] = text;
    }
    rows.push(cells.map((cell) => cell ?? ""));
  }
  return rows.filter((item) => item.some((cell) => cell.trim() !== ""));
}

function cell(row: string[], index: number | undefined): string {
  if (index === undefined) return "";
  return (row[index] ?? "").trim();
}

export function rowsToBatch(
  rows: string[][],
  filename: string,
  fileSha256: string,
  source: "sample" | "upload",
): IntakeBatch {
  if (rows.length === 0) {
    throw new Error("File contains no rows.");
  }
  if (rows.length - 1 > MAX_ROWS) {
    throw new Error(`File exceeds the ${MAX_ROWS}-row demo limit.`);
  }
  const headers = rows[0];
  const mapped = mapHeaders(headers);
  if (mapped.complaintId === undefined || mapped.crimeAdditionalInfo === undefined) {
    throw new Error(
      "Missing required columns. Need Complaint ID and Crime Additional Information.",
    );
  }

  const accepted: Complaint[] = [];
  const rejected: RejectedRow[] = [];
  const duplicates: DuplicateRow[] = [];
  const seenIds = new Set<string>();
  const seenHashes = new Set<string>();

  rows.slice(1).forEach((row, offset) => {
    const rowNumber = offset + 2;
    const complaintId = cell(row, mapped.complaintId);
    const crimeAdditionalInfo = cell(row, mapped.crimeAdditionalInfo);
    const suspectDetails = cell(row, mapped.suspectDetails);
    if (!complaintId) {
      rejected.push({ rowNumber, reason: "Missing Complaint ID", raw: {} });
      return;
    }
    if (!crimeAdditionalInfo) {
      rejected.push({
        rowNumber,
        reason: "Missing Crime Additional Information",
        raw: {},
      });
      return;
    }
    const rowHash = sha256(`${complaintId}|${crimeAdditionalInfo}|${suspectDetails}`);
    if (seenIds.has(complaintId) || seenHashes.has(rowHash)) {
      duplicates.push({
        rowNumber,
        complaintId,
        reason: seenIds.has(complaintId)
          ? "Duplicate Complaint ID"
          : "Duplicate complaint content hash",
      });
      return;
    }
    seenIds.add(complaintId);
    seenHashes.add(rowHash);
    accepted.push({
      id: `CMP-${complaintId}`,
      complaintId,
      reportedOn: cell(row, mapped.reportedOn) || "2026-12-20",
      district: cell(row, mapped.district) || "Unknown",
      category: cell(row, mapped.category) || "Other",
      crimeAdditionalInfo,
      suspectName: cell(row, mapped.suspectName) || "Unknown",
      suspectDetails,
      amountInr: Number(cell(row, mapped.amountInr) || 0) || 0,
      source,
      rowNumber,
      rowHash,
    });
  });

  return {
    id: `BATCH-${fileSha256.slice(0, 10)}`,
    filename,
    fileSha256,
    ingestedAt: new Date().toISOString(),
    source,
    accepted,
    rejected,
    duplicates,
  };
}

export function sampleBatch(): IntakeBatch {
  const csv = sampleCsv();
  const bytes = new TextEncoder().encode(csv);
  return {
    id: "BATCH-SAMPLE-TN-20261221",
    filename: "ncrp-tn-daily-2026-12-21-synthetic.csv",
    fileSha256: sha256(bytes),
    ingestedAt: new Date().toISOString(),
    source: "sample",
    accepted: SAMPLE_COMPLAINTS,
    rejected: [],
    duplicates: [],
  };
}

export function parseUpload(filename: string, bytes: Uint8Array): IntakeBatch {
  if (bytes.byteLength === 0) throw new Error("Empty file.");
  if (bytes.byteLength > MAX_BYTES) throw new Error("File exceeds the 2 MB demo limit.");
  if (filename.length > 180) throw new Error("File name is too long.");
  const lower = filename.toLowerCase();
  let rows: string[][];
  if (lower.endsWith(".csv") || lower.endsWith(".txt")) {
    rows = parseCsv(new TextDecoder("utf-8").decode(bytes));
  } else if (lower.endsWith(".xlsx")) {
    rows = parseXlsx(bytes);
  } else {
    throw new Error("Unsupported file type. Upload CSV or XLSX.");
  }
  return rowsToBatch(rows, filename, sha256(bytes), "upload");
}

export { SAMPLE_CSV_HEADERS, sampleCsv };
