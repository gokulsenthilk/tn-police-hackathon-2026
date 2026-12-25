"use client";

import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Banknote,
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
  const model = useMemo(
    () => buildFinancialWorkbench(activeCase, requests),
    [activeCase, requests]
  );
  const caseRequests = requests.filter((r) => r.caseId === activeCase.id);
  const drill = selectedAccount
    ? model.accounts.find((a) => a.accountNumber === selectedAccount) || null
    : null;
  const drillTxns = drill ? accountTransactions(model, drill.accountNumber) : [];

  const kpis = [
    { label: "Accounts Involved", value: String(model.kpis.accountsInvolved) },
    { label: "Total Reported Loss", value: formatInr(model.kpis.totalReportedLoss) },
    { label: "Total Traced Inflow", value: formatInr(model.kpis.totalTracedInflow) },
    { label: "Onward Transfers", value: formatInr(model.kpis.totalOnwardTransfers) },
    { label: "ATM / Cash Withdrawals", value: formatInr(model.kpis.totalAtmCashWithdrawals) },
    { label: "Amount Held / Frozen", value: formatInr(model.kpis.amountHeldFrozen) },
    { label: "Unresolved Gap", value: formatInr(model.kpis.unresolvedGap) },
    { label: "Transaction Layers", value: String(model.kpis.transactionLayers) },
    { label: "Pending Responses", value: String(model.kpis.pendingResponses) },
    { label: "Report Readiness", value: model.kpis.reportReadiness.replace("_", " ") },
  ];

  return (
    <div className="min-w-0 space-y-4">
      <div className="k-panel overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <div className="k-section-eyebrow flex-wrap">
              <Landmark className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Financial Investigation Workbench</span>
              <span className="text-[var(--border-strong)]">·</span>
              <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                நிதி விசாரணை பணிமனை
              </span>
            </div>
            <p className="mt-2 max-w-3xl text-xs text-[var(--text-secondary)]">
              Layer-aware reconstruction of the NCRP / I4C CFCFRMS money trail. Onward transfers
              count the first dispersion hop once so the same rupees are not added again at every
              later layer. Hold actions create DRAFT Section 94/106 BNSS requests for officer review
              and never freeze accounts automatically.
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
              icon={<Download className="h-3.5 w-3.5" />}
              onClick={() => downloadSampleNcrpExcel()}
            >
              Download Sample NCRP Excel (.xlsx)
            </Button>
            <Button
              variant="primary"
              disabled={role !== "IO"}
              icon={<Upload className="h-3.5 w-3.5" />}
              onClick={() => inputRef.current?.click()}
            >
              Upload Excel Trail
            </Button>
          </div>
        </div>
        <div className="k-kpi-strip k-kpi-strip-workbench">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="k-kpi-cell">
              <div className="k-kpi-label">{kpi.label}</div>
              <div className="k-kpi-value break-words text-[0.95rem]">{kpi.value}</div>
            </div>
          ))}
        </div>
        <div className="border-t border-[var(--border)] px-4 py-2 text-[11px] text-[var(--text-muted)]">
          {model.kpis.reportReadinessLabel}. Unresolved gap = reported loss − amount held/frozen.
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
            Layer-by-Layer Financial Trail
          </span>
        </div>
        <div className="space-y-4 p-4">
          {model.layers.map((bucket) => (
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
                      <span>In {formatInr(acc.amountReceived)}</span>
                      <span>Onward {formatInr(acc.amountTransferredOnward)}</span>
                      <span>ATM/Cash {formatInr(acc.amountWithdrawn)}</span>
                      <span>Held {formatInr(acc.amountHeld)}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">Accounts Register</span>
        </div>
        <div className="table-scroll">
          <table className="k-table">
            <thead>
              <tr>
                <th>Account</th>
                <th>Layer</th>
                <th>Received</th>
                <th>Onward</th>
                <th>Withdrawn</th>
                <th>Held</th>
                <th>Hold Status</th>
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
            Bank & Telecom Request Tracker
          </span>
        </div>
        <div className="table-scroll">
          <table className="k-table">
            <thead>
              <tr>
                <th>Request</th>
                <th>Status</th>
                <th>Approving Officer</th>
                <th>Date Sent</th>
                <th>Response</th>
                <th>Amount Held</th>
                <th>Hold Status</th>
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
                        { value: "DRAFT", label: "DRAFT" },
                        { value: "SENT", label: "SENT" },
                        { value: "RESPONDED", label: "RESPONDED" },
                      ]}
                      aria-label={`Status for ${req.targetLabel}`}
                    />
                  </td>
                  <td className="text-xs">{req.approvingOfficer || "—"}</td>
                  <td className="font-mono text-[11px]">{req.dateSent || "—"}</td>
                  <td className="text-xs">{req.responseReceived || "Pending"}</td>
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
                  <div className="text-sm font-bold">Account Drill-Down</div>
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
                  <div>Layer: {drill.isVictim ? "Victim" : drill.layer}</div>
                  <div>Received: {formatInr(drill.amountReceived)}</div>
                  <div>Onward: {formatInr(drill.amountTransferredOnward)}</div>
                  <div>Withdrawn: {formatInr(drill.amountWithdrawn)}</div>
                  <div>Held: {formatInr(drill.amountHeld)}</div>
                  <div>Unresolved: {formatInr(drill.unresolvedBalance)}</div>
                  <div>Status: {holdBadgeLabel(drill.holdStatus)}</div>
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3">
                  <div className="font-semibold">Bank response / reason</div>
                  <div className="mt-1 text-[var(--text-secondary)]">
                    {drill.bankResponse || "No bank response recorded."}
                  </div>
                </div>
                {role === "IO" && !drill.isVictim && !drill.isCashTerminal && (
                  <Button variant="primary" onClick={() => onCreateHoldRequest(drill)}>
                    Create DRAFT Bank Hold / Info Request
                  </Button>
                )}
                <div>
                  <div className="mb-2 font-semibold">Transaction history</div>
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
