"use client";

import React, { useMemo, useState } from "react";
import { Copy } from "lucide-react";
import { formatInr } from "@/lib/crypto";
import {
  formatTokenAndInr,
  shortAddress,
  WalletIntelRecord,
} from "@/lib/cryptoIntel";
import { Citation, UserRole, WalletAlertKind } from "@/lib/types";
import { Button, Input } from "@/components/ui";

interface Props {
  intel: WalletIntelRecord;
  role: UserRole;
  onClose: () => void;
  onCopy: (value: string) => void;
  onSelectCitation: (citation: Citation) => void;
  onInspectAddress: (address: string) => void;
  onEditEntity: (address: string, label: string) => void;
  onCreateAlert: (params: {
    address: string;
    kind: WalletAlertKind;
    thresholdAmount: number | null;
    note: string;
  }) => void;
  onTraceAddress: (address: string) => void;
  onVisualize: (address: string) => void;
}

function copySafe(value: string, onCopy: (value: string) => void) {
  onCopy(value);
}

export default function CryptoWalletIntelPanel({
  intel,
  role,
  onClose,
  onCopy,
  onSelectCitation,
  onInspectAddress,
  onEditEntity,
  onCreateAlert,
  onTraceAddress,
  onVisualize,
}: Props) {
  const [flowTab, setFlowTab] = useState<"IN" | "OUT">("IN");
  const [editOpen, setEditOpen] = useState(false);
  const [alertOpen, setAlertOpen] = useState(false);
  const [labelDraft, setLabelDraft] = useState(intel.investigatorLabel || intel.evidenceEntity || "");
  const [alertKind, setAlertKind] = useState<WalletAlertKind>("OUTBOUND");
  const [alertThreshold, setAlertThreshold] = useState("");
  const [alertNote, setAlertNote] = useState("Watch outbound movement on this wallet");

  const chart = useMemo(() => {
    const points = intel.balanceOverTime;
    if (!points.length) return null;
    const values = points.map((p) => p.netHeld);
    const min = Math.min(0, ...values);
    const max = Math.max(0, ...values);
    const span = max - min || 1;
    const w = 320;
    const h = 120;
    const coords = points.map((p, i) => {
      const x = points.length === 1 ? w / 2 : (i / (points.length - 1)) * (w - 16) + 8;
      const y = h - 12 - ((p.netHeld - min) / span) * (h - 24);
      return { x, y, ...p };
    });
    const line = coords.map((c) => `${c.x},${c.y}`).join(" ");
    const area = `8,${h - 12} ${line} ${coords[coords.length - 1].x},${h - 12}`;
    return { w, h, coords, line, area, min, max };
  }, [intel.balanceOverTime]);

  const maxHolding = Math.max(...intel.holdings.map((h) => Math.max(h.received, h.sent, 1)), 1);
  const flowRows = flowTab === "IN" ? intel.inflows : intel.outflows;

  if (!intel.found) {
    return (
      <div className="k-panel overflow-hidden" id="wallet-intel-panel">
        <div className="k-panel-head">
          <div className="holder-explorer-title">
            <span className="k-section-eyebrow">Wallet Details</span>
            <span lang="ta" className="holder-explorer-ta font-ta normal-case tracking-normal">
              பணப்பை விவரங்கள்
            </span>
          </div>
          <Button size="sm" variant="outline" onClick={onClose}>Close</Button>
        </div>
        <div className="space-y-2 p-4 text-sm">
          <div className="holder-wallet-address" title={intel.address}>{shortAddress(intel.address)}</div>
          <p className="text-[var(--text-secondary)]">
            No evidence on record for this address. Not Available / Pending. Live chain lookups are not performed.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="k-panel overflow-hidden" id="wallet-intel-panel">
      <div className="k-panel-head">
        <div className="min-w-0">
          <div className="holder-explorer-title">
            <span className="k-section-eyebrow">Wallet Details</span>
            <span lang="ta" className="holder-explorer-ta font-ta normal-case tracking-normal">
              பணப்பை விவரங்கள்
            </span>
          </div>
          <div className="mt-2 flex min-w-0 flex-wrap items-center gap-2">
            <span className="holder-wallet-address max-w-full" title={intel.address}>{shortAddress(intel.address)}</span>
            <button type="button" aria-label="Copy wallet address" onClick={() => copySafe(intel.address, onCopy)}>
              <Copy className="h-3.5 w-3.5" />
            </button>
            <span className="k-badge">{intel.entityTitle}</span>
            <span className="k-badge k-badge-info">{intel.evidenceKindLabel}</span>
          </div>
        </div>
        <Button size="sm" variant="outline" onClick={onClose}>Close</Button>
      </div>

      <div className="k-kpi-strip k-kpi-strip-workbench">
        {[
          ["Traced Amount", formatTokenAndInr(intel.tracedValue, intel.tokens[0] || "token", intel.amountInr)],
          ["Total Received", `${intel.totalReceived}`],
          ["Total Sent", `${intel.totalSent}`],
          ["Remaining in Wallet", `${intel.netHeld}`],
          ["Transactions", String(intel.txCount)],
          ["Proof", intel.citation ? `Row ${intel.citation.rowNumber}` : "—"],
        ].map(([label, value]) => (
          <div key={label} className="k-kpi-cell">
            <div className="k-kpi-label">{label}</div>
            <div className="k-kpi-value break-words text-[0.9rem]">{value}</div>
          </div>
        ))}
      </div>

      <div className="space-y-4 p-4">
        <p className="text-[11px] text-[var(--text-secondary)]">
          Amounts below come strictly from your uploaded case files — live blockchain balances are not fetched.
          Wallets without an identified exchange stay labeled Unattributed.
        </p>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={role !== "IO"} onClick={() => setEditOpen((v) => !v)}>
            Rename / Label
          </Button>
          <Button size="sm" variant="outline" disabled={role !== "IO"} onClick={() => setAlertOpen((v) => !v)}>
            Set Watch Alert
          </Button>
          <Button size="sm" variant="outline" onClick={() => onTraceAddress(intel.address)}>
            Highlight Path
          </Button>
          <Button size="sm" variant="primary" onClick={() => onVisualize(intel.address)}>
            Show in Flow Diagram
          </Button>
        </div>

        {editOpen && (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3">
            <div className="text-[11px] font-semibold">Investigator entity label</div>
            <Input
              className="mt-2"
              value={labelDraft}
              onChange={(e) => setLabelDraft(e.target.value)}
              placeholder='e.g. Suspect Mule #2 or Exchange Deposit Wallet'
              aria-label="Investigator entity label"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="primary"
                disabled={role !== "IO" || !labelDraft.trim()}
                onClick={() => {
                  onEditEntity(intel.address, labelDraft.trim());
                  setEditOpen(false);
                }}
              >
                Save Label
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditOpen(false)}>Cancel</Button>
            </div>
          </div>
        )}

        {alertOpen && (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3">
            <div className="text-[11px] font-semibold">Local watchlist alert</div>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <label className="text-[11px] text-[var(--text-secondary)]">
                Rule
                <select
                  className="ui-input mt-1"
                  value={alertKind}
                  onChange={(e) => setAlertKind(e.target.value as WalletAlertKind)}
                >
                  <option value="OUTBOUND">Outbound movement watch</option>
                  <option value="THRESHOLD">Threshold amount</option>
                </select>
              </label>
              <label className="text-[11px] text-[var(--text-secondary)]">
                Threshold (token units, optional)
                <Input
                  className="mt-1"
                  value={alertThreshold}
                  onChange={(e) => setAlertThreshold(e.target.value)}
                  placeholder="e.g. 1000"
                />
              </label>
            </div>
            <Input
              className="mt-2"
              value={alertNote}
              onChange={(e) => setAlertNote(e.target.value)}
              aria-label="Alert note"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="primary"
                disabled={role !== "IO"}
                onClick={() => {
                  const threshold = alertThreshold.trim() ? Number(alertThreshold) : null;
                  onCreateAlert({
                    address: intel.address,
                    kind: alertKind,
                    thresholdAmount: threshold != null && Number.isFinite(threshold) ? threshold : null,
                    note: alertNote.trim() || "Watchlist alert",
                  });
                  setAlertOpen(false);
                }}
              >
                Save Alert
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setAlertOpen(false)}>Cancel</Button>
            </div>
          </div>
        )}

        <div>
          <div className="k-section-eyebrow">Holdings by Chain / Token</div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {intel.holdings.map((slice) => (
              <div key={slice.key} className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3">
                <div className="text-xs font-semibold">{slice.networkLabel}</div>
                <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  Received {slice.received} · Sent {slice.sent} · Net {slice.netHeld}
                </div>
                <div className="mt-1 text-[11px]">
                  {slice.amountInr != null ? formatInr(slice.amountInr) : "INR Not Available / Pending"}
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--border)]">
                  <div
                    className="h-full rounded-full bg-[var(--accent)]"
                    style={{ width: `${Math.min(100, (Math.max(slice.received, slice.sent) / maxHolding) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="k-section-eyebrow">Wallet Balance Over Time</div>
          {chart ? (
            <div className="mt-2 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3">
              <svg viewBox={`0 0 ${chart.w} ${chart.h}`} className="h-32 w-full" role="img" aria-label="Cumulative traced balance over evidence timestamps">
                <polyline fill="var(--accent-soft)" stroke="none" points={chart.area} />
                <polyline fill="none" stroke="var(--accent)" strokeWidth="2" points={chart.line} />
                {chart.coords.map((c) => (
                  <circle key={`${c.timestamp}-${c.x}`} cx={c.x} cy={c.y} r="3" fill="var(--info)" />
                ))}
              </svg>
              <div className="mt-1 flex flex-wrap justify-between gap-2 text-[10px] text-[var(--text-muted)]">
                <span>{intel.balanceOverTime[0]?.timestamp}</span>
                <span>Net held from evidence flow</span>
                <span>{intel.balanceOverTime[intel.balanceOverTime.length - 1]?.timestamp}</span>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-xs text-[var(--text-secondary)]">No timestamped evidence rows for this wallet.</p>
          )}
        </div>

        <div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant={flowTab === "IN" ? "primary" : "outline"} onClick={() => setFlowTab("IN")}>
              Money Received ({intel.inflows.length})
            </Button>
            <Button size="sm" variant={flowTab === "OUT" ? "primary" : "outline"} onClick={() => setFlowTab("OUT")}>
              Money Sent ({intel.outflows.length})
            </Button>
          </div>
          <div className="mt-2 space-y-2">
            {flowRows.length === 0 && (
              <p className="text-xs text-[var(--text-secondary)]">No {flowTab === "IN" ? "inflow" : "outflow"} rows in evidence.</p>
            )}
            {flowRows.map((row) => (
              <div key={`${row.txHash}-${row.timestamp}`} className="crypto-mobile-card text-[11px]">
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0">{row.timestamp}</span>
                  <span className="font-semibold">{row.amount} {row.token}</span>
                </div>
                <button
                  type="button"
                  className="mt-1 max-w-full truncate text-left font-mono text-[10px] text-[var(--info)]"
                  title={row.counterparty}
                  onClick={() => onInspectAddress(row.counterparty)}
                >
                  {shortAddress(row.counterparty)} · {row.counterpartyEntity}
                </button>
                <div className="mt-1 text-[var(--text-secondary)]">
                  Fee {row.fee} {row.feeToken || "—"} · {row.amountInr != null ? formatInr(row.amountInr) : "INR Not Available / Pending"}
                </div>
                <div className="holder-wallet-address-row">
                  <span className="holder-wallet-address" title={row.txHash}>{shortAddress(row.txHash)}</span>
                  <button type="button" aria-label="Copy tx hash" onClick={() => onCopy(row.txHash)}>
                    <Copy className="h-3 w-3" />
                  </button>
                </div>
                <button
                  type="button"
                  className="holder-citation-pill mt-2"
                  title={row.citationLabel}
                  onClick={() => onSelectCitation(row.citation)}
                >
                  {row.citationLabel}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
