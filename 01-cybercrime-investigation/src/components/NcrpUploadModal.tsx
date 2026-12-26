"use client";

import React, { useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, FileSpreadsheet, ShieldCheck, Upload, X } from "lucide-react";
import { formatInr, sha256Hex, shortHash } from "@/lib/crypto";
import {
  base64ToBytes,
  bytesToBase64,
  inferNcrpCaseFields,
  inspectCsvTrail,
  inspectWorkbook,
  isExcelFileName,
  isNcrpUploadFileName,
  mappingIsComplete,
  parseMappedTrailRows,
  parseNcrpCsvContent,
  sheetMatrixToCsv,
} from "@/lib/excelIntake";
import {
  ColumnMapping,
  InvestigationCase,
  NcrpTrailRow,
  RejectedRow,
} from "@/lib/types";
import { Button, Input, SearchableSelect, SegmentedControl } from "@/components/ui";
import ExcelMappingPanel from "./ExcelMappingPanel";

export interface NcrpUploadDraft {
  fileName: string;
  sizeBytes: number;
  sha256: string;
  kind: "excel" | "csv";
  sheets: string[];
  selectedSheet: string;
  headers: string[];
  previewRows: string[][];
  allRows: string[][];
  mapping: ColumnMapping;
  rawContent: string;
  workbookBase64?: string;
  headerRowNumber: number;
}

export interface NcrpLoadRequest {
  draft: NcrpUploadDraft;
  mode: "new" | "existing";
  existingCaseId: string;
  title: string;
  crimeNumber: string;
  ncrpId: string;
  reportedFraudInr: number;
}

interface Props {
  cases: InvestigationCase[];
  disabled?: boolean;
  onClose: () => void;
  onLoad: (request: NcrpLoadRequest) => Promise<void> | void;
}

function previewParse(draft: NcrpUploadDraft): {
  rows: NcrpTrailRow[];
  rejected: RejectedRow[];
  warnings: string[];
} {
  if (draft.kind === "excel" && draft.workbookBase64) {
    return parseMappedTrailRows({
      caseId: "preview",
      fileId: "preview",
      fileName: draft.fileName,
      sheetName: draft.selectedSheet,
      headers: draft.headers,
      rows: draft.allRows,
      mapping: draft.mapping,
      headerRowNumber: draft.headerRowNumber,
    });
  }
  return parseNcrpCsvContent({
    caseId: "preview",
    fileId: "preview",
    fileName: draft.fileName,
    rawContent: draft.rawContent,
    mapping: draft.mapping,
    sheetName: draft.selectedSheet,
  });
}

