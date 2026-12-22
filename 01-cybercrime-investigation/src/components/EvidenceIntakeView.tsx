"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  FileSearch,
  FolderLock,
  ScanText,
  ShieldCheck,
  Upload,
  XCircle,
} from "lucide-react";
import { shortHash } from "@/lib/crypto";
import { EvidenceFile, EvidenceRecordType, InvestigationCase, UserRole } from "@/lib/types";

interface Props {
  activeCase: InvestigationCase;
  role: UserRole;
  onUploadFile: (file: File) => Promise<void>;
  onChangeFileType: (fileId: string, newType: EvidenceRecordType) => void;
  onConfirmParse: (fileIds: string[]) => void;
  onRunOcr: (fileId: string) => void;
  onInspectFile: (file: EvidenceFile) => void;
}

const RECORD_TYPES: EvidenceRecordType[] = [
  "CDR",
  "IPDR",
  "CAF",
  "BANK",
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
    <div className="space-y-5">
      {/* Header & Folder Banner */}
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              <FolderLock className="h-4 w-4" />
              Read-Only Evidence Folder Intake · ஆதார கோப்பு சேகரிப்பு (FR-3.1 – FR-5.6)
            </div>
            <h2 className="mt-1 text-lg font-bold text-[var(--text-primary)]">
              {activeCase.crimeNumber} — {activeCase.title}
            </h2>
            <p className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
              Assigned Folder (Read-Only):{" "}
              <span className="text-[var(--info)]">{activeCase.assignedFolder}</span>
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
              Output Folder (Excluded from Scans — FR-12.6): {activeCase.outputFolder}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.txt,.json"
              multiple
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <button
              type="button"
              disabled={role !== "IO" || uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Upload className="h-4 w-4" />
              {uploading ? "Hashing & Scanning..." : "Upload CSV / TXT / JSON"}
            </button>

            <button
              type="button"
              disabled={role !== "IO" || selectedIds.length === 0}
              onClick={() => {
                onConfirmParse(selectedIds);
                setSelectedIds([]);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--info)] bg-[var(--info-soft)] px-4 py-2 text-xs font-semibold text-[var(--info)] transition hover:bg-[var(--info-soft)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileCheck2 className="h-4 w-4" />
              Confirm & Parse Selected ({selectedIds.length})
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3">
            <div className="text-[11px] uppercase text-[var(--text-secondary)]">Files Inventoried</div>
            <div className="mt-1 text-xl font-bold text-[var(--text-primary)]">{activeCase.files.length}</div>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3">
            <div className="text-[11px] uppercase text-[var(--text-secondary)]">Structured Rows Parsed</div>
            <div className="mt-1 text-xl font-bold text-emerald-400">{totalRows}</div>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3">
            <div className="text-[11px] uppercase text-[var(--text-secondary)]">Rejected Rows (Logged)</div>
            <div className="mt-1 text-xl font-bold text-amber-400">{totalRejected}</div>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3">
            <div className="text-[11px] uppercase text-[var(--text-secondary)]">SHA-256 Integrity</div>
            <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-emerald-400">
              <ShieldCheck className="h-4 w-4" /> 100% Hashed
            </div>
          </div>
        </div>

        {readyToParse.length > 0 && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              <strong>FR-3.3 Manual Gate:</strong> {readyToParse.length} newly scanned file(s) are
              awaiting your explicit confirmation before parsing. Select them below and click{" "}
              <em>Confirm & Parse Selected</em>.
            </span>
          </div>
        )}
      </div>

      {/* File Inventory Table */}
      <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <div className="border-b border-[var(--border)] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Evidence File Inventory & SHA-256 Registry (FR-3.2, FR-4.1)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--surface-inset)] text-[11px] uppercase text-[var(--text-secondary)]">
              <tr>
                <th className="px-3 py-2.5">Select</th>
                <th className="px-3 py-2.5">File Name</th>
                <th className="px-3 py-2.5">Record Type (Override)</th>
                <th className="px-3 py-2.5">Size</th>
                <th className="px-3 py-2.5">SHA-256 (Raw Bytes)</th>
                <th className="px-3 py-2.5">Rows / Rejected</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {activeCase.files.map((f) => {
                const canSelect = f.status === "READY" || f.status === "PARSED";
                return (
                  <tr key={f.id} className="hover:bg-[var(--surface-hover)]">
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        disabled={!canSelect || role !== "IO"}
                        checked={selectedIds.includes(f.id)}
                        onChange={() => toggleSelect(f.id)}
                        className="h-4 w-4 rounded border-[var(--border-strong)] bg-[var(--bg)] accent-[var(--accent)]"
                      />
                    </td>
                    <td className="px-3 py-2.5 font-medium text-[var(--text-primary)]">
                      <div>{f.fileName}</div>
                      <div className="font-mono text-[10px] text-[var(--text-muted)]">{f.ingestedAt}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        disabled={role !== "IO"}
                        value={f.assignedType}
                        onChange={(e) =>
                          onChangeFileType(f.id, e.target.value as EvidenceRecordType)
                        }
                        className="rounded border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-1 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                      >
                        {RECORD_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[var(--text-secondary)]">
                      {(f.sizeBytes / 1024).toFixed(2)} KB
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-[var(--info)]" title={f.sha256}>
                      {shortHash(f.sha256)}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-semibold text-emerald-400">{f.rowsRead}</span>
                      {f.rowsRejected.length > 0 && (
                        <span className="ml-2 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                          {f.rowsRejected.length} rejected
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      {f.status === "PARSED" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Parsed
                        </span>
                      )}
                      {f.status === "READY" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                          Awaiting Confirm
                        </span>
                      )}
                      {f.status === "NEEDS_OCR" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-medium text-purple-300">
                          <ScanText className="h-3 w-3" /> Needs OCR
                        </span>
                      )}
                      {f.status === "OCR_COMPLETE" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
                          OCR ({f.ocrConfidence}%)
                        </span>
                      )}
                      {f.status === "UNSUPPORTED" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-medium text-rose-300">
                          <XCircle className="h-3 w-3" /> Unsupported (Skipped)
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {f.status === "NEEDS_OCR" && role === "IO" && (
                          <button
                            type="button"
                            onClick={() => onRunOcr(f.id)}
                            className="rounded border border-purple-400/50 bg-purple-500/20 px-2.5 py-1 text-[11px] font-medium text-purple-200 hover:bg-purple-500/30"
                          >
                            Run Local OCR
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onInspectFile(f)}
                          className="inline-flex items-center gap-1 rounded border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
                        >
                          <FileSearch className="h-3.5 w-3.5" /> Inspect
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Parse Warnings & Rejected Rows Summary (FR-5.6) */}
      {(totalRejected > 0 || activeCase.files.some((f) => f.warnings.length > 0)) && (
        <div className="rounded-lg border border-amber-500/30 bg-[var(--surface)] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
            <AlertTriangle className="h-4 w-4" />
            Import Summary — Warnings & Rejected Rows (FR-5.6: Never Discarded Silently)
          </div>
          <div className="mt-3 space-y-2 text-xs">
            {activeCase.files.map((f) => (
              <React.Fragment key={f.id}>
                {f.warnings.map((w, i) => (
                  <div
                    key={`${f.id}-w-${i}`}
                    className="rounded border border-[var(--border)] bg-[var(--surface-inset)] px-3 py-2 text-[var(--text-secondary)]"
                  >
                    <span className="font-mono font-semibold text-[var(--info)]">{f.fileName}:</span>{" "}
                    {w}
                  </div>
                ))}
                {f.rowsRejected.map((r, i) => (
                  <div
                    key={`${f.id}-r-${i}`}
                    className="rounded border border-[var(--warn)]/30 bg-[var(--warn-soft)] px-3 py-2 text-[var(--warn)]"
                  >
                    <span className="font-mono font-semibold">
                      {f.fileName} · Row {r.rowNumber}:
                    </span>{" "}
                    {r.reason} — <code className="text-[var(--warn)]">{r.rawSnippet}</code>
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
