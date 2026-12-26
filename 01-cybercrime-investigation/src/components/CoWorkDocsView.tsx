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
import { Button, ButtonGroup, Input, SearchableSelect } from "@/components/ui";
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
    const content = mode === "txt" ? doc.content : buildPrintableHtml(doc);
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
    <div className="min-w-0 space-y-4">
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        {/* 1. INVESTIGATIVE NEXT STEPS */}
        <div className="k-panel overflow-hidden">
          <div className="k-panel-head">
            <div>
              <div className="k-section-eyebrow">Recommended Next Steps</div>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                Based on missing details found in case files. Tick to mark officer approval.
              </p>
            </div>
            <span className="k-badge font-mono">
              {steps.filter((s) => s.approved).length}/{steps.length} approved
            </span>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {steps.map((s) => (
              <div
                key={s.id}
                className={`p-4 text-xs transition ${
                  s.approved ? "bg-[var(--ok-soft)]" : "bg-[var(--surface)]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    disabled={role !== "IO"}
                    onClick={() => onToggleStepApproval(s.id)}
                    className="mt-0.5 text-[var(--text-muted)] transition hover:text-[var(--accent)] disabled:opacity-40"
                    title="Approve / Unapprove Step"
                  >
                    {s.approved ? (
                      <CheckSquare className="h-4 w-4 text-[var(--ok)]" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={
                          s.priority === "CRITICAL"
                            ? "k-badge k-badge-crit"
                            : "k-badge k-badge-warn"
                        }
                      >
                        {s.priority}
                      </span>
                      <span className="min-w-0 break-words font-semibold text-[var(--text-primary)]">{s.title}</span>
                    </div>
                    <div lang="ta" className="font-ta mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {s.titleTa}
                    </div>
                    <p className="mt-1.5 leading-relaxed text-[var(--text-secondary)]">{s.finding}</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectCitation(s.citation)}
                        className="max-w-full break-all text-left font-mono text-[10.5px] text-[var(--info)] hover:underline"
                      >
                        {s.citation.fileName}:{s.citation.rowNumber}
                      </button>
                      {s.approved && (
                        <span className="text-[10.5px] font-medium text-[var(--ok)]">
                          Approved by {s.approvedBy} · {s.approvedAt}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. ON-DEMAND LEGAL REFERENCE + CASE MEMORY */}
        <div className="space-y-4">
          <div className="k-panel overflow-hidden">
            <div className="k-panel-head">
              <span className="k-section-eyebrow">
                <Scale className="h-3.5 w-3.5 text-[var(--warn)]" />
                Applicable Cyber Laws (On Request)
              </span>
              {!legalPanelUnlocked && (
                <Button size="sm" variant="outline" onClick={onRequestLegalPanel}>
                  Show Legal Sections
                </Button>
              )}
            </div>

            <div className="p-4">
              {!legalPanelUnlocked ? (
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  Relevant legal sections (BNS 2023, IT Act 2000, BNSS 2023, BSA 2023) are kept hidden
                  until you request them. Click <strong>Show Legal Sections</strong> above to view advisory
                  sections for {activeCase.crimeNumber}.
                </p>
              ) : (
                <div className="space-y-2.5">
                  <div className="k-callout k-callout-warn">
                    <span>
                      <strong>Advisory only:</strong> Verify with the Legal Cell or Public Prosecutor
                      before inclusion in an FIR or final report.
                    </span>
                  </div>
                  {legalProvisions.map((p) => (
                    <div
                      key={p.section}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3 text-xs"
                    >
                      <div className="font-semibold text-[var(--text-primary)]">
                        {p.act} — <span className="text-[var(--accent)]">{p.section}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-[var(--info)]">
                        {p.title}
                      </div>
                      <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">
                        {p.supportingFacts}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Case Memory Notes */}
          <div className="k-panel overflow-hidden">
            <div className="k-panel-head">
              <span className="k-section-eyebrow">
                <StickyNote className="h-3.5 w-3.5 text-[var(--info)]" />
                Officer Case Notes
              </span>
              <span className="font-mono text-[10.5px] text-[var(--text-muted)]">
                Saved only for {activeCase.crimeNumber}
              </span>
            </div>
            <div className="p-4">
              <div className="flex flex-col gap-2 sm:flex-row">
                <SearchableSelect
                  fullWidth={false}
                  className="w-full sm:w-[155px]"
                  value={noteTag}
                  onChange={setNoteTag}
                  options={[
                    { value: "LEAD", label: "Lead / Clue" },
                    { value: "VERIFIED", label: "Verified Fact" },
                    { value: "GAP", label: "Missing Info" },
                    { value: "SUPERVISOR_NOTE", label: "Supervisor Note" },
                  ]}
                  aria-label="Note category"
                />
                <Input
                  type="text"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add case-specific investigative note..."
                  className="min-w-0 flex-1"
                />
                <Button
                  variant="secondary"
                  disabled={role !== "IO" || !noteText.trim()}
                  onClick={() => {
                    onAddMemoryNote(noteText.trim(), noteTag);
                    setNoteText("");
                  }}
                >
                  Save
                </Button>
              </div>
              <div className="mt-3 max-h-48 space-y-2 overflow-y-auto">
                {memoryNotes.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    No officer notes added yet.
                  </p>
                ) : (
                  memoryNotes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1 text-[10.5px] text-[var(--text-muted)]">
                        <span className="k-badge k-badge-accent">{n.tag}</span>
                        <span className="min-w-0 break-all font-mono">
                          {n.author} · {n.createdAt}
                        </span>
                      </div>
                      <p className="mt-1.5 break-words text-[var(--text-primary)]">{n.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. DRAFT DOCUMENT & REQUISITION GENERATOR */}
      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <div>
            <div className="k-section-eyebrow">
              <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
              Draft Official Notices & Reports
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Every generated document is clearly marked <strong>DRAFT</strong>, tamper-proof sealed, and saved separately so original files are never touched.
            </p>
          </div>
          <span className="k-badge font-mono">{templates.length} templates</span>
        </div>

        <div className="p-4 sm:p-5">
          {role === "ADMIN" && (
            <div className="k-callout k-callout-crit mb-4">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--crit)]" />
              <span>
                <strong>System Admin mode active:</strong> Switch to <strong>Officer</strong> in the
                top-right menu to create case documents.
              </span>
            </div>
          )}

          <form onSubmit={handleGenerate} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                Document Type
              </label>
              <div className="mt-1">
                <SearchableSelect
                  value={docType}
                  onChange={setDocType}
                  options={[
                    { value: "INVESTIGATION_REPORT", label: "Investigation Summary Report" },
                    { value: "TELECOM_NOTICE_94_BNSS", label: "Section 94 BNSS Telecom Notice" },
                    { value: "BANK_FREEZE_NOTICE_94_BNSS", label: "Section 94/106 BNSS Bank Freeze" },
                    { value: "EMAIL_DRAFT", label: "Official Email Draft (Plain Text)" },
                  ]}
                  aria-label="Document Type"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                Recipient Nodal Officer / Org
              </label>
              <Input
                type="text"
                value={recipientOrg}
                onChange={(e) => setRecipientOrg(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                Target Mobile / Account / UPI
              </label>
              <Input
                type="text"
                value={targetEntity}
                onChange={(e) => setTargetEntity(e.target.value)}
                className="mt-1 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                Date Range
              </label>
              <Input
                type="text"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="mt-1 font-mono"
              />
            </div>

            <div className="flex flex-col gap-2 pt-1 sm:col-span-2 sm:flex-row sm:flex-wrap sm:items-center lg:col-span-4">
              <Button
                type="submit"
                variant="primary"
                className="w-full sm:w-auto"
                disabled={role !== "IO"}
                icon={<FileText className="h-3.5 w-3.5" />}
              >
                Create Draft Document
              </Button>

              <div className="flex w-full min-w-0 flex-col gap-2 sm:ml-auto sm:w-auto sm:flex-row sm:items-center">
                <Input
                  type="text"
                  value={customTplName}
                  onChange={(e) => setCustomTplName(e.target.value)}
                  placeholder="Save format as template..."
                  className="w-full sm:w-56"
                />
                <Button
                  variant="outline"
                  disabled={role !== "IO" || !customTplName.trim()}
                  icon={<BookMarked className="h-3.5 w-3.5" />}
                  onClick={() => {
                    onSaveTemplate(customTplName.trim(), docType, `Custom ${docType} template`);
                    setCustomTplName("");
                  }}
                >
                  Save Template
                </Button>
              </div>
            </div>
          </form>

          {docError && (
            <div className="k-callout k-callout-crit mt-3">
              <span>{docError}</span>
            </div>
          )}

          {/* Versioned Generated Documents List */}
          {generatedDocs.length > 0 && (
            <div className="mt-5 space-y-2 border-t border-[var(--border)] pt-4">
              <div className="flex flex-col gap-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
                <span>Saved Draft Documents</span>
                <span className="break-all font-mono normal-case">{activeCase.outputFolder}</span>
              </div>
              {generatedDocs.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="k-badge k-badge-warn font-mono">DRAFT v{d.version}</span>
                      <span className="break-words font-semibold text-[var(--text-primary)]">{d.title}</span>
                    </div>
                    <div className="mt-1 break-all font-mono text-[10px] text-[var(--text-muted)]">
                      SHA-256: {shortHash(d.sha256)} · {d.author} · {d.createdAt}
                    </div>
                  </div>
                  <ButtonGroup>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setPreviewDoc(previewDoc?.id === d.id ? null : d)}
                    >
                      {previewDoc?.id === d.id ? "Hide" : "Preview"}
                    </Button>
                    {d.format === "EMAIL_PLAIN_TEXT" ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        icon={<Download className="h-3 w-3" />}
                        onClick={() => downloadDoc(d, "txt")}
                      >
                        .TXT
                      </Button>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={<Download className="h-3 w-3" />}
                          onClick={() => downloadDoc(d, "doc")}
                        >
                          .DOC
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          icon={<Printer className="h-3 w-3" />}
                          onClick={() => openPrintView(d)}
                        >
                          Print
                        </Button>
                      </>
                    )}
                  </ButtonGroup>
                </div>
              ))}
            </div>
          )}

          {previewDoc && (
            <div className="mt-4 overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--surface-inset)]">
              <div className="flex flex-col gap-1 border-b border-[var(--border)] px-4 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between">
                <span className="break-words font-semibold text-[var(--text-primary)]">
                  Preview — {previewDoc.title}
                </span>
                <span className="break-all font-mono text-[10px] text-[var(--text-muted)]">
                  SHA-256: {previewDoc.sha256}
                </span>
              </div>
              <pre className="max-h-96 overflow-auto whitespace-pre-wrap break-words p-4 font-mono text-[11px] leading-relaxed text-[var(--text-primary)]">
                {previewDoc.content}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
