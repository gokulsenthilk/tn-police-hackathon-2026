"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, FileText, SlidersHorizontal } from "lucide-react";
import { buildCourtReport } from "@/lib/courtReport";
import { exportCourtReportDocx, exportCourtReportPdf } from "@/lib/courtReportExport";
import { BankInfoRequest, Citation, InvestigationCase, UserRole } from "@/lib/types";
import { Button, Checkbox } from "@/components/ui";

interface Props {
  activeCase: InvestigationCase;
  allCases: InvestigationCase[];
  requests: BankInfoRequest[];
  officerName: string;
  role: UserRole;
  onSelectCitation: (citation: Citation) => void;
}

export default function CourtReportView({
  activeCase,
  allCases,
  requests,
  officerName,
  role,
  onSelectCitation,
}: Props) {
  const report = useMemo(
    () => buildCourtReport({ activeCase, allCases, requests, officerName }),
    [activeCase, allCases, requests, officerName]
  );
  const [enabled, setEnabled] = useState<Record<number, boolean>>(
    Object.fromEntries(report.sections.map((s) => [s.id, true]))
  );
  const [showSectionPicker, setShowSectionPicker] = useState(false);
  const [busy, setBusy] = useState<"docx" | "pdf" | null>(null);
  const [exportNote, setExportNote] = useState<string | null>(null);
  const visible = report.sections.filter((s) => enabled[s.id] !== false);

  const setAllSections = (value: boolean) => {
    setEnabled(Object.fromEntries(report.sections.map((s) => [s.id, value])));
  };

  const runExport = async (kind: "docx" | "pdf") => {
    setBusy(kind);
    setExportNote(null);
    try {
      const stamp = activeCase.crimeNumber.replace(/[^\d]/g, "");
      if (kind === "docx") {
        const blob = await exportCourtReportDocx(report, visible, `Court_Report_${stamp}.docx`);
        setExportNote(`Word report downloaded (${(blob.size / 1024).toFixed(1)} KB).`);
      } else {
        const blob = exportCourtReportPdf(report, visible, `Court_Report_${stamp}.pdf`);
        setExportNote(`PDF report downloaded (${(blob.size / 1024).toFixed(1)} KB).`);
      }
    } catch (err) {
      setExportNote(err instanceof Error ? err.message : "Export failed.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="min-w-0 space-y-4">
      <div className="k-panel overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-4">
          <div className="min-w-0 flex-1">
            <div className="k-section-eyebrow flex-wrap">
              <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Court-Ready Investigation Report ({report.sections.length} Sections)</span>
              <span className="text-[var(--border-strong)]">·</span>
              <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                நீதிமன்ற ஆதரவு அறிக்கை
              </span>
            </div>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">{report.generatedNote}</p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Button variant="primary" className="w-full sm:w-auto" disabled={role !== "IO" || busy !== null || visible.length === 0} loading={busy === "docx"} onClick={() => runExport("docx")}>
              Download Word (.docx)
            </Button>
            <Button variant="outline" className="w-full sm:w-auto" disabled={role !== "IO" || busy !== null || visible.length === 0} loading={busy === "pdf"} onClick={() => runExport("pdf")}>
              Download PDF (.pdf)
            </Button>
          </div>
        </div>
        {exportNote && <div className="border-t border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--ok)]">{exportNote}</div>}

        {/* Collapsible Section Customization Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-inset)] px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>
              <strong className="text-[var(--text-primary)]">{visible.length}</strong> of{" "}
              {report.sections.length} sections included
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            icon={showSectionPicker ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            onClick={() => setShowSectionPicker((v) => !v)}
          >
            {showSectionPicker ? "Hide Section Picker" : "Choose Sections"}
          </Button>
        </div>

        {showSectionPicker && (
          <div className="space-y-3 border-t border-[var(--border)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[var(--text-secondary)]">
                Uncheck any sections you want to exclude before downloading.
              </span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setAllSections(true)}>
                  Select All
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setAllSections(false)}>
                  Clear All
                </Button>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {report.sections.map((s) => (
                <label key={s.id} className="flex min-w-0 items-start gap-2 rounded-md border border-[var(--border)] bg-[var(--surface-inset)] p-2.5 text-xs">
                  <Checkbox
                    checked={enabled[s.id] !== false}
                    onChange={() => setEnabled((prev) => ({ ...prev, [s.id]: prev[s.id] === false }))}
                    aria-label={s.title}
                  />
                  <span className="min-w-0">
                    <span className="font-medium text-[var(--text-primary)]">{s.id}. {s.title}</span>
                    <span lang="ta" className="mt-0.5 block font-ta text-[11px] text-[var(--text-muted)]">{s.titleTa}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Quick Jump Strip */}
      {visible.length > 0 && (
        <div className="k-panel flex items-center gap-1.5 overflow-x-auto px-3 py-2.5 text-[11px]">
          <span className="shrink-0 font-semibold text-[var(--text-muted)]">Jump to:</span>
          {visible.map((section) => (
            <a
              key={`jump-${section.id}`}
              href={`#report-section-${section.id}`}
              className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-inset)] px-2.5 py-1 font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {section.id}. {section.title}
            </a>
          ))}
        </div>
      )}

      {visible.length === 0 && (
        <div className="k-callout k-callout-warn">
          <span>No sections selected. Click <strong>Choose Sections</strong> above to include at least one section.</span>
        </div>
      )}

      {visible.map((section) => (
        <div key={section.id} id={`report-section-${section.id}`} className="k-panel overflow-hidden scroll-mt-4">
          <div className="k-panel-head">
            <span className="k-section-eyebrow">{section.id}. {section.title}</span>
          </div>
          <div className="space-y-3 p-4 text-xs">
            {section.paragraphs.map((p) => (
              <p key={p} className="break-words text-[var(--text-secondary)]">{p}</p>
            ))}
            {section.tables.map((table, idx) => (
              <div key={idx} className="table-scroll">
                <table className="k-table">
                  <thead>
                    <tr>{table.headers.map((h) => <th key={h}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {table.rows.map((row, rIdx) => (
                      <tr key={rIdx}>{row.map((cell, cIdx) => <td key={cIdx} className="break-all">{cell}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            {section.citations.slice(0, 6).map((cit, citIdx) => (
              <button
                key={`${section.id}-${cit.id}-${citIdx}`}
                type="button"
                className="mr-2 font-mono text-[10px] text-[var(--info)] hover:underline"
                onClick={() => onSelectCitation(cit)}
              >
                [{cit.fileName}, {cit.sheetName || "n/a"}, Row {cit.rowNumber}]
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
