"use client";

import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Banknote,
  ChevronDown,
  ChevronUp,
  Download,
  Landmark,
  ShieldAlert,
  Upload,
  Wallet,
} from "lucide-react";
import { formatInr } from "@/lib/crypto";
import { downloadSampleNcrpExcel } from "@/lib/excelIntake";
import {
  accountTransactions,
  buildFinancialWorkbench,
  holdBadgeLabel,
  WorkbenchAccount,
} from "@/lib/financialWorkbench";
import {
  BankInfoRequest,
  BankRequestStatus,
  Citation,
  ColumnMapping,
  EvidenceFile,
  InvestigationCase,
  UserRole,
} from "@/lib/types";
import { Button, SearchableSelect } from "@/components/ui";
import ExcelMappingPanel from "./ExcelMappingPanel";

interface Props {
  activeCase: InvestigationCase;
  role: UserRole;
  requests: BankInfoRequest[];
  mappingFile: EvidenceFile | null;
  onUploadFile: (file: File) => Promise<void>;
  onChangeSheet: (fileId: string, sheetName: string) => void;
  onChangeMapping: (fileId: string, mapping: ColumnMapping) => void;
  onConfirmParse: (fileIds: string[]) => void;
  onSelectCitation: (citation: Citation) => void;
  onCreateHoldRequest: (account: WorkbenchAccount) => void;
  onUpdateRequest: (
    requestId: string,
    patch: Partial<Pick<BankInfoRequest, "status" | "approvingOfficer" | "dateSent" | "responseReceived" | "amountHeld" | "holdStatus" | "notes">>
  ) => void;
}

function holdClass(status: WorkbenchAccount["holdStatus"]): string {
  if (status === "FROZEN" || status === "PARTIAL_HOLD") return "k-badge-ok";
  if (status === "PENDING_RESPONSE" || status === "HOLD_REQUESTED") return "k-badge-warn";
  return "k-badge-info";
}

