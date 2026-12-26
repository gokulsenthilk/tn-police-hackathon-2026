"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Briefcase, CheckCircle2, Download, Search, Upload } from "lucide-react";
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
  onOpenWalletIntel,
  onDismissLoadResult,
}: Props) {
  const [query, setQuery] = useState("");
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
              <span>Case Management Dashboard</span>
              <span className="text-[var(--border-strong)]">·</span>
              <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                வழக்கு மேலாண்மை பலகை
              </span>
            </div>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              Multi-case overview across loaded seed and uploaded cases. Counts are computed from parsed evidence only.
            </p>
          </div>
          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
            <Button
              variant="outline"
              className="max-w-full"
              icon={<Download className="h-3.5 w-3.5" />}
              data-testid="download-sample-ncrp"
              onClick={() => downloadSampleNcrpExcel()}
            >
              Download Sample NCRP .xlsx
            </Button>
            <Button
              variant="primary"
              className="max-w-full"
              disabled={role !== "IO"}
              icon={<Upload className="h-3.5 w-3.5" />}
              data-testid="upload-ncrp-file"
              onClick={onOpenUpload}
            >
              Upload NCRP file
            </Button>
          </div>
        </div>
        <div className="k-kpi-strip">
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Active / Review Cases</div>
            <div className="k-kpi-value" data-testid="kpi-active-cases">{model.kpis.activeCases}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Total Reported Fraud</div>
            <div className="k-kpi-value" data-testid="kpi-reported-fraud">{formatInr(model.kpis.totalFraudInr)}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Linked Accounts / Suspects</div>
            <div className="k-kpi-value" data-testid="kpi-linked-accounts">{model.kpis.linkedAccountsOrSuspects}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Pending Bank / Telecom</div>
            <div className="k-kpi-value" data-testid="kpi-pending-responses">{model.kpis.pendingResponses}</div>
          </div>
        </div>
      </div>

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
                  ? `, ${loadResult.rowsRejected} rejected (see Evidence Intake for reasons)`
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

      <div className="k-panel overflow-hidden p-4">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Filter by FIR, NCRP ID, title, investigator, or status"
          aria-label="Filter cases"
        />
      </div>

      <div className="hidden min-w-0 lg:block">
        <div className="k-panel overflow-hidden">
          <div className="table-scroll">
            <table className="k-table">
              <thead>
                <tr>
                  <th></th>
                  <th>Case / NCRP</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Investigator</th>
                  <th>Fraud Amount</th>
                  <th>Accounts</th>
                  <th>Txns</th>
                  <th>ATM</th>
                  <th>Crypto</th>
                  <th>Pending</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.caseId}
                    className={highlightedCaseId === r.caseId ? "ncrp-case-highlight" : undefined}
                    data-testid={highlightedCaseId === r.caseId ? "highlighted-case-row" : undefined}
                  >
                    <td>
                      <div className="flex flex-col items-start gap-1">
                        <Button size="sm" variant="primary" onClick={() => onOpenCase(r.caseId)}>
                          Open Case
                        </Button>
                        <button
                          type="button"
                          className="text-[11px] font-semibold text-[var(--info)]"
                          onClick={() => onOpenWalletIntel(r.caseId)}
                        >
                          Wallet Intel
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
                        onClick={() => onOpenWalletIntel(r.caseId)}
                        title="Open Crypto / Wallet Intel"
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
            <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-[var(--text-secondary)]">
              <span>{r.status}</span>
              <span>{r.investigator}</span>
              <span>{formatInr(r.reportedFraudInr)}</span>
              <span>Accounts {r.linkedAccounts}</span>
              <span>Txns {r.financialTxCount}</span>
              <span>ATM {r.atmWithdrawals}</span>
              <span>Crypto wallets {r.cryptoWallets}</span>
              <span>Pending {r.pendingRequests}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" variant="primary" onClick={() => onOpenCase(r.caseId)}>
                Open Case
              </Button>
              <Button size="sm" variant="outline" onClick={() => onOpenWalletIntel(r.caseId)}>
                Wallet Intel · {r.cryptoWallets}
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
