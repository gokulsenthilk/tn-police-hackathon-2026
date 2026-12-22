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
      <div className="rounded-xl border border-navy-700 bg-navy-900/90 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brass-400">
              <FolderLock className="h-4 w-4" />
              Read-Only Evidence Folder Intake · ஆதார கோப்பு சேகரிப்பு (FR-3.1 – FR-5.6)
            </div>
            <h2 className="mt-1 text-lg font-bold text-white">
              {activeCase.crimeNumber} — {activeCase.title}
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-400">
              Assigned Folder (Read-Only):{" "}
              <span className="text-cyber-400">{activeCase.assignedFolder}</span>
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-slate-500">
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
              className="inline-flex items-center gap-2 rounded-lg bg-brass-500 px-4 py-2 text-xs font-semibold text-navy-950 transition hover:bg-brass-400 disabled:cursor-not-allowed disabled:opacity-40"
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
              className="inline-flex items-center gap-2 rounded-lg border border-cyber-500/60 bg-cyber-500/15 px-4 py-2 text-xs font-semibold text-cyber-400 transition hover:bg-cyber-500/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileCheck2 className="h-4 w-4" />
              Confirm & Parse Selected ({selectedIds.length})
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-navy-700/80 bg-navy-950/60 p-3">
            <div className="text-[11px] uppercase text-slate-400">Files Inventoried</div>
            <div className="mt-1 text-xl font-bold text-white">{activeCase.files.length}</div>
          </div>
          <div className="rounded-lg border border-navy-700/80 bg-navy-950/60 p-3">
            <div className="text-[11px] uppercase text-slate-400">Structured Rows Parsed</div>
            <div className="mt-1 text-xl font-bold text-emerald-400">{totalRows}</div>
          </div>
          <div className="rounded-lg border border-navy-700/80 bg-navy-950/60 p-3">
            <div className="text-[11px] uppercase text-slate-400">Rejected Rows (Logged)</div>
            <div className="mt-1 text-xl font-bold text-amber-400">{totalRejected}</div>
          </div>
          <div className="rounded-lg border border-navy-700/80 bg-navy-950/60 p-3">
            <div className="text-[11px] uppercase text-slate-400">SHA-256 Integrity</div>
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
      <div className="overflow-hidden rounded-xl border border-navy-700 bg-navy-900/90">
        <div className="border-b border-navy-700 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-300">
          Evidence File Inventory & SHA-256 Registry (FR-3.2, FR-4.1)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-navy-950/80 text-[11px] uppercase text-slate-400">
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
            <tbody className="divide-y divide-navy-800">
              {activeCase.files.map((f) => {
                const canSelect = f.status === "READY" || f.status === "PARSED";
                return (
                  <tr key={f.id} className="hover:bg-navy-800/40">
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        disabled={!canSelect || role !== "IO"}
                        checked={selectedIds.includes(f.id)}
                        onChange={() => toggleSelect(f.id)}
                        className="h-4 w-4 rounded border-navy-600 bg-navy-950 accent-brass-500"
                      />
                    </td>
                    <td className="px-3 py-2.5 font-medium text-white">
                      <div>{f.fileName}</div>
                      <div className="font-mono text-[10px] text-slate-500">{f.ingestedAt}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        disabled={role !== "IO"}
                        value={f.assignedType}
                        onChange={(e) =>
                          onChangeFileType(f.id, e.target.value as EvidenceRecordType)
                        }
                        className="rounded border border-navy-600 bg-navy-950 px-2 py-1 text-xs text-slate-200 focus:border-brass-400 focus:outline-none"
                      >
                        {RECORD_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-300">
                      {(f.sizeBytes / 1024).toFixed(2)} KB
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-cyber-400" title={f.sha256}>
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
                          className="inline-flex items-center gap-1 rounded border border-navy-600 bg-navy-850 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:border-brass-400/60"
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
        <div className="rounded-xl border border-amber-500/30 bg-navy-900/90 p-4">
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
                    className="rounded border border-navy-700 bg-navy-950/70 px-3 py-2 text-slate-300"
                  >
                    <span className="font-mono font-semibold text-cyber-400">{f.fileName}:</span>{" "}
                    {w}
                  </div>
                ))}
                {f.rowsRejected.map((r, i) => (
                  <div
                    key={`${f.id}-r-${i}`}
                    className="rounded border border-amber-500/30 bg-amber-950/20 px-3 py-2 text-amber-200"
                  >
                    <span className="font-mono font-semibold">
                      {f.fileName} · Row {r.rowNumber}:
                    </span>{" "}
                    {r.reason} — <code className="text-amber-300/80">{r.rawSnippet}</code>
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
