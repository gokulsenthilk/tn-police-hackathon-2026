"use client";

import React, { useMemo, useState } from "react";
import {
  BookMarked,
  CheckSquare,
  Download,
  FileText,
  Printer,
  Scale,
  ShieldAlert,
  Square,
  StickyNote,
} from "lucide-react";
import { deriveLegalProvisions } from "@/lib/analytics";
import { buildPrintableHtml } from "@/lib/docGenerator";
import { shortHash } from "@/lib/crypto";
import {
  CaseMemoryNote,
  Citation,
  DocTemplate,
  DocTemplateType,
  GeneratedDocument,
  InvestigationCase,
  InvestigativeStep,
  UserRole,
} from "@/lib/types";

interface Props {
  activeCase: InvestigationCase;
  role: UserRole;
  steps: InvestigativeStep[];
  memoryNotes: CaseMemoryNote[];
  generatedDocs: GeneratedDocument[];
  templates: DocTemplate[];
  legalPanelUnlocked: boolean;
  initialDocType: DocTemplateType;
  onToggleStepApproval: (stepId: string) => void;
  onRequestLegalPanel: () => void;
  onAddMemoryNote: (text: string, tag: CaseMemoryNote["tag"]) => void;
  onGenerateDoc: (params: {
    type: DocTemplateType;
    recipientOrg: string;
    targetEntity: string;
    dateRange: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onSaveTemplate: (name: string, type: DocTemplateType, description: string) => void;
  onSelectCitation: (citation: Citation) => void;
}

export default function CoWorkDocsView({
  activeCase,
  role,
  steps,
  memoryNotes,
  generatedDocs,
  templates,
  legalPanelUnlocked,
  initialDocType,
  onToggleStepApproval,
  onRequestLegalPanel,
  onAddMemoryNote,
  onGenerateDoc,
  onSaveTemplate,
  onSelectCitation,
}: Props) {
  const [docType, setDocType] = useState<DocTemplateType>(initialDocType);
  const [recipientOrg, setRecipientOrg] = useState("Bharti Airtel Ltd / HDFC Bank");
  const [targetEntity, setTargetEntity] = useState(
    activeCase.parsed.cdr[0]?.callingNumber || activeCase.parsed.bank[0]?.accountNumber || ""
  );
  const [dateRange, setDateRange] = useState(`${activeCase.incidentDate} to 2026-12-22`);
  const [docError, setDocError] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<GeneratedDocument | null>(null);

  const [noteText, setNoteText] = useState("");
  const [noteTag, setNoteTag] = useState<CaseMemoryNote["tag"]>("LEAD");
  const [customTplName, setCustomTplName] = useState("");

  const legalProvisions = useMemo(() => deriveLegalProvisions(activeCase), [activeCase]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setDocError(null);
    const res = await onGenerateDoc({
      type: docType,
      recipientOrg,
      targetEntity,
      dateRange,
    });
    if (!res.ok) {
      setDocError(res.error || "Unable to generate document.");
    }
  };

  const downloadDoc = (doc: GeneratedDocument, mode: "doc" | "html" | "txt") => {
    const content =
      mode === "txt" ? doc.content : buildPrintableHtml(doc);
    const mime =
      mode === "doc"
        ? "application/msword"
        : mode === "html"
        ? "text/html"
        : "text/plain";
    const ext = mode === "doc" ? "doc" : mode === "html" ? "html" : "txt";
    const blob = new Blob([content], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc.title.replace(/[^a-zA-Z0-9_-]+/g, "_")}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const openPrintView = (doc: GeneratedDocument) => {
    const html = buildPrintableHtml(doc);
    const w = window.open("", "_blank");
    if (w) {
      w.document.write(html);
      w.document.close();
      w.focus();
      setTimeout(() => w.print(), 300);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        {/* 1. INVESTIGATIVE NEXT STEPS (FR-9.1 & FR-9.2) */}
        <div className="rounded-xl border border-navy-700 bg-navy-900/90 p-5">
          <div className="text-xs font-semibold uppercase tracking-wider text-brass-400">
            Agentic CoWork · Suggested Investigative Next Steps (FR-9.1 & FR-9.2)
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Every recommendation is grounded in a detected case gap or lead and requires explicit IO
            approval.
          </p>
          <div className="mt-3 space-y-2.5">
            {steps.map((s) => (
              <div
                key={s.id}
                className={`rounded-lg border p-3 text-xs transition ${
                  s.approved
                    ? "border-emerald-500/40 bg-emerald-950/20"
                    : "border-navy-800 bg-navy-950/80"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    disabled={role !== "IO"}
                    onClick={() => onToggleStepApproval(s.id)}
                    className="mt-0.5 text-brass-400 hover:text-brass-300 disabled:opacity-40"
                    title="Approve / Unapprove Step"
                  >
                    {s.approved ? (
                      <CheckSquare className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          s.priority === "CRITICAL"
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {s.priority}
                      </span>
                      <span className="font-semibold text-white">{s.title}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-brass-300/90">{s.titleTa}</div>
                    <p className="mt-1 text-slate-300">{s.finding}</p>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectCitation(s.citation)}
                        className="font-mono text-[10px] text-cyber-400 hover:underline"
                      >
                        Source: [File: {s.citation.fileName}, Row {s.citation.rowNumber}]
                      </button>
                      {s.approved && (
                        <span className="text-[10px] text-emerald-400">
                          Approved by {s.approvedBy} ({s.approvedAt})
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. ON-DEMAND INDIAN CYBER-LAW REFERENCE (FR-10.1 & FR-10.2) + CASE MEMORY (FR-11.3) */}
        <div className="space-y-5">
          {/* On-Demand Legal Guidance */}
          <div className="rounded-xl border border-navy-700 bg-navy-900/90 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
                <Scale className="h-4 w-4" />
                On-Demand Indian Cyber-Law Reference (FR-10.1 & FR-10.2)
              </div>
              {!legalPanelUnlocked && (
                <button
                  type="button"
                  onClick={onRequestLegalPanel}
                  className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/25"
                >
                  Request Legal Provisions
                </button>
              )}
            </div>

            {!legalPanelUnlocked ? (
              <p className="mt-2.5 text-xs text-slate-400">
                Per <strong>FR-10.1</strong>, applicable legal provisions (BNS 2023, IT Act 2000,
                BNSS 2023, BSA 2023) are <strong>never raised unprompted</strong>. Click{" "}
                <em>Request Legal Provisions</em> above (or ask in Investigation Chat) to view
                advisory sections mapped to {activeCase.crimeNumber}.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                  <strong>Advisory Only (FR-10.2):</strong> Subject to verification by the TN Police
                  Legal Cell / Public Prosecutor before inclusion in FIR or final report.
                </div>
                {legalProvisions.map((p) => (
                  <div
                    key={p.section}
                    className="rounded-lg border border-navy-800 bg-navy-950/80 p-3 text-xs"
                  >
                    <div className="font-semibold text-white">
                      {p.act} — <span className="text-brass-400">{p.section}</span>
                    </div>
                    <div className="text-[11px] text-cyber-300">{p.title}</div>
                    <p className="mt-1 text-slate-300">{p.supportingFacts}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Case Memory Notes (Isolated Per Case — FR-11.3) */}
          <div className="rounded-xl border border-navy-700 bg-navy-900/90 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyber-400">
              <StickyNote className="h-4 w-4" />
              Case Memory Notes · Isolated to {activeCase.crimeNumber} (FR-11.3)
            </div>
            <div className="mt-3 flex gap-2">
              <select
                value={noteTag}
                onChange={(e) => setNoteTag(e.target.value as CaseMemoryNote["tag"])}
                className="rounded-lg border border-navy-700 bg-navy-950 px-2 py-1.5 text-xs text-slate-200"
              >
                <option value="LEAD">LEAD</option>
                <option value="VERIFIED">VERIFIED</option>
                <option value="GAP">GAP</option>
                <option value="SUPERVISOR_NOTE">SUPERVISOR</option>
              </select>
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add case-specific investigative note..."
                className="flex-1 rounded-lg border border-navy-700 bg-navy-950 px-3 py-1.5 text-xs text-white placeholder-slate-500"
              />
              <button
                type="button"
                disabled={role !== "IO" || !noteText.trim()}
                onClick={() => {
                  onAddMemoryNote(noteText.trim(), noteTag);
                  setNoteText("");
                }}
                className="rounded-lg bg-cyber-500 px-3 py-1.5 text-xs font-semibold text-navy-950 hover:bg-cyber-400 disabled:opacity-40"
              >
                Save
              </button>
            </div>
            <div className="mt-3 max-h-44 space-y-2 overflow-y-auto">
              {memoryNotes.length === 0 ? (
                <p className="text-xs text-slate-500">No case memory notes recorded yet.</p>
              ) : (
                memoryNotes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-lg border border-navy-800 bg-navy-950/70 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="rounded bg-navy-800 px-1.5 py-0.5 font-semibold text-brass-300">
                        {n.tag}
                      </span>
                      <span>
                        {n.author} · {n.createdAt}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-200">{n.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. DRAFT DOCUMENT & REQUISITION GENERATOR (FR-4.3, FR-4.4, FR-12.1–12.6) */}
      <div className="rounded-xl border border-navy-700 bg-navy-900/90 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brass-400">
              <FileText className="h-4 w-4" />
              DRAFT Report, Section 94 BNSS Requisition & Email Generator (FR-4.3, FR-12.1 – FR-12.6)
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Every generated document is watermarked <strong>DRAFT</strong>, SHA-256 hashed,
              versioned (never overwritten), and saved to the separate Output folder. Emails are
              plain-text drafts only (never auto-sent).
            </p>
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            Templates Saved: {templates.length}
          </span>
        </div>

        {role === "ADMIN" && (
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
            <span>
              <strong>FR-1.3 RBAC:</strong> Administrator role cannot generate case documents.
            </span>
          </div>
        )}

        <form onSubmit={handleGenerate} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-[11px] font-medium text-slate-400">Document Type</label>
            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocTemplateType)}
              className="mt-1 w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-xs text-white"
            >
              <option value="INVESTIGATION_REPORT">Investigation Summary Report (FR-4.3)</option>
              <option value="TELECOM_NOTICE_94_BNSS">Section 94 BNSS Telecom Notice</option>
              <option value="BANK_FREEZE_NOTICE_94_BNSS">Section 94/106 BNSS Bank Freeze</option>
              <option value="EMAIL_DRAFT">Official Email Draft (Plain Text)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400">
              Recipient Nodal Officer / Org
            </label>
            <input
              type="text"
              value={recipientOrg}
              onChange={(e) => setRecipientOrg(e.target.value)}
              className="mt-1 w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400">
              Target Mobile / Account / UPI
            </label>
            <input
              type="text"
              value={targetEntity}
              onChange={(e) => setTargetEntity(e.target.value)}
              className="mt-1 w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-400">Date Range</label>
            <input
              type="text"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-navy-700 bg-navy-950 px-3 py-2 text-xs text-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-4">
            <button
              type="submit"
              disabled={role !== "IO"}
              className="inline-flex items-center gap-2 rounded-lg bg-brass-500 px-4 py-2 text-xs font-semibold text-navy-950 hover:bg-brass-400 disabled:opacity-40"
            >
              <FileText className="h-4 w-4" />
              Generate Versioned DRAFT Document
            </button>

            <div className="ml-auto flex items-center gap-2">
              <input
                type="text"
                value={customTplName}
                onChange={(e) => setCustomTplName(e.target.value)}
                placeholder="Save current format as reusable template (FR-12.2)..."
                className="w-64 rounded-lg border border-navy-700 bg-navy-950 px-3 py-1.5 text-xs text-white placeholder-slate-500"
              />
              <button
                type="button"
                disabled={role !== "IO" || !customTplName.trim()}
                onClick={() => {
                  onSaveTemplate(customTplName.trim(), docType, `Custom ${docType} template`);
                  setCustomTplName("");
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-navy-600 bg-navy-850 px-3 py-1.5 text-xs text-slate-200 hover:border-brass-400/60 disabled:opacity-40"
              >
                <BookMarked className="h-3.5 w-3.5" /> Save Template
              </button>
            </div>
          </div>
        </form>

        {docError && (
          <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {docError}
          </div>
        )}

        {/* Versioned Generated Documents List */}
        {generatedDocs.length > 0 && (
          <div className="mt-5 space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Generated Output Folder ({activeCase.outputFolder}) — Versioned Registry (FR-4.4 &
              FR-12.6)
            </div>
            {generatedDocs.map((d) => (
              <div
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-navy-800 bg-navy-950/80 p-3 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                      DRAFT v{d.version}
                    </span>
                    <span className="font-semibold text-white">{d.title}</span>
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-slate-400">
                    SHA-256: {shortHash(d.sha256)} · By: {d.author} · {d.createdAt}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(previewDoc?.id === d.id ? null : d)}
                    className="rounded border border-navy-600 bg-navy-900 px-2.5 py-1 text-[11px] text-slate-200 hover:border-brass-400/60"
                  >
                    {previewDoc?.id === d.id ? "Hide Preview" : "Preview"}
                  </button>
                  {d.format === "EMAIL_PLAIN_TEXT" ? (
                    <button
                      type="button"
                      onClick={() => downloadDoc(d, "txt")}
                      className="inline-flex items-center gap-1 rounded border border-cyber-500/50 bg-cyber-500/15 px-2.5 py-1 text-[11px] text-cyber-300 hover:bg-cyber-500/25"
                    >
                      <Download className="h-3 w-3" /> .TXT
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => downloadDoc(d, "doc")}
                        className="inline-flex items-center gap-1 rounded border border-cyber-500/50 bg-cyber-500/15 px-2.5 py-1 text-[11px] text-cyber-300 hover:bg-cyber-500/25"
                      >
                        <Download className="h-3 w-3" /> .DOC
                      </button>
                      <button
                        type="button"
                        onClick={() => openPrintView(d)}
                        className="inline-flex items-center gap-1 rounded border border-brass-500/50 bg-brass-500/15 px-2.5 py-1 text-[11px] text-brass-300 hover:bg-brass-500/25"
                      >
                        <Printer className="h-3 w-3" /> Print / PDF
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {previewDoc && (
          <div className="mt-4 rounded-xl border border-brass-500/40 bg-navy-950 p-4">
            <div className="mb-2 flex items-center justify-between text-xs text-brass-300">
              <span className="font-semibold">DRAFT Preview — {previewDoc.title}</span>
              <span className="font-mono text-[10px] text-slate-400">
                SHA-256: {previewDoc.sha256}
              </span>
            </div>
            <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg border border-navy-800 bg-navy-900/90 p-4 font-mono text-[11px] leading-relaxed text-slate-200">
              {previewDoc.content}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
