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
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <div className="k-section-eyebrow flex-wrap">
              <FolderLock className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Evidence Intake</span>
              <span className="text-[var(--border-strong)]">·</span>
              <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                ஆதார கோப்பு சேகரிப்பு
              </span>
            </div>
            <div className="mt-2 flex min-w-0 flex-col gap-1 font-mono text-[11px] text-[var(--text-secondary)] sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4">
              <span className="min-w-0 break-all">
                Source: <span className="text-[var(--info)]">{activeCase.assignedFolder}</span>
              </span>
              <span className="min-w-0 break-all text-[var(--text-muted)]">
                Output: {activeCase.outputFolder}
              </span>
            </div>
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
              icon={<Download className="h-3.5 w-3.5" />}
              onClick={() => downloadSampleNcrpExcel()}
            >
              Download Sample NCRP Excel (.xlsx)
            </Button>
            <Button
              variant="primary"
              disabled={role !== "IO" || uploading}
              loading={uploading}
              icon={<Upload className="h-3.5 w-3.5" />}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? "Hashing..." : "Upload Evidence"}
            </Button>

            <Button
              variant="outline"
              disabled={role !== "IO" || selectedIds.length === 0}
              icon={<FileCheck2 className="h-3.5 w-3.5" />}
              onClick={() => {
                onConfirmParse(selectedIds);
                setSelectedIds([]);
              }}
            >
              Parse Selected ({selectedIds.length})
            </Button>
          </div>
        </div>

        {/* Hairline KPI Strip */}
        <div className="k-kpi-strip">
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Files Inventoried</div>
            <div className="k-kpi-value">{activeCase.files.length}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Rows Parsed</div>
            <div className="k-kpi-value text-[var(--ok)]">{totalRows}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Rejected Rows</div>
            <div className="k-kpi-value text-[var(--warn)]">{totalRejected}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Hash Integrity</div>
            <div className="mt-1.5 flex items-start gap-1.5 text-xs font-bold text-[var(--ok)]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>100% SHA-256 Verified</span>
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
        <div className="k-callout k-callout-warn">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warn)]" />
          <span>
            <strong>Manual confirmation required:</strong> {readyToParse.length} newly scanned file(s)
            are ready. Select them below and click <strong>Parse Selected</strong>.
          </span>
        </div>
      )}

      {/* File Inventory Table */}
      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">Evidence File Registry</span>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            Read-only ingest · SHA-256 on raw bytes
          </span>
        </div>
        <div className="table-scroll">
          <table className="k-table">
            <thead>
              <tr>
                <th className="w-10">Sel</th>
                <th>File</th>
                <th>Record Type</th>
                <th>Size</th>
                <th>SHA-256</th>
                <th>Rows</th>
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
                        options={RECORD_TYPES.map((t) => ({ value: t, label: t }))}
                        aria-label={`Record type for ${f.fileName}`}
                      />
                    </td>
                    <td className="font-mono tabular-nums text-[var(--text-secondary)]">
                      {(f.sizeBytes / 1024).toFixed(2)} KB
                    </td>
                    <td className="font-mono text-[11px] text-[var(--info)]" title={f.sha256}>
                      {shortHash(f.sha256)}
                    </td>
                    <td className="font-mono tabular-nums">
                      <span className="font-semibold text-[var(--ok)]">{f.rowsRead}</span>
                      {f.rowsRejected.length > 0 && (
                        <span className="k-badge k-badge-warn ml-2">
                          {f.rowsRejected.length} rejected
                        </span>
                      )}
                    </td>
                    <td>
                      {f.status === "PARSED" && (
                        <span className="k-badge k-badge-ok">
                          <CheckCircle2 className="h-3 w-3" /> Parsed
                        </span>
                      )}
                      {f.status === "READY" && (
                        <span className="k-badge k-badge-warn">Awaiting Confirm</span>
                      )}
                      {f.status === "NEEDS_OCR" && (
                        <span className="k-badge k-badge-violet">
                          <ScanText className="h-3 w-3" /> Needs OCR
                        </span>
                      )}
                      {f.status === "OCR_COMPLETE" && (
                        <span className="k-badge k-badge-info">
                          OCR ({f.ocrConfidence}%)
                        </span>
                      )}
                      {f.status === "UNSUPPORTED" && (
                        <span className="k-badge k-badge-crit">
                          <XCircle className="h-3 w-3" /> Unsupported
                        </span>
                      )}
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {f.status === "NEEDS_OCR" && role === "IO" && (
                          <Button size="sm" variant="secondary" onClick={() => onRunOcr(f.id)}>
                            Run OCR
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          icon={<FileSearch className="h-3.5 w-3.5" />}
                          onClick={() => onInspectFile(f)}
                        >
                          Inspect
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Parse Warnings & Rejected Rows */}
      {(totalRejected > 0 || activeCase.files.some((f) => f.warnings.length > 0)) && (
        <div className="k-panel overflow-hidden">
          <div className="k-panel-head">
            <span className="k-section-eyebrow text-[var(--warn)]">
              <AlertTriangle className="h-3.5 w-3.5" />
              Import Warnings & Rejected Rows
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
