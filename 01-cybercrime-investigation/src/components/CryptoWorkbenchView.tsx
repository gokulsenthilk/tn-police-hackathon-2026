"use client";

import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, Download, Wallet } from "lucide-react";
import { formatInr } from "@/lib/crypto";
import {
  buildCryptoWorkbench,
  cryptoCitation,
  networkLabel,
  roleLabel,
  SAMPLE_CRYPTO_CSV,
  CryptoWalletSummary,
} from "@/lib/cryptoWorkbench";
import { Citation, InvestigationCase, UserRole } from "@/lib/types";
import { Button } from "@/components/ui";

interface Props {
  activeCase: InvestigationCase;
  role: UserRole;
  onUploadFile: (file: File) => Promise<void>;
  onSelectCitation: (citation: Citation) => void;
}

function copyText(value: string) {
  void navigator.clipboard?.writeText(value);
}

function downloadSampleCrypto() {
  const blob = new Blob([SAMPLE_CRYPTO_CSV], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "Crypto_USDT_Sample_Trail.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export default function CryptoWorkbenchView({
  activeCase,
  role,
  onUploadFile,
  onSelectCitation,
}: Props) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const model = useMemo(() => buildCryptoWorkbench(activeCase), [activeCase]);
  const [selected, setSelected] = useState<CryptoWalletSummary | null>(null);
  const walletTx = selected
    ? model.rows.filter((r) => r.fromWallet === selected.address || r.toWallet === selected.address)
    : [];

  if (model.rows.length === 0) {
    return (
      <div className="min-w-0 space-y-4">
        <div className="k-panel p-5">
          <div className="k-section-eyebrow">
            <Wallet className="h-3.5 w-3.5" />
            Crypto / USDT Investigation
          </div>
          <h2 className="mt-3 text-base font-bold">No crypto evidence uploaded yet</h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Upload a CSV or Excel crypto trail with tx hash, network, from/to wallets, token, amount, and fee.
            Case 189 includes seeded USDT demo hops. Missing exchange attribution stays Unattributed.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" icon={<Download className="h-3.5 w-3.5" />} onClick={downloadSampleCrypto}>
              Download Sample Crypto CSV
            </Button>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) await onUploadFile(file);
              }}
            />
            <Button variant="primary" disabled={role !== "IO"} onClick={() => inputRef.current?.click()}>
              Import Crypto CSV / XLSX
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="k-panel overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-4">
          <div>
            <div className="k-section-eyebrow">
              <Wallet className="h-3.5 w-3.5" />
              Crypto / USDT Investigation
              <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                கிரிப்டோ விசாரணை
              </span>
            </div>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              Demo / evidence trail only. Exchange names appear only when present in the source file.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={downloadSampleCrypto}>Download Sample Crypto CSV</Button>
            <input
              ref={inputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) await onUploadFile(file);
              }}
            />
            <Button variant="primary" disabled={role !== "IO"} onClick={() => inputRef.current?.click()}>
              Import Crypto Trail
            </Button>
          </div>
        </div>
        <div className="k-kpi-strip k-kpi-strip-workbench">
          {[
            ["USDT Traced", String(model.kpis.totalUsdt)],
            ["INR Equivalent", model.kpis.totalInr != null ? formatInr(model.kpis.totalInr) : "Not Available / Pending"],
            ["Unique Wallets", String(model.kpis.uniqueWallets)],
            ["Transactions", String(model.kpis.txCount)],
            ["Network Fees", model.kpis.feeSummary],
            ["Exchanges", model.kpis.exchanges.join(", ") || "Unattributed"],
          ].map(([label, value]) => (
            <div key={label} className="k-kpi-cell">
              <div className="k-kpi-label">{label}</div>
              <div className="k-kpi-value break-words text-[0.95rem]">{value}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">Wallet-to-Wallet Flow</span>
        </div>
        <div className="table-scroll p-4">
          <div className="flex min-w-max gap-3">
            {model.hops.map((hop, hopIdx) => (
              <React.Fragment key={hop.role}>
              <div className="w-56 shrink-0 rounded-xl border border-[var(--border)] bg-[var(--surface-inset)] p-3">
                <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{hop.role}</div>
                <div className="space-y-2">
                  {hop.wallets.map((w) => (
                    <button
                      key={w.address}
                      type="button"
                      onClick={() => setSelected(w)}
                      className="block w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 text-left"
                    >
                      <div className="break-all font-mono text-[10px]">{w.address}</div>
                      <div className="mt-1 text-[11px]">{networkLabel(w.network)} · {w.exchange || "Unattributed"}</div>
                    </button>
                  ))}
                </div>
              </div>
              {hopIdx < model.hops.length - 1 && (
                <div className="flex shrink-0 items-center px-1 text-lg text-[var(--accent)]" aria-hidden="true">→</div>
              )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head"><span className="k-section-eyebrow">Wallet & Exchange Table</span></div>
        <div className="table-scroll">
          <table className="k-table">
            <thead>
              <tr>
                <th>Wallet</th>
                <th>Network</th>
                <th>Role</th>
                <th>Exchange</th>
                <th>Received</th>
                <th>Sent</th>
                <th>Tx</th>
                <th>Citation</th>
              </tr>
            </thead>
            <tbody>
              {model.wallets.map((w) => (
                <tr key={w.address} className="cursor-pointer" onClick={() => setSelected(w)}>
                  <td>
                    <div className="flex items-start gap-1">
                      <span className="font-mono text-[11px]" title={w.address}>{w.address.length > 18 ? `${w.address.slice(0, 10)}…${w.address.slice(-6)}` : w.address}</span>
                      <button type="button" aria-label="Copy wallet" onClick={(e) => { e.stopPropagation(); copyText(w.address); }}>
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                  <td>{networkLabel(w.network)}</td>
                  <td>{roleLabel(w.role)}</td>
                  <td>{w.exchange || "Unattributed"}</td>
                  <td>{w.totalReceived}</td>
                  <td>{w.totalSent}</td>
                  <td>{w.txCount}</td>
                  <td>
                    <button type="button" className="font-mono text-[10px] text-[var(--info)]" onClick={(e) => { e.stopPropagation(); onSelectCitation(w.citation); }}>
                      [{w.citation.fileName}, {w.citation.sheetName || "CSV"}, Row {w.citation.rowNumber}]
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head"><span className="k-section-eyebrow">Transaction Trail</span></div>
        <div className="table-scroll">
          <table className="k-table">
            <thead>
              <tr>
                <th>Tx Hash</th>
                <th>Time</th>
                <th>Network</th>
                <th>From → To</th>
                <th>Token</th>
                <th>Fee</th>
                <th>Citation</th>
              </tr>
            </thead>
            <tbody>
              {model.rows.map((r) => {
                const cit = cryptoCitation(activeCase, r);
                return (
                  <tr key={r.txHash}>
                    <td>
                      <div className="flex items-center gap-1 font-mono text-[11px]">
                        {r.txHash.slice(0, 10)}…{r.txHash.slice(-6)}
                        <button type="button" aria-label="Copy tx hash" onClick={() => copyText(r.txHash)}>
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="whitespace-nowrap">{r.timestamp}</td>
                    <td>{networkLabel(r.network)}</td>
                    <td className="break-all font-mono text-[10px]">{r.fromWallet} → {r.toWallet}</td>
                    <td>{r.amount} {r.token}</td>
                    <td>{r.networkFee} {r.feeToken}</td>
                    <td>
                      <button type="button" className="font-mono text-[10px] text-[var(--info)]" onClick={() => onSelectCitation(cit)}>
                        [{r.fileName}, {r.sheetName}, Row {r.rowNumber}]
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {selected && typeof document !== "undefined" && createPortal(
        <div className="inspector-overlay" onClick={() => setSelected(null)}>
          <div className="drawer-enter inspector-drawer" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3.5">
              <div className="min-w-0">
                <div className="text-sm font-bold">Wallet Drill-Down</div>
                <div className="break-all font-mono text-xs text-[var(--info)]">{selected.address}</div>
              </div>
              <Button size="sm" variant="outline" onClick={() => setSelected(null)}>Close</Button>
            </div>
            <div className="space-y-3 overflow-y-auto p-4 text-xs">
              <div>Network: {networkLabel(selected.network)}</div>
              <div>Role: {roleLabel(selected.role)}</div>
              <div>Exchange: {selected.exchange || "Unattributed"}</div>
              <div>Received: {selected.totalReceived} {selected.token}</div>
              <div>Sent: {selected.totalSent} {selected.token}</div>
              {walletTx.map((tx) => (
                <button key={tx.txHash} type="button" className="block w-full rounded-lg border border-[var(--border)] p-2 text-left" onClick={() => onSelectCitation(cryptoCitation(activeCase, tx))}>
                  {tx.timestamp} · {tx.amount} {tx.token} · [{tx.fileName}, {tx.sheetName}, Row {tx.rowNumber}]
                </button>
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