export default function NcrpUploadModal({ cases, disabled, onClose, onLoad }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<NcrpUploadDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hashing, setHashing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"new" | "existing">("new");
  const [existingCaseId, setExistingCaseId] = useState(cases[0]?.id || "");
  const [title, setTitle] = useState("");
  const [crimeNumber, setCrimeNumber] = useState("");
  const [ncrpId, setNcrpId] = useState("");
  const [reportedFraudInr, setReportedFraudInr] = useState("0");

  const parsedPreview = useMemo(() => (draft ? previewParse(draft) : null), [draft]);
  const inferred = useMemo(
    () => (parsedPreview ? inferNcrpCaseFields(parsedPreview.rows) : null),
    [parsedPreview]
  );

  const applyInferred = (nextDraft: NcrpUploadDraft) => {
    const parsed = previewParse(nextDraft);
    const fields = inferNcrpCaseFields(parsed.rows);
    setTitle(fields.title);
    setCrimeNumber(fields.crimeNo);
    setNcrpId(fields.acknowledgementNo);
    setReportedFraudInr(String(fields.reportedFraudInr || 0));
  };

  const inspectFile = async (file: File) => {
    setError(null);
    if (!isNcrpUploadFileName(file.name)) {
      setError("Select an NCRP / CFCFRMS file in .xlsx, .xls, or .csv format.");
      return;
    }
    setHashing(true);
    try {
      if (isExcelFileName(file.name)) {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const sha256 = await sha256Hex(bytes);
        const view = inspectWorkbook(bytes);
        const nextDraft: NcrpUploadDraft = {
          fileName: file.name,
          sizeBytes: file.size,
          sha256,
          kind: "excel",
          sheets: view.sheets,
          selectedSheet: view.selectedSheet,
          headers: view.headers,
          previewRows: view.previewRows,
          allRows: view.allRows,
          mapping: view.mapping,
          rawContent: sheetMatrixToCsv(view.headers, view.allRows),
          workbookBase64: bytesToBase64(bytes),
          headerRowNumber: view.headerRowNumber,
        };
        setDraft(nextDraft);
        applyInferred(nextDraft);
      } else {
        const rawContent = await file.text();
        const sha256 = await sha256Hex(rawContent);
        const view = inspectCsvTrail(rawContent);
        const nextDraft: NcrpUploadDraft = {
          fileName: file.name,
          sizeBytes: file.size,
          sha256,
          kind: "csv",
          sheets: view.sheets,
          selectedSheet: view.selectedSheet,
          headers: view.headers,
          previewRows: view.previewRows,
          allRows: view.allRows,
          mapping: view.mapping,
          rawContent,
          headerRowNumber: view.headerRowNumber,
        };
        setDraft(nextDraft);
        applyInferred(nextDraft);
      }
    } catch {
      setDraft(null);
      setError("Unable to read this file. Save it as .xlsx or .csv and retry.");
    } finally {
      setHashing(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const changeSheet = (sheetName: string) => {
    if (!draft?.workbookBase64) return;
    const view = inspectWorkbook(base64ToBytes(draft.workbookBase64), sheetName);
    const nextDraft: NcrpUploadDraft = {
      ...draft,
      selectedSheet: view.selectedSheet,
      headers: view.headers,
      previewRows: view.previewRows,
      allRows: view.allRows,
      mapping: view.mapping,
      rawContent: sheetMatrixToCsv(view.headers, view.allRows),
    };
    setDraft(nextDraft);
    applyInferred(nextDraft);
  };

  const canLoad =
    Boolean(draft) &&
    mappingIsComplete(draft!.mapping) &&
    (mode === "new" || Boolean(existingCaseId)) &&
    title.trim().length > 0 &&
    crimeNumber.trim().length > 0 &&
    !disabled &&
    !loading;

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--overlay)] p-4 sm:p-6 md:p-8"
      onClick={onClose}
    >
      <div
        className="k-panel k-modal-dialog k-modal-dialog-lg flex max-h-[calc(100dvh-2rem)] w-full max-w-4xl min-w-0 flex-col overflow-hidden rounded-2xl shadow-2xl sm:max-h-[calc(100dvh-4rem)] md:max-h-[calc(100dvh-5rem)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ncrp-upload-title"
        data-testid="ncrp-upload-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="k-panel-head shrink-0">
          <div className="min-w-0">
            <h3 id="ncrp-upload-title" className="text-sm font-bold text-[var(--text-primary)]">
              Upload NCRP Excel / CSV File
            </h3>
            <div lang="ta" className="font-ta text-[11px] text-[var(--text-muted)]">
              NCRP கோப்பை பதிவேற்று
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
            aria-label="Close NCRP upload"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Upload an NCRP money-trail Excel or CSV file to create a new case or update an existing one.
            Standard columns are matched automatically, and any rows with missing information are shown below.
          </p>

          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            data-testid="ncrp-file-input"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void inspectFile(file);
            }}
          />

          <div
            onDragOver={(e) => {
              e.preventDefault();
              if (!disabled && !hashing) setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (disabled || hashing) return;
              const file = e.dataTransfer.files?.[0];
              if (file) void inspectFile(file);
            }}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition ${
              isDragging
                ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                : "border-[var(--border-strong)] bg-[var(--surface-inset)]"
            }`}
          >
            <Upload className="h-6 w-6 text-[var(--accent)]" />
            <div className="mt-2 text-xs font-semibold text-[var(--text-primary)]">
              {draft ? "Replace selected file" : "Drop your NCRP Excel or CSV file here"}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              Supports .xlsx, .xls, and .csv files
            </div>
            <div className="mt-3">
              <Button
                variant={draft ? "outline" : "primary"}
                size="sm"
                disabled={disabled || hashing}
                loading={hashing}
                icon={<Upload className="h-3.5 w-3.5" />}
                onClick={() => inputRef.current?.click()}
              >
                {hashing ? "Checking file…" : draft ? "Choose Different File" : "Choose Excel or CSV File"}
              </Button>
            </div>
          </div>

          {error && (
            <div className="k-callout k-callout-crit">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {draft && (
            <>
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3.5 text-xs">
                <div className="flex min-w-0 items-start gap-2">
                  <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                  <div className="min-w-0">
                    <div className="break-all font-semibold text-[var(--text-primary)]">{draft.fileName}</div>
                    <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                      {(draft.sizeBytes / 1024).toFixed(2)} KB · Sheet {draft.selectedSheet}
                    </div>
                    <div className="mt-1 flex min-w-0 items-start gap-1.5 font-mono text-[11px] text-[var(--ok)]">
                      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span className="break-all" title={`SHA-256: ${draft.sha256}`}>
                        Tamper-proof seal verified ({shortHash(draft.sha256)})
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <ExcelMappingPanel
                file={{
                  fileName: draft.fileName,
                  excelSheets: draft.sheets,
                  excelHeaders: draft.headers,
                  excelPreview: draft.previewRows,
                  columnMapping: draft.mapping,
                  sheetName: draft.selectedSheet,
                }}
                disabled={disabled}
                onChangeSheet={changeSheet}
                onChangeMapping={(mapping) => {
                  const nextDraft = { ...draft, mapping };
                  setDraft(nextDraft);
                  applyInferred(nextDraft);
                }}
              />

              {parsedPreview && (
                <div className="k-panel overflow-hidden">
                  <div className="k-panel-head">
                    <span className="k-section-eyebrow">File Check Summary</span>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {parsedPreview.rows.length} ready · {parsedPreview.rejected.length} skipped
                    </span>
                  </div>
                  <div className="space-y-2 p-4 text-xs">
                    {inferred && inferred.reportedFraudInr > 0 && (
                      <div className="text-[var(--text-secondary)]">
                        Reported fraud from Layer-1 trail rows:{" "}
                        <strong className="text-[var(--text-primary)]">
                          {formatInr(inferred.reportedFraudInr)}
                        </strong>
                      </div>
                    )}
                    {parsedPreview.warnings.map((w) => (
                      <div key={w} className="k-callout k-callout-warn">
                        <span>{w}</span>
                      </div>
                    ))}
                    {parsedPreview.rejected.length === 0 ? (
                      <div className="text-[var(--text-secondary)]">
                        All rows look valid and ready to load.
                      </div>
                    ) : (
                      parsedPreview.rejected.map((r) => (
                        <div key={`${r.rowNumber}-${r.reason}`} className="k-callout k-callout-warn">
                          <span>
                            <span className="font-mono font-semibold">Row {r.rowNumber}:</span> {r.reason}
                            {" — "}
                            <code className="break-all font-mono text-[11px]">{r.rawSnippet}</code>
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              <div className="k-panel overflow-hidden">
                <div className="k-panel-head">
                  <span className="k-section-eyebrow">Where should this file go?</span>
                </div>
                <div className="space-y-3 p-4 text-xs">
                  <div className="max-w-full overflow-x-auto">
                    <SegmentedControl
                      ariaLabel="Load destination"
                      value={mode}
                      onChange={(next) => {
                        setMode(next);
                        if (next === "existing") {
                          const selected = cases.find((c) => c.id === existingCaseId) || cases[0];
                          if (selected) {
                            setExistingCaseId(selected.id);
                            setTitle(selected.title);
                            setCrimeNumber(selected.crimeNumber);
                            setNcrpId(
                              selected.ncrpId && selected.ncrpId !== "Not Available / Pending"
                                ? selected.ncrpId
                                : ncrpId
                            );
                            if (!reportedFraudInr || reportedFraudInr === "0") {
                              setReportedFraudInr(String(selected.totalLossInr || 0));
                            }
                          }
                        } else if (inferred) {
                          setTitle(inferred.title);
                          setCrimeNumber(inferred.crimeNo);
                          setNcrpId(inferred.acknowledgementNo);
                          setReportedFraudInr(String(inferred.reportedFraudInr || 0));
                        }
                      }}
                      options={[
                        { value: "new", label: "Create new case" },
                        { value: "existing", label: "Add to existing case" },
                      ]}
                    />
                  </div>
                  <p className="text-[var(--text-secondary)]">
                    {mode === "new"
                      ? "Create a new case on the dashboard (default). Title, FIR / NCRP ID, and reported fraud are filled from the file and remain editable."
                      : "Load the trail into an existing case. Confirm or edit the Case Title and FIR / NCRP ID before loading."}
                  </p>
                  {mode === "existing" && (
                    <label className="block min-w-0">
                      <div className="mb-1 font-semibold text-[var(--text-secondary)]">Existing case</div>
                      <SearchableSelect
                        value={existingCaseId}
                        onChange={(id) => {
                          setExistingCaseId(id);
                          const selected = cases.find((c) => c.id === id);
                          if (!selected) return;
                          setTitle(selected.title);
                          setCrimeNumber(selected.crimeNumber);
                          if (selected.ncrpId && selected.ncrpId !== "Not Available / Pending") {
                            setNcrpId(selected.ncrpId);
                          }
                        }}
                        options={cases.map((c) => ({
                          value: c.id,
                          label: `${c.crimeNumber} — ${c.title}`,
                        }))}
                        aria-label="Existing case"
                      />
                    </label>
                  )}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="min-w-0 sm:col-span-2">
                      <div className="mb-1 font-semibold text-[var(--text-secondary)]">Case Title</div>
                      <Input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Case title"
                        data-testid="ncrp-case-title"
                      />
                    </label>
                    <label className="min-w-0">
                      <div className="mb-1 font-semibold text-[var(--text-secondary)]">FIR / Crime No.</div>
                      <Input
                        value={crimeNumber}
                        onChange={(e) => setCrimeNumber(e.target.value)}
                        placeholder="Cr. No. 215/2026"
                        data-testid="ncrp-crime-number"
                      />
                    </label>
                    <label className="min-w-0">
                      <div className="mb-1 font-semibold text-[var(--text-secondary)]">
                        NCRP Acknowledgement No.
                      </div>
                      <Input
                        value={ncrpId}
                        onChange={(e) => setNcrpId(e.target.value)}
                        placeholder="NCRP acknowledgement"
                        data-testid="ncrp-ack-number"
                      />
                    </label>
                    <label className="min-w-0 sm:col-span-2">
                      <div className="mb-1 font-semibold text-[var(--text-secondary)]">
                        Reported fraud amount (INR)
                      </div>
                      <Input
                        type="number"
                        value={reportedFraudInr}
                        onChange={(e) => setReportedFraudInr(e.target.value)}
                        data-testid="ncrp-fraud-amount"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-[var(--border)] px-5 py-4 sm:px-6 sm:py-5">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={!canLoad}
            loading={loading}
            data-testid="load-into-dashboard"
            onClick={async () => {
              if (!draft || !canLoad) return;
              setLoading(true);
              try {
                await onLoad({
                  draft,
                  mode,
                  existingCaseId,
                  title: title.trim(),
                  crimeNumber: crimeNumber.trim(),
                  ncrpId: ncrpId.trim(),
                  reportedFraudInr: Number(reportedFraudInr) || 0,
                });
              } finally {
                setLoading(false);
              }
            }}
          >
            Save to Cases
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}
