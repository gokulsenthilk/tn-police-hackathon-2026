"use client";

import React, { useMemo, useState } from "react";
import { FileText } from "lucide-react";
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
  const [busy, setBusy] = useState<"docx" | "pdf" | null>(null);
  const [exportNote, setExportNote] = useState<string | null>(null);
  const visible = report.sections.filter((s) => enabled[s.id] !== false);

  const runExport = async (kind: "docx" | "pdf") => {
    setBusy(kind);
    setExportNote(null);
    try {
      const stamp = activeCase.crimeNumber.replace(/[^\d]/g, "");
      if (kind === "docx") {
        const blob = await exportCourtReportDocx(report, visible, `Court_Report_${stamp}.docx`);
        setExportNote(`DOCX generated (${blob.size} bytes).`);
      } else {
        const blob = exportCourtReportPdf(report, visible, `Court_Report_${stamp}.pdf`);
        setExportNote(`PDF generated (${blob.size} bytes).`);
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
          <div className="min-w-0">
            <div className="k-section-eyebrow">
              <FileText className="h-3.5 w-3.5" />
              18-Section Court-Supporting Report
              <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                நீதிமன்ற ஆதரவு அறிக்கை
              </span>
            </div>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">{report.generatedNote}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" disabled={role !== "IO" || busy !== null} loading={busy === "docx"} onClick={() => runExport("docx")}>
              Download .docx
            </Button>
            <Button variant="outline" disabled={role !== "IO" || busy !== null} loading={busy === "pdf"} onClick={() => runExport("pdf")}>
              Download .pdf
            </Button>
          </div>
        </div>
        {exportNote && <div className="border-t border-[var(--border)] px-4 py-2 text-xs">{exportNote}</div>}
      </div>

      <div className="k-panel overflow-hidden p-4">
        <div className="k-section-eyebrow mb-3">Section Toggles</div>
        <div className="grid gap-2 sm:grid-cols-2">
          {report.sections.map((s) => (
            <label key={s.id} className="flex min-w-0 items-start gap-2 text-xs">
              <Checkbox
                checked={enabled[s.id] !== false}
                onChange={() => setEnabled((prev) => ({ ...prev, [s.id]: prev[s.id] === false }))}
                aria-label={s.title}
              />
              <span>
                {s.id}. {s.title}
                <span lang="ta" className="mt-0.5 block font-ta text-[var(--text-muted)]">{s.titleTa}</span>
              </span>
            </label>
          ))}
        </div>
      </div>

      {visible.map((section) => (
        <div key={section.id} className="k-panel overflow-hidden">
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
                className="mr-2 font-mono text-[10px] text-[var(--info)]"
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
