"use client";

import React, { useMemo, useState } from "react";
import { Briefcase, Search } from "lucide-react";
import { buildCaseDashboard } from "@/lib/caseDashboard";
import { formatInr } from "@/lib/crypto";
import { BankInfoRequest, InvestigationCase } from "@/lib/types";
import { Button, SearchInput } from "@/components/ui";

interface Props {
  cases: InvestigationCase[];
  requests: BankInfoRequest[];
  onOpenCase: (caseId: string) => void;
}

export default function CaseDashboardView({ cases, requests, onOpenCase }: Props) {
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

  return (
    <div className="min-w-0 space-y-4">
      <div className="k-panel overflow-hidden">
        <div className="px-4 py-4 sm:px-5">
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
        <div className="k-kpi-strip">
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Active / Review Cases</div>
            <div className="k-kpi-value">{model.kpis.activeCases}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Total Reported Fraud</div>
            <div className="k-kpi-value">{formatInr(model.kpis.totalFraudInr)}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Linked Accounts / Suspects</div>
            <div className="k-kpi-value">{model.kpis.linkedAccountsOrSuspects}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">Pending Bank / Telecom</div>
            <div className="k-kpi-value">{model.kpis.pendingResponses}</div>
          </div>
        </div>
      </div>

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
                  <tr key={r.caseId}>
                    <td>
                      <Button size="sm" variant="primary" onClick={() => onOpenCase(r.caseId)}>
                        Open Case
                      </Button>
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
                    <td>{r.cryptoWallets}</td>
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
          <div key={r.caseId} className="k-panel min-w-0 p-4">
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
            <Button className="mt-3" size="sm" variant="primary" onClick={() => onOpenCase(r.caseId)}>
              Open Case
            </Button>
          </div>
        ))}
      </div>
      {rows.length === 0 && (
        <div className="k-callout k-callout-warn">
          <Search className="h-4 w-4" />
          <span>No cases match this filter.</span>
        </div>
      )}
    </div>
  );
}
