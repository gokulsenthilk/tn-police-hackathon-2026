"use client";

import React, { useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Columns3 } from "lucide-react";
import { mappingIsComplete, WORKBENCH_FIELDS } from "@/lib/excelIntake";
import { ColumnMapping, EvidenceFile } from "@/lib/types";
import { Button, SearchableSelect } from "@/components/ui";

interface Props {
  file: Pick<
    EvidenceFile,
    "fileName" | "excelSheets" | "excelHeaders" | "excelPreview" | "columnMapping" | "sheetName"
  >;
  disabled?: boolean;
  onChangeSheet: (sheetName: string) => void;
  onChangeMapping: (mapping: ColumnMapping) => void;
  onConfirmParse?: () => void;
}

export default function ExcelMappingPanel({
  file,
  disabled,
  onChangeSheet,
  onChangeMapping,
  onConfirmParse,
}: Props) {
  const mapping = file.columnMapping;
  const headers = file.excelHeaders || [];
  const autoComplete = mapping ? mappingIsComplete(mapping) : false;
  const [expanded, setExpanded] = useState(!autoComplete);
  if (!mapping || !file.excelSheets?.length) return null;

  const headerOptions = [
    { value: "", label: "— Not mapped —" },
    ...headers.map((h) => ({ value: h, label: h })),
  ];

  const isOpen = !autoComplete || expanded;

  return (
    <div className="k-panel overflow-hidden">
      <div className="k-panel-head">
        <span className="k-section-eyebrow">
          <Columns3 className="h-3.5 w-3.5 text-[var(--accent)]" />
          Spreadsheet Columns · {file.fileName}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {autoComplete ? (
            <span className="k-badge k-badge-ok">
              <CheckCircle2 className="h-3 w-3" /> Auto-Matched
            </span>
          ) : (
            <span className="k-badge k-badge-warn">Needs Column Selection</span>
          )}
          {autoComplete && (
            <Button
              size="sm"
              variant="ghost"
              icon={isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              onClick={() => setExpanded((v) => !v)}
            >
              {isOpen ? "Hide Columns" : "Adjust Columns"}
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-4 p-4">
        {!isOpen && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
            <span>
              All required columns on sheet <strong className="text-[var(--text-primary)]">{file.sheetName || file.excelSheets[0]}</strong>{" "}
              were matched automatically. Click <strong>Adjust Columns</strong> only if your Excel uses custom headings.
            </span>
            {onConfirmParse && (
              <Button variant="primary" size="sm" className="w-full sm:w-auto" disabled={disabled} onClick={onConfirmParse}>
                Confirm & Read File
              </Button>
            )}
          </div>
        )}

        {isOpen && (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="min-w-0 text-xs">
                <div className="mb-1 font-semibold text-[var(--text-secondary)]">Excel Sheet</div>
                <SearchableSelect
                  size="sm"
                  disabled={disabled}
                  value={file.sheetName || file.excelSheets[0]}
                  onChange={onChangeSheet}
                  options={file.excelSheets.map((s) => ({ value: s, label: s }))}
                  aria-label="Excel Sheet"
                />
              </label>
              <div className="min-w-0 text-xs text-[var(--text-secondary)]">
                Standard NCRP columns were matched automatically. Only change a dropdown below if your Excel sheet uses different column headings.
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {WORKBENCH_FIELDS.map((field) => (
                <label key={field.key} className="min-w-0 text-xs">
                  <div className="mb-1 font-semibold text-[var(--text-secondary)]">
                    {field.label}
                    {field.required ? " *" : ""}
                  </div>
                  <SearchableSelect
                    size="sm"
                    disabled={disabled}
                    value={mapping[field.key] || ""}
                    onChange={(next) => onChangeMapping({ ...mapping, [field.key]: next })}
                    options={headerOptions}
                    aria-label={field.label}
                  />
                </label>
              ))}
            </div>

            {file.excelPreview && file.excelPreview.length > 0 && (
              <div className="table-scroll rounded-lg border border-[var(--border)]">
                <table className="k-table">
                  <thead>
                    <tr>
                      {headers.map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {file.excelPreview.map((row, idx) => (
                      <tr key={idx}>
                        {headers.map((_, col) => (
                          <td key={col} className="whitespace-nowrap font-mono text-[11px]">
                            {row[col] || "—"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {onConfirmParse && (
              <div className="flex flex-wrap gap-2">
                <Button variant="primary" className="w-full sm:w-auto" disabled={disabled} onClick={onConfirmParse}>
                  Confirm & Read File
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
