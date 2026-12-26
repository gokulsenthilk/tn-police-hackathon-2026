"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Briefcase, CheckCircle2, Download, Play, Search, Sparkles, Upload, X } from "lucide-react";
import { buildCaseDashboard } from "@/lib/caseDashboard";
import { formatInr } from "@/lib/crypto";
import { downloadSampleNcrpExcel } from "@/lib/excelIntake";
import { BankInfoRequest, InvestigationCase, UserRole } from "@/lib/types";
import { Button, SearchInput } from "@/components/ui";
import NcrpUploadModal, { NcrpLoadRequest } from "./NcrpUploadModal";

export interface NcrpDashboardLoadResult {
  caseId: string;
  crimeNumber: string;
  title: string;
  fileName: string;
  rowsRead: number;
  rowsRejected: number;
  created: boolean;
}

interface Props {
  cases: InvestigationCase[];
  requests: BankInfoRequest[];
  role: UserRole;
  highlightedCaseId?: string | null;
  loadResult?: NcrpDashboardLoadResult | null;
  uploadOpen: boolean;
  onOpenUpload: () => void;
  onCloseUpload: () => void;
  onLoadNcrp: (request: NcrpLoadRequest) => Promise<void> | void;
  onOpenCase: (caseId: string) => void;
  onStartTour?: () => void;
  onOpenEntityFinder?: () => void;
  uiLang?: "en" | "ta";
  onOpenWalletIntel: (caseId: string) => void;
  onDismissLoadResult?: () => void;
}

