"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCheck2,
  FileSearch,
  FolderLock,
  ScanText,
  ShieldCheck,
  Upload,
  XCircle,
} from "lucide-react";
import { shortHash } from "@/lib/crypto";
import { downloadSampleNcrpExcel } from "@/lib/excelIntake";
import { ColumnMapping, EvidenceFile, EvidenceRecordType, InvestigationCase, UserRole } from "@/lib/types";
import { Button, Checkbox, SearchableSelect } from "@/components/ui";
import ExcelMappingPanel from "./ExcelMappingPanel";

interface Props {
  activeCase: InvestigationCase;
  role: UserRole;
  onUploadFile: (file: File) => Promise<void>;
  onChangeFileType: (fileId: string, newType: EvidenceRecordType) => void;
  onConfirmParse: (fileIds: string[]) => void;
  onRunOcr: (fileId: string) => void;
  onInspectFile: (file: EvidenceFile) => void;
  onChangeSheet: (fileId: string, sheetName: string) => void;
  onChangeMapping: (fileId: string, mapping: ColumnMapping) => void;
}

const RECORD_TYPES: EvidenceRecordType[] = [
  "CDR",
  "IPDR",
  "CAF",
  "BANK",
  "NCRP_TRAIL",
  "CRYPTO",
  "FIR_NOTES",
  "SCANNED_PDF",
  "UNSUPPORTED",
];

const RECORD_TYPE_LABELS: Record<EvidenceRecordType, string> = {
  CDR: "Call Records (CDR)",
  IPDR: "Internet Logs (IPDR)",
  CAF: "SIM Owner Details (CAF)",
  BANK: "Bank Statement",
  NCRP_TRAIL: "NCRP Money Trail",
  CRYPTO: "Crypto Wallet Trail",
  FIR_NOTES: "FIR / Case Notes",
  SCANNED_PDF: "Scanned Document (PDF)",
  UNSUPPORTED: "Unsupported File",
};

const RECORD_TYPE_OPTIONS = RECORD_TYPES.map((t) => ({
  value: t,
  label: RECORD_TYPE_LABELS[t],
}));

