"use client";

import React from "react";
import { Columns3 } from "lucide-react";
import { WORKBENCH_FIELDS } from "@/lib/excelIntake";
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
  if (!mapping || !file.excelSheets?.length) return null;

  const headerOptions = [
    { value: "", label: "— Not mapped —" },
    ...headers.map((h) => ({ value: h, label: h })),
  ];

  return (
    <div className="k-panel overflow-hidden">
      <div className="k-panel-head">
        <span className="k-section-eyebrow">
          <Columns3 className="h-3.5 w-3.5" />
          Column Mapping · {file.fileName}
        </span>
        <span className="font-mono text-[11px] text-[var(--text-muted)]">
          Confirm mapping before parse
        </span>
      </div>
      <div className="space-y-4 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="min-w-0 text-xs">
            <div className="mb-1 font-semibold text-[var(--text-secondary)]">Worksheet</div>
            <SearchableSelect
              size="sm"
              disabled={disabled}
              value={file.sheetName || file.excelSheets[0]}
              onChange={onChangeSheet}
              options={file.excelSheets.map((s) => ({ value: s, label: s }))}
              aria-label="Worksheet"
            />
          </label>
          <div className="min-w-0 text-xs text-[var(--text-secondary)]">
            Auto-detected NCRP / I4C CFCFRMS headers where possible. Remap any custom officer
            column names before Confirm & Parse.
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
            <Button variant="primary" disabled={disabled} onClick={onConfirmParse}>
              Confirm & Parse Mapped Sheet
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