export default function CaseDashboardView({
  cases,
  requests,
  role,
  highlightedCaseId,
  loadResult,
  uploadOpen,
  onOpenUpload,
  onCloseUpload,
  onLoadNcrp,
  onOpenCase,
  onStartTour,
  onOpenEntityFinder,
  uiLang = "en",
  onOpenWalletIntel,
  onDismissLoadResult,
}: Props) {
  const [query, setQuery] = useState("");
  const [showQuickStart, setShowQuickStart] = useState(true);
  const model = useMemo(() => buildCaseDashboard(cases, requests), [cases, requests]);
  const q = query.trim().toLowerCase();
  const rows = model.rows.filter((r) =>
    !q
      ? true
      : [r.crimeNumber, r.ncrpId, r.title, r.titleTa, r.investigator, r.status]
          .join(" ")
          .toLowerCase()
          .includes(q)
  );

  useEffect(() => {
    if (!loadResult) return;
    const shell = document.querySelector(".view-shell-scroll");
    if (shell) shell.scrollTo({ top: 0, behavior: "smooth" });
  }, [loadResult]);

  return (
    <div className="min-w-0 space-y-4">
      <div className="k-panel overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-4 sm:px-5">
          <div className="min-w-0 flex-1">
            <div className="k-section-eyebrow flex-wrap">
              <Briefcase className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{uiLang === "ta" ? "வழக்கு மேலாண்மை பலகை" : "Case Management Dashboard"}</span>
              <span className="text-[var(--border-strong)]">·</span>
              <span lang={uiLang === "ta" ? "en" : "ta"} className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                {uiLang === "ta" ? "Case Management Dashboard" : "வழக்கு மேலாண்மை பலகை"}
              </span>
            </div>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              Overview of all active and uploaded cybercrime cases. Totals are calculated automatically from verified case files.
            </p>
          </div>
          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
            <Button
              variant="outline"
              className="w-full max-w-full sm:w-auto"
              icon={<Download className="h-3.5 w-3.5" />}
              data-testid="download-sample-ncrp"
              onClick={() => downloadSampleNcrpExcel()}
            >
              Sample NCRP Excel
            </Button>
            <Button
              variant="primary"
              className="w-full max-w-full sm:w-auto"
              disabled={role !== "IO"}
              icon={<Upload className="h-3.5 w-3.5" />}
              data-testid="upload-ncrp-file"
              onClick={onOpenUpload}
            >
              Upload NCRP Excel
            </Button>
          </div>
        </div>
        <div className="k-kpi-strip">
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Active Cases</div>
            <div className="k-kpi-value" data-testid="kpi-active-cases">{model.kpis.activeCases}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Total Loss Reported</div>
            <div className="k-kpi-value" data-testid="kpi-reported-fraud">{formatInr(model.kpis.totalFraudInr)}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Linked Bank Accounts</div>
            <div className="k-kpi-value" data-testid="kpi-linked-accounts">{model.kpis.linkedAccountsOrSuspects}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Pending Bank Replies</div>
            <div className="k-kpi-value" data-testid="kpi-pending-responses">{model.kpis.pendingResponses}</div>
          </div>
        </div>
      </div>

      {showQuickStart && (
        <div className="k-panel overflow-hidden">
          <div className="flex items-start justify-between gap-3 px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span>How to investigate a case in 3 simple steps</span>
            </div>
            <div className="flex items-center gap-1.5">
              {onStartTour && (
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Play className="h-3 w-3" />}
                  onClick={onStartTour}
                >
                  Guided Tour
                </Button>
              )}
              <button
                type="button"
                onClick={() => setShowQuickStart(false)}
                className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                aria-label="Hide quick start guide"
                title="Hide guide"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="grid gap-2 border-t border-[var(--border)] bg-[var(--surface-inset)] p-3 sm:grid-cols-3 sm:gap-3 sm:px-5 sm:py-3.5">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs">
              <div className="font-bold text-[var(--accent)]">1. Open or Upload a Case</div>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                Click any case below, or use <strong>Upload NCRP Excel</strong> to add a new complaint.
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs">
              <div className="font-bold text-[var(--accent)]">2. Ask AI or Check Trails</div>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                Ask questions in English or தமிழ், or open <strong>Investigate</strong> for bank, crypto &amp; call trails.
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs">
              <div className="font-bold text-[var(--accent)]">3. Draft Notices &amp; Report</div>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                Open <strong>Notices &amp; Report</strong> to create bank/telecom notices and download Word/PDF reports.
              </p>
            </div>
          </div>
        </div>
      )}

      {loadResult && (
        <div className="k-callout k-callout-info flex-wrap items-center justify-between gap-3" data-testid="ncrp-load-banner">
          <div className="flex min-w-0 items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ok)]" />
            <div className="min-w-0">
              <div className="font-semibold text-[var(--text-primary)]">
                {loadResult.created ? "New case loaded from NCRP file" : "Existing case updated from NCRP file"}
              </div>
              <div className="mt-0.5 break-words text-[var(--text-secondary)]">
                {loadResult.crimeNumber} · {loadResult.title} · {loadResult.fileName}: {loadResult.rowsRead} row(s)
                parsed
                {loadResult.rowsRejected > 0
                  ? `, ${loadResult.rowsRejected} rejected (see Case Files for reasons)`
                  : ""}
                .
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="primary"
              data-testid="open-loaded-case"
              onClick={() => onOpenCase(loadResult.caseId)}
            >
              Open Case
            </Button>
            {onDismissLoadResult && (
              <Button size="sm" variant="ghost" onClick={onDismissLoadResult}>
                Dismiss
              </Button>
            )}
          </div>
        </div>
      )}

      <div className="k-panel flex flex-col gap-2 overflow-hidden p-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={
              uiLang === "ta"
                ? "FIR, NCRP எண், வழக்கு தலைப்பு அல்லது அதிகாரி பெயரால் வடிகட்டவும்"
                : "Filter cases by FIR, NCRP ID, title, investigator, or status"
            }
            aria-label="Filter cases"
          />
        </div>
        {onOpenEntityFinder && (
          <Button
            variant="outline"
            className="w-full shrink-0 sm:w-auto"
            icon={<Search className="h-3.5 w-3.5" />}
            onClick={onOpenEntityFinder}
          >
            {uiLang === "ta" ? "எண் / கணக்கு தேடு" : "Find Phone / Account / Wallet"}
          </Button>
        )}
      </div>

      <div className="hidden min-w-0 lg:block">
        <div className="k-panel overflow-hidden">
          <div className="table-scroll">
            <table className="k-table">
              <thead>
                <tr>
                  <th></th>
                  <th>Case / NCRP ID</th>
                  <th>Case Title</th>
                  <th>Status</th>
                  <th>Officer</th>
                  <th>Reported Loss</th>
                  <th>Accounts</th>
                  <th>Transactions</th>
                  <th>ATM</th>
                  <th>Crypto Wallets</th>
                  <th>Pending Replies</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.caseId}
                    onClick={() => onOpenCase(r.caseId)}
                    className={`cursor-pointer ${highlightedCaseId === r.caseId ? "ncrp-case-highlight" : ""}`}
                    data-testid={highlightedCaseId === r.caseId ? "highlighted-case-row" : undefined}
                  >
                    <td>
                      <div className="flex flex-col items-start gap-1">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenCase(r.caseId);
                          }}
                        >
                          Open Case
                        </Button>
                        <button
                          type="button"
                          className="text-[11px] font-semibold text-[var(--info)] hover:underline"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenWalletIntel(r.caseId);
                          }}
                        >
                          Crypto Wallets
                        </button>
                      </div>
                    </td>
                    <td>
                      <div className="font-semibold">{r.crimeNumber}</div>
                      <div className="font-mono text-[11px] text-[var(--text-muted)]">{r.ncrpId}</div>
                    </td>
                    <td>
                      <div>{r.title}</div>
                      <div lang="ta" className="font-ta text-[11px] text-[var(--text-muted)]">{r.titleTa}</div>
                    </td>
                    <td>{r.status}</td>
                    <td>{r.investigator}</td>
                    <td>{formatInr(r.reportedFraudInr)}</td>
                    <td>{r.linkedAccounts}</td>
                    <td>{r.financialTxCount}</td>
                    <td>{r.atmWithdrawals}</td>
                    <td>
                      <button
                        type="button"
                        className="rounded-md border border-[var(--border)] bg-[var(--surface-inset)] px-2 py-1 font-semibold text-[var(--info)]"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenWalletIntel(r.caseId);
                        }}
                        title="Open Crypto Wallets"
                      >
                        {r.cryptoWallets}
                      </button>
                    </td>
                    <td>{r.pendingRequests}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="grid gap-3 lg:hidden">
        {rows.map((r) => (
          <div
            key={r.caseId}
            className={`k-panel min-w-0 p-4 ${highlightedCaseId === r.caseId ? "ncrp-case-highlight" : ""}`}
            data-testid={highlightedCaseId === r.caseId ? "highlighted-case-card" : undefined}
          >
            <div className="font-semibold">{r.crimeNumber}</div>
            <div className="font-mono text-[11px] text-[var(--text-muted)]">NCRP {r.ncrpId}</div>
            <div className="mt-1 text-sm">{r.title}</div>
            <div lang="ta" className="font-ta text-xs text-[var(--text-muted)]">{r.titleTa}</div>
            <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-2.5 text-[11px] text-[var(--text-secondary)]">
              <span>Status: <strong className="text-[var(--text-primary)]">{r.status}</strong></span>
              <span>Loss: <strong className="text-[var(--accent)]">{formatInr(r.reportedFraudInr)}</strong></span>
              <span>Officer: {r.investigator}</span>
              <span>Accounts: {r.linkedAccounts}</span>
              <span>Transactions: {r.financialTxCount}</span>
              <span>ATM Withdrawals: {r.atmWithdrawals}</span>
              <span>Crypto Wallets: {r.cryptoWallets}</span>
              <span>Pending Replies: {r.pendingRequests}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="primary" className="flex-1 sm:flex-none" onClick={() => onOpenCase(r.caseId)}>
                Open Case
              </Button>
              <Button size="sm" variant="outline" className="flex-1 sm:flex-none" onClick={() => onOpenWalletIntel(r.caseId)}>
                Crypto Wallets ({r.cryptoWallets})
              </Button>
            </div>
          </div>
        ))}
      </div>
      {rows.length === 0 && (
        <div className="k-callout k-callout-warn">
          <Search className="h-4 w-4" />
          <span>No cases match this filter.</span>
        </div>
      )}

      {uploadOpen && (
        <NcrpUploadModal
          cases={cases}
          disabled={role !== "IO"}
          onClose={onCloseUpload}
          onLoad={onLoadNcrp}
        />
      )}
    </div>
  );
}