export default function FinancialWorkbenchView({
  activeCase,
  role,
  requests,
  mappingFile,
  onUploadFile,
  onChangeSheet,
  onChangeMapping,
  onConfirmParse,
  onSelectCitation,
  onCreateHoldRequest,
  onUpdateRequest,
}: Props) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null);
  const [showAllKpis, setShowAllKpis] = useState(false);
  const model = useMemo(
    () => buildFinancialWorkbench(activeCase, requests),
    [activeCase, requests]
  );
  const caseRequests = requests.filter((r) => r.caseId === activeCase.id);
  const drill = selectedAccount
    ? model.accounts.find((a) => a.accountNumber === selectedAccount) || null
    : null;
  const drillTxns = drill ? accountTransactions(model, drill.accountNumber) : [];

  const headlineKpis = [
    { label: "Reported Loss", value: formatInr(model.kpis.totalReportedLoss), tone: "text-[var(--accent)]" },
    { label: "Frozen / Held", value: formatInr(model.kpis.amountHeldFrozen), tone: "text-[var(--ok)]" },
    { label: "Still Untraced", value: formatInr(model.kpis.unresolvedGap), tone: "text-[var(--warn)]" },
    { label: "Pending Replies", value: String(model.kpis.pendingResponses), tone: "" },
  ];

  const detailedKpis = [
    { label: "Bank Accounts", value: String(model.kpis.accountsInvolved) },
    { label: "Money Received", value: formatInr(model.kpis.totalTracedInflow) },
    { label: "Transferred Onward", value: formatInr(model.kpis.totalOnwardTransfers) },
    { label: "ATM / Cash Taken", value: formatInr(model.kpis.totalAtmCashWithdrawals) },
    { label: "Transfer Layers", value: String(model.kpis.transactionLayers) },
    { label: "Report Status", value: model.kpis.reportReadiness.replace("_", " ") },
  ];

  return (
    <div className="min-w-0 space-y-4">
      <div className="k-panel overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <div className="k-section-eyebrow flex-wrap">
              <Landmark className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Money Trail</span>
              <span className="text-[var(--border-strong)]">·</span>
              <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                பணப் பாதை விசாரணை
              </span>
            </div>
            <p className="mt-2 max-w-3xl text-xs text-[var(--text-secondary)]">
              Step-by-step view of how stolen money moved across bank accounts. Each transfer is counted once
              so rupees are never double-counted. Hold actions only prepare a DRAFT Section 94/106 BNSS notice
              for officer review — accounts are never frozen automatically.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) await onUploadFile(file);
                if (inputRef.current) inputRef.current.value = "";
              }}
            />
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              icon={<Download className="h-3.5 w-3.5" />}
              onClick={() => downloadSampleNcrpExcel()}
            >
              Sample NCRP Excel
            </Button>
            <Button
              variant="primary"
              className="w-full sm:w-auto"
              disabled={role !== "IO"}
              icon={<Upload className="h-3.5 w-3.5" />}
              onClick={() => inputRef.current?.click()}
            >
              Upload Money Trail Excel
            </Button>
          </div>
        </div>
        <div className="k-kpi-strip">
          {headlineKpis.map((kpi) => (
            <div key={kpi.label} className="k-kpi-cell">
              <div className="k-kpi-label">{kpi.label}</div>
              <div className={`k-kpi-value break-words text-[1rem] ${kpi.tone}`}>{kpi.value}</div>
            </div>
          ))}
        </div>

        {showAllKpis && (
          <div className="grid grid-cols-2 border-t border-[var(--border)] bg-[var(--surface)] sm:grid-cols-3 lg:grid-cols-6">
            {detailedKpis.map((kpi) => (
              <div key={kpi.label} className="border-b border-r border-[var(--border)] px-4 py-3 last:border-r-0">
                <div className="k-kpi-label">{kpi.label}</div>
                <div className="mt-1 break-words font-mono text-sm font-bold text-[var(--text-primary)]">
                  {kpi.value}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] px-4 py-2 text-[11px] text-[var(--text-muted)]">
          <span>
            {model.kpis.reportReadinessLabel}. Still untraced = reported loss minus amount frozen/held.
          </span>
          <Button
            size="sm"
            variant="ghost"
            icon={showAllKpis ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            onClick={() => setShowAllKpis((v) => !v)}
          >
            {showAllKpis ? "Hide extra metrics" : "Show 6 more metrics"}
          </Button>
        </div>
      </div>

      {mappingFile && mappingFile.excelSheets && (
        <ExcelMappingPanel
          file={mappingFile}
          disabled={role !== "IO"}
          onChangeSheet={(sheet) => onChangeSheet(mappingFile.id, sheet)}
          onChangeMapping={(mapping) => onChangeMapping(mappingFile.id, mapping)}
          onConfirmParse={() => onConfirmParse([mappingFile.id])}
        />
      )}

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">
            <Wallet className="h-3.5 w-3.5" />
            Step-by-Step Money Trail
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">
            Click any account to see transactions or draft a notice
          </span>
        </div>
        <div className="space-y-4 p-4">
          {model.layers.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-inset)] px-4 py-8 text-center">
              <Landmark className="mx-auto h-7 w-7 text-[var(--accent)]" />
              <div className="mt-2.5 text-sm font-bold text-[var(--text-primary)]">
                No money trail uploaded for this case yet
              </div>
              <p className="mx-auto mt-1 max-w-md text-xs text-[var(--text-secondary)]">
                Upload an NCRP / CFCFRMS Excel file or bank statement CSV to automatically map account layers and calculate frozen vs. untraced amounts.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={role !== "IO"}
                  icon={<Upload className="h-3.5 w-3.5" />}
                  onClick={() => inputRef.current?.click()}
                >
                  Upload Money Trail Excel
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={<Download className="h-3.5 w-3.5" />}
                  onClick={() => downloadSampleNcrpExcel()}
                >
                  Sample NCRP Excel
                </Button>
              </div>
            </div>
          ) : (
            model.layers.map((bucket) => (
            <div key={bucket.label} className="min-w-0">
              <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {bucket.label}
              </div>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {bucket.accounts.map((acc) => (
                  <button
                    key={acc.accountNumber}
                    type="button"
                    onClick={() => setSelectedAccount(acc.accountNumber)}
                    className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface-inset)] p-3 text-left hover:border-[var(--accent)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="break-all font-mono text-xs font-bold text-[var(--text-primary)]">
                          {acc.accountNumber}
                        </div>
                        <div className="mt-0.5 break-words text-[11px] text-[var(--text-secondary)]">
                          {acc.accountHolder || "Holder unknown"} · {acc.bankName || "Bank unknown"}
                        </div>
                      </div>
                      <span className={`k-badge ${holdClass(acc.holdStatus)}`}>
                        {holdBadgeLabel(acc.holdStatus)}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-[var(--text-secondary)]">
                      <span>Received: {formatInr(acc.amountReceived)}</span>
                      <span>Sent Onward: {formatInr(acc.amountTransferredOnward)}</span>
                      <span>ATM/Cash: {formatInr(acc.amountWithdrawn)}</span>
                      <span>Held: {formatInr(acc.amountHeld)}</span>
                    </div>
                    <div className="mt-2 text-[11px] font-semibold text-[var(--info)]">
                      View transactions & notice →
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))
          )}
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">All Bank Accounts</span>
          <span className="text-[11px] text-[var(--text-muted)]">Tap any account for details</span>
        </div>

        {/* Mobile Cards for Bank Accounts */}
        <div className="divide-y divide-[var(--border)] md:hidden">
          {model.accounts
            .filter((a) => !a.isCashTerminal)
            .map((acc) => (
              <button
                key={`m-acc-${acc.accountNumber}`}
                type="button"
                onClick={() => setSelectedAccount(acc.accountNumber)}
                className="block w-full space-y-2 p-3.5 text-left text-xs transition hover:bg-[var(--surface-hover)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="break-all font-mono font-semibold text-[var(--text-primary)]">
                      {acc.accountNumber}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {acc.accountHolder || "—"} · {acc.bankName || "—"}
                    </div>
                  </div>
                  <span className={`k-badge ${holdClass(acc.holdStatus)}`}>
                    {holdBadgeLabel(acc.holdStatus)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[var(--text-secondary)]">
                  <span>Step: <strong className="text-[var(--text-primary)]">{acc.isVictim ? "Victim" : `Layer ${acc.layer}`}</strong></span>
                  <span>Received: {formatInr(acc.amountReceived)}</span>
                  <span>Sent Onward: {formatInr(acc.amountTransferredOnward)}</span>
                  <span>Held: {formatInr(acc.amountHeld)}</span>
                </div>
              </button>
            ))}
        </div>

        {/* Desktop Table for Bank Accounts */}
        <div className="table-scroll hidden md:block">
          <table className="k-table">
            <thead>
              <tr>
                <th>Account</th>
                <th>Step</th>
                <th>Received</th>
                <th>Sent Onward</th>
                <th>Withdrawn</th>
                <th>Held</th>
                <th>Freeze Status</th>
              </tr>
            </thead>
            <tbody>
              {model.accounts
                .filter((a) => !a.isCashTerminal)
                .map((acc) => (
                  <tr
                    key={acc.accountNumber}
                    className="cursor-pointer"
                    onClick={() => setSelectedAccount(acc.accountNumber)}
                  >
                    <td>
                      <div className="break-all font-semibold">{acc.accountNumber}</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {acc.accountHolder || "—"} · {acc.bankName || "—"}
                      </div>
                    </td>
                    <td>{acc.isVictim ? "Victim" : `L${acc.layer}`}</td>
                    <td className="tabular-nums">{formatInr(acc.amountReceived)}</td>
                    <td className="tabular-nums">{formatInr(acc.amountTransferredOnward)}</td>
                    <td className="tabular-nums">{formatInr(acc.amountWithdrawn)}</td>
                    <td className="tabular-nums">{formatInr(acc.amountHeld)}</td>
                    <td>
                      <span className={`k-badge ${holdClass(acc.holdStatus)}`}>
                        {holdBadgeLabel(acc.holdStatus)}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">
            <Banknote className="h-3.5 w-3.5" />
            Bank & Telecom Requests
          </span>
        </div>

        {/* Mobile Cards for Requests */}
        <div className="divide-y divide-[var(--border)] md:hidden">
          {caseRequests.map((req) => (
            <div key={`m-${req.id}`} className="space-y-2.5 p-3.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-[var(--text-primary)]">{req.targetLabel}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    {req.kind} · {req.accountNumber || req.bankName}
                  </div>
                </div>
                <span className={`k-badge ${holdClass(req.holdStatus)}`}>
                  {holdBadgeLabel(req.holdStatus)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[var(--text-secondary)]">
                <span>Officer: {req.approvingOfficer || "—"}</span>
                <span>Held: {formatInr(req.amountHeld)}</span>
                <span>Sent: {req.dateSent || "Not sent"}</span>
                <span>Reply: {req.responseReceived || "Waiting"}</span>
              </div>
              <label className="block text-[11px] text-[var(--text-secondary)]">
                <span className="mb-1 block font-semibold">Request Status</span>
                <SearchableSelect
                  size="sm"
                  disabled={role !== "IO"}
                  value={req.status}
                  onChange={(next) =>
                    onUpdateRequest(req.id, { status: next as BankRequestStatus })
                  }
                  options={[
                    { value: "DRAFT", label: "Draft (Not Sent)" },
                    { value: "SENT", label: "Sent to Bank" },
                    { value: "RESPONDED", label: "Reply Received" },
                  ]}
                  aria-label={`Status for ${req.targetLabel}`}
                />
              </label>
              <div className="text-[10.5px] text-[var(--warn)]">{req.draftNotice}</div>
            </div>
          ))}
        </div>

        {/* Desktop Table for Requests */}
        <div className="table-scroll hidden md:block">
          <table className="k-table">
            <thead>
              <tr>
                <th>Bank / Target</th>
                <th>Request Status</th>
                <th>Officer</th>
                <th>Date Sent</th>
                <th>Bank Reply</th>
                <th>Amount Held</th>
                <th>Freeze Status</th>
              </tr>
            </thead>
            <tbody>
              {caseRequests.map((req) => (
                <tr key={req.id}>
                  <td>
                    <div className="font-semibold">{req.targetLabel}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {req.kind} · {req.accountNumber || req.bankName}
                    </div>
                    <div className="mt-1 text-[10px] text-[var(--warn)]">{req.draftNotice}</div>
                  </td>
                  <td>
                    <SearchableSelect
                      size="sm"
                      disabled={role !== "IO"}
                      value={req.status}
                      onChange={(next) =>
                        onUpdateRequest(req.id, { status: next as BankRequestStatus })
                      }
                      options={[
                        { value: "DRAFT", label: "Draft (Not Sent)" },
                        { value: "SENT", label: "Sent to Bank" },
                        { value: "RESPONDED", label: "Reply Received" },
                      ]}
                      aria-label={`Status for ${req.targetLabel}`}
                    />
                  </td>
                  <td className="text-xs">{req.approvingOfficer || "—"}</td>
                  <td className="font-mono text-[11px]">{req.dateSent || "—"}</td>
                  <td className="text-xs">{req.responseReceived || "Waiting"}</td>
                  <td className="tabular-nums">{formatInr(req.amountHeld)}</td>
                  <td>
                    <span className={`k-badge ${holdClass(req.holdStatus)}`}>
                      {holdBadgeLabel(req.holdStatus)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {model.missingItems.length > 0 && (
        <div className="k-callout k-callout-warn">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0">
            <div className="font-semibold">Open investigation gaps</div>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              {model.missingItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {drill &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="inspector-overlay" onClick={() => setSelectedAccount(null)}>
            <div
              className="drawer-enter inspector-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Account drill-down"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3.5">
                <div className="min-w-0">
                  <div className="text-sm font-bold">Account Details</div>
                  <div className="break-all font-mono text-xs text-[var(--info)]">{drill.accountNumber}</div>
                </div>
                <Button size="sm" variant="outline" onClick={() => setSelectedAccount(null)}>
                  Close
                </Button>
              </div>
              <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div>Holder: {drill.accountHolder || "—"}</div>
                  <div>Bank: {drill.bankName || "—"}</div>
                  <div>IFSC: {drill.ifsc || "—"}</div>
                  <div>Step: {drill.isVictim ? "Victim" : `Layer ${drill.layer}`}</div>
                  <div>Received: {formatInr(drill.amountReceived)}</div>
                  <div>Sent Onward: {formatInr(drill.amountTransferredOnward)}</div>
                  <div>Withdrawn: {formatInr(drill.amountWithdrawn)}</div>
                  <div>Held: {formatInr(drill.amountHeld)}</div>
                  <div>Untraced: {formatInr(drill.unresolvedBalance)}</div>
                  <div>Status: {holdBadgeLabel(drill.holdStatus)}</div>
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3">
                  <div className="font-semibold">Bank reply / status notes</div>
                  <div className="mt-1 text-[var(--text-secondary)]">
                    {drill.bankResponse || "No bank reply recorded yet."}
                  </div>
                </div>
                {role === "IO" && !drill.isVictim && !drill.isCashTerminal && (
                  <Button variant="primary" className="w-full sm:w-auto" onClick={() => onCreateHoldRequest(drill)}>
                    Draft Bank Hold / Info Notice
                  </Button>
                )}
                <div>
                  <div className="mb-2 font-semibold">Transactions (click any to view proof)</div>
                  <div className="space-y-2">
                    {drillTxns.map((txn) => (
                      <button
                        key={txn.id}
                        type="button"
                        className="block w-full rounded-lg border border-[var(--border)] p-2 text-left"
                        onClick={() => onSelectCitation(txn.citation)}
                      >
                        <div className="font-semibold">
                          {txn.kind} · {formatInr(txn.amount)} · {txn.mode}
                        </div>
                        <div className="break-all text-[11px] text-[var(--text-secondary)]">
                          {txn.sourceAccount} → {txn.beneficiaryAccount} · {txn.dateTime}
                        </div>
                        <div className="mt-1 font-mono text-[10px] text-[var(--info)]">
                          [{txn.citation.fileName}, {txn.citation.sheetName || "Sheet"}, Row{" "}
                          {txn.citation.rowNumber}]
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