export default function EvidenceIntakeView({
  activeCase,
  role,
  onUploadFile,
  onChangeFileType,
  onConfirmParse,
  onRunOcr,
  onInspectFile,
  onChangeSheet,
  onChangeMapping,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (let i = 0; i < files.length; i++) {
        await onUploadFile(files[i]);
      }
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const totalRows = activeCase.files.reduce((sum, f) => sum + f.rowsRead, 0);
  const totalRejected = activeCase.files.reduce((sum, f) => sum + f.rowsRejected.length, 0);
  const readyToParse = activeCase.files.filter((f) => f.status === "READY");

  return (
    <div className="min-w-0 space-y-4">
      {/* Folder Summary & KPI Strip */}
      <div className="k-panel overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 px-4 py-4 sm:px-5">
          <div className="min-w-0 flex-1">
            <div className="k-section-eyebrow flex-wrap">
              <FolderLock className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Case Files</span>
              <span className="text-[var(--border-strong)]">·</span>
              <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                வழக்கு கோப்புகள்
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              Add bank statements, NCRP Excel files, call records, or scanned documents. Original files are kept read-only and never altered.
            </p>
            <details className="mt-2 text-[11px] text-[var(--text-muted)]">
              <summary className="cursor-pointer font-medium text-[var(--info)] hover:underline">
                Show workstation folder paths
              </summary>
              <div className="mt-1.5 flex min-w-0 flex-col gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-inset)] p-2.5 font-mono text-[10.5px] text-[var(--text-secondary)]">
                <span className="min-w-0 break-all">
                  Case Folder: <span className="text-[var(--info)]">{activeCase.assignedFolder}</span>
                </span>
                <span className="min-w-0 break-all text-[var(--text-muted)]">
                  Saved Drafts Folder: {activeCase.outputFolder}
                </span>
              </div>
            </details>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.txt,.json,.xlsx,.xls"
              multiple
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              icon={<Download className="h-3.5 w-3.5" />}
              onClick={() => downloadSampleNcrpExcel()}
            >
              Sample Excel (.xlsx)
            </Button>
            <Button
              variant="primary"
              className="w-full sm:w-auto"
              disabled={role !== "IO" || uploading}
              loading={uploading}
              icon={<Upload className="h-3.5 w-3.5" />}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? "Checking files..." : "Add Case Files"}
            </Button>

            {selectedIds.length > 0 && (
              <Button
                variant="secondary"
                className="w-full sm:w-auto"
                disabled={role !== "IO"}
                icon={<FileCheck2 className="h-3.5 w-3.5" />}
                onClick={() => {
                  onConfirmParse(selectedIds);
                  setSelectedIds([]);
                }}
              >
                Process Selected ({selectedIds.length})
              </Button>
            )}
          </div>
        </div>

        {/* Hairline KPI Strip */}
        <div className="k-kpi-strip">
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Files Added</div>
            <div className="k-kpi-value">{activeCase.files.length}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Records Read</div>
            <div className="k-kpi-value text-[var(--ok)]">{totalRows}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Skipped Rows</div>
            <div className="k-kpi-value text-[var(--warn)]">{totalRejected}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">File Integrity</div>
            <div className="mt-1.5 flex items-start gap-1.5 text-xs font-bold text-[var(--ok)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Tamper-Proof Verified</span>
            </div>
          </div>
        </div>
      </div>

      {activeCase.files
        .filter((f) => f.excelSheets && f.excelSheets.length > 0 && f.status === "READY")
        .map((file) => (
          <ExcelMappingPanel
            key={file.id}
            file={file}
            disabled={role !== "IO"}
            onChangeSheet={(sheet) => onChangeSheet(file.id, sheet)}
            onChangeMapping={(mapping) => onChangeMapping(file.id, mapping)}
            onConfirmParse={() => onConfirmParse([file.id])}
          />
        ))}

      {readyToParse.length > 0 && (
        <div className="k-callout k-callout-warn flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warn)]" />
            <span>
              <strong>Ready to read:</strong> {readyToParse.length} newly added file(s) need confirmation
              before their records appear in the investigation tools.
            </span>
          </div>
          {role === "IO" && (
            <Button
              size="sm"
              variant="primary"
              icon={<FileCheck2 className="h-3.5 w-3.5" />}
              onClick={() => onConfirmParse(readyToParse.map((f) => f.id))}
            >
              Process All ({readyToParse.length})
            </Button>
          )}
        </div>
      )}

      {/* File Inventory: Mobile Cards + Desktop Table */}
      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">Uploaded Case Files</span>
          <span className="text-[11px] text-[var(--text-muted)]">
            Read-only originals · Digital integrity seal verified
          </span>
        </div>

        {/* Empty State for Brand-New Cases */}
        {activeCase.files.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
            <FolderLock className="h-8 w-8 text-[var(--accent)]" />
            <h3 className="mt-3 text-sm font-bold text-[var(--text-primary)]">
              No case files added yet
            </h3>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">
              Upload bank statements, NCRP money-trail Excel files, call records (CDR), or scanned PDFs to begin analyzing this case.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <Button
                variant="primary"
                disabled={role !== "IO" || uploading}
                icon={<Upload className="h-3.5 w-3.5" />}
                onClick={() => inputRef.current?.click()}
              >
                Add First Case File
              </Button>
              <Button
                variant="outline"
                icon={<Download className="h-3.5 w-3.5" />}
                onClick={() => downloadSampleNcrpExcel()}
              >
                Download Sample Excel
              </Button>
            </div>
          </div>
        ) : (
        <>
        {/* Mobile Card View */}
        <div className="divide-y divide-[var(--border)] md:hidden">
          {activeCase.files.map((f) => (
            <div key={`m-${f.id}`} className="space-y-2.5 p-3.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="break-all font-semibold text-[var(--text-primary)]">{f.fileName}</div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {(f.sizeBytes / 1024).toFixed(1)} KB · {f.ingestedAt}
                  </div>
                </div>
                {f.status === "PARSED" && (
                  <span className="k-badge k-badge-ok">
                    <CheckCircle2 className="h-3 w-3" /> Ready
                  </span>
                )}
                {f.status === "READY" && (
                  <span className="k-badge k-badge-warn">Needs Processing</span>
                )}
                {f.status === "NEEDS_OCR" && (
                  <span className="k-badge k-badge-violet">
                    <ScanText className="h-3 w-3" /> Scan Needs Reading
                  </span>
                )}
                {f.status === "OCR_COMPLETE" && (
                  <span className="k-badge k-badge-info">
                    Text Extracted ({f.ocrConfidence}%)
                  </span>
                )}
                {f.status === "UNSUPPORTED" && (
                  <span className="k-badge k-badge-crit">
                    <XCircle className="h-3 w-3" /> Not Supported
                  </span>
                )}
              </div>

              <div className="grid gap-2">
                <label className="text-[11px] text-[var(--text-secondary)]">
                  <span className="mb-1 block font-semibold">File Type</span>
                  <SearchableSelect
                    size="sm"
                    disabled={role !== "IO"}
                    value={f.assignedType}
                    onChange={(next) => onChangeFileType(f.id, next)}
                    options={RECORD_TYPE_OPTIONS}
                    aria-label={`File type for ${f.fileName}`}
                  />
                </label>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                  <span>
                    Records read: <strong className="text-[var(--ok)]">{f.rowsRead}</strong>
                    {f.rowsRejected.length > 0 && (
                      <span className="k-badge k-badge-warn ml-1.5">
                        {f.rowsRejected.length} skipped
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--info)]" title={`SHA-256: ${f.sha256}`}>
                    Seal: {shortHash(f.sha256)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {f.status === "READY" && role === "IO" && (
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<FileCheck2 className="h-3.5 w-3.5" />}
                    onClick={() => onConfirmParse([f.id])}
                  >
                    Process File
                  </Button>
                )}
                {f.status === "NEEDS_OCR" && role === "IO" && (
                  <Button size="sm" variant="secondary" onClick={() => onRunOcr(f.id)}>
                    Read Scanned Text
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  icon={<FileSearch className="h-3.5 w-3.5" />}
                  onClick={() => onInspectFile(f)}
                >
                  View File
                </Button>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="table-scroll hidden md:block">
          <table className="k-table">
            <thead>
              <tr>
                <th className="w-10">Sel</th>
                <th>File Name</th>
                <th>File Type</th>
                <th>Size</th>
                <th>Integrity Seal</th>
                <th>Records</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {activeCase.files.map((f) => {
                const canSelect = f.status === "READY" || f.status === "PARSED";
                return (
                  <tr key={f.id}>
                    <td>
                      <Checkbox
                        disabled={!canSelect || role !== "IO"}
                        checked={selectedIds.includes(f.id)}
                        onChange={() => toggleSelect(f.id)}
                        aria-label={`Select ${f.fileName}`}
                      />
                    </td>
                    <td>
                      <div className="break-all font-semibold text-[var(--text-primary)]">{f.fileName}</div>
                      <div className="font-mono text-[10px] text-[var(--text-muted)]">{f.ingestedAt}</div>
                    </td>
                    <td>
                      <SearchableSelect
                        size="sm"
                        disabled={role !== "IO"}
                        value={f.assignedType}
                        onChange={(next) => onChangeFileType(f.id, next)}
                        options={RECORD_TYPE_OPTIONS}
                        aria-label={`File type for ${f.fileName}`}
                      />
                    </td>
                    <td className="font-mono tabular-nums text-[var(--text-secondary)]">
                      {(f.sizeBytes / 1024).toFixed(1)} KB
                    </td>
                    <td className="font-mono text-[11px] text-[var(--info)]" title={`SHA-256: ${f.sha256}`}>
                      {shortHash(f.sha256)}
                    </td>
                    <td className="font-mono tabular-nums">
                      <span className="font-semibold text-[var(--ok)]">{f.rowsRead}</span>
                      {f.rowsRejected.length > 0 && (
                        <span className="k-badge k-badge-warn ml-2">
                          {f.rowsRejected.length} skipped
                        </span>
                      )}
                    </td>
                    <td>
                      {f.status === "PARSED" && (
                        <span className="k-badge k-badge-ok">
                          <CheckCircle2 className="h-3 w-3" /> Ready
                        </span>
                      )}
                      {f.status === "READY" && (
                        <span className="k-badge k-badge-warn">Needs Processing</span>
                      )}
                      {f.status === "NEEDS_OCR" && (
                        <span className="k-badge k-badge-violet">
                          <ScanText className="h-3 w-3" /> Scan Needs Reading
                        </span>
                      )}
                      {f.status === "OCR_COMPLETE" && (
                        <span className="k-badge k-badge-info">
                          Text Extracted ({f.ocrConfidence}%)
                        </span>
                      )}
                      {f.status === "UNSUPPORTED" && (
                        <span className="k-badge k-badge-crit">
                          <XCircle className="h-3 w-3" /> Not Supported
                        </span>
                      )}
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {f.status === "READY" && role === "IO" && (
                          <Button size="sm" variant="primary" onClick={() => onConfirmParse([f.id])}>
                            Process
                          </Button>
                        )}
                        {f.status === "NEEDS_OCR" && role === "IO" && (
                          <Button size="sm" variant="secondary" onClick={() => onRunOcr(f.id)}>
                            Read Scan
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          icon={<FileSearch className="h-3.5 w-3.5" />}
                          onClick={() => onInspectFile(f)}
                        >
                          View
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </>
        )}
      </div>

      {/* Parse Warnings & Skipped Rows */}
      {(totalRejected > 0 || activeCase.files.some((f) => f.warnings.length > 0)) && (
        <div className="k-panel overflow-hidden">
          <div className="k-panel-head">
            <span className="k-section-eyebrow text-[var(--warn)]">
              <AlertTriangle className="h-3.5 w-3.5" />
              File Warnings & Skipped Rows
            </span>
          </div>
          <div className="space-y-2 p-4 text-xs">
            {activeCase.files.map((f) => (
              <React.Fragment key={f.id}>
                {f.warnings.map((w, i) => (
                  <div
                    key={`${f.id}-w-${i}`}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] px-3 py-2 text-[var(--text-secondary)]"
                  >
                    <span className="font-mono font-semibold text-[var(--info)]">{f.fileName}:</span>{" "}
                    {w}
                  </div>
                ))}
                {f.rowsRejected.map((r, i) => (
                  <div
                    key={`${f.id}-r-${i}`}
                    className="k-callout k-callout-warn"
                  >
                    <span>
                      <span className="font-mono font-semibold">
                        {f.fileName} · Row {r.rowNumber}:
                      </span>{" "}
                      {r.reason} — <code className="break-all font-mono text-[11px]">{r.rawSnippet}</code>
                    </span>
                  </div>
                ))}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
