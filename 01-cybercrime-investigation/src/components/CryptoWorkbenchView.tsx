"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, Copy, Download, Filter, Search, Wallet } from "lucide-react";
import { formatInr } from "@/lib/crypto";
import {
  buildCryptoIntel,
  buildWalletIntel,
  downloadHolderMasterSheet,
  EMPTY_HOLDER_FILTERS,
  filterHolderRows,
  findWalletAddress,
  formatTokenAndInr,
  holderFilterActiveCount,
  HolderFilters,
  HolderWalletRow,
  networkShortLabel,
  shortAddress,
} from "@/lib/cryptoIntel";
import {
  buildCryptoWorkbench,
  cryptoCitation,
  networkLabel,
  roleLabel,
  SAMPLE_CRYPTO_CSV,
} from "@/lib/cryptoWorkbench";
import { Citation, InvestigationCase, UserRole, WalletAlertKind, WalletWatchAlert } from "@/lib/types";
import { Button, Input, SearchInput, SegmentedControl } from "@/components/ui";
import CryptoWalletIntelPanel from "./CryptoWalletIntelPanel";

interface Props {
  activeCase: InvestigationCase;
  role: UserRole;
  entityLabels: Record<string, string>;
  alerts: WalletWatchAlert[];
  onUploadFile: (file: File) => Promise<void>;
  onNotify?: (message: string) => void;
  onSelectCitation: (citation: Citation) => void;
  onEditEntity: (address: string, label: string) => void;
  onCreateAlert: (params: {
    address: string;
    kind: WalletAlertKind;
    thresholdAmount: number | null;
    note: string;
  }) => void;
  onWalletAction: (action: "WALLET_INSPECT" | "WALLET_TRACE" | "WALLET_VISUALIZE" | "WALLET_EXPORT", details: string, sourceRef?: string) => void;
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
  entityLabels,
  alerts,
  onUploadFile,
  onNotify,
  onSelectCitation,
  onEditEntity,
  onCreateAlert,
  onWalletAction,
}: Props) {
  const handleCopy = (value: string) => {
    copyText(value);
    onNotify?.("Copied to clipboard.");
  };
  const inputRef = React.useRef<HTMLInputElement>(null);
  const graphRef = React.useRef<HTMLDivElement>(null);
  const intelRef = React.useRef<HTMLDivElement>(null);
  const alertsRef = React.useRef<HTMLDivElement>(null);
  const alertNoticeRef = React.useRef<HTMLDivElement>(null);
  const [alertNotice, setAlertNotice] = useState<string | null>(null);
  const model = useMemo(() => buildCryptoWorkbench(activeCase), [activeCase]);
  const intelModel = useMemo(
    () => buildCryptoIntel(activeCase, entityLabels),
    [activeCase, entityLabels]
  );
  const [lookup, setLookup] = useState("");
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [inspectAddress, setInspectAddress] = useState<string | null>(null);
  const [traceAddress, setTraceAddress] = useState<string | null>(null);
  const [graphFocus, setGraphFocus] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [cryptoTab, setCryptoTab] = useState<"FLOW" | "WALLETS" | "TRANSACTIONS">("FLOW");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<HolderFilters>(EMPTY_HOLDER_FILTERS);

  const intel = inspectAddress
    ? buildWalletIntel(activeCase, inspectAddress, entityLabels)
    : null;
  const tracedIntel = traceAddress
    ? buildWalletIntel(activeCase, traceAddress, entityLabels)
    : null;
  const filteredHolders = filterHolderRows(intelModel.holders, filters);
  const filteredKeys = new Set(filteredHolders.map((h) => h.key));
  const activeFilterCount = holderFilterActiveCount(filters);
  const categoryOptions = intelModel.hierarchy.map((category) => ({
    id: category.id,
    label: category.label,
  }));
  const networkOptions = [...new Set(intelModel.holders.map((h) => h.network))].map((network) => ({
    id: network,
    label: intelModel.holders.find((h) => h.network === network)?.networkLabel || network,
  }));
  const tokenOptions = [...new Set(intelModel.holders.map((h) => h.token))];
  const setFilter = (key: keyof HolderFilters, value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));
  const resetFilters = () => {
    setFilters(EMPTY_HOLDER_FILTERS);
    setFiltersOpen(false);
  };
  const exportHolders = (format: "csv" | "xlsx") => {
    downloadHolderMasterSheet(filteredHolders, format, activeCase.crimeNumber);
    onWalletAction(
      "WALLET_EXPORT",
      `Exported filtered wallet holders master sheet as ${format.toUpperCase()} (${filteredHolders.length} rows).`
    );
    onNotify?.(`Downloaded wallet summary (${format.toUpperCase()}).`);
  };
  const caseAlerts = alerts.filter((a) => a.caseId === activeCase.id && a.active);
  const visibleTx = tracedIntel
    ? model.rows.filter((r) => tracedIntel.connectedTxHashes.includes(r.txHash))
    : model.rows;

  React.useEffect(() => {
    if (!inspectAddress) return;
    intelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [inspectAddress]);

  React.useEffect(() => {
    if (!alertNotice) return;
    (alertNoticeRef.current || alertsRef.current)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [alertNotice, caseAlerts.length]);

  const openIntel = (address: string) => {
    const found = findWalletAddress(activeCase, address) || address;
    setInspectAddress(found);
    setLookup(found);
    setLookupError(null);
    onWalletAction("WALLET_INSPECT", `Opened wallet intelligence for ${found}.`, found);
  };

  const runLookup = () => {
    const found = findWalletAddress(activeCase, lookup);
    if (!found) {
      setInspectAddress(lookup.trim());
      setLookupError("No evidence on record for this address. Not Available / Pending.");
      onWalletAction("WALLET_INSPECT", `Lookup found no evidence for ${lookup.trim()}.`, lookup.trim());
      return;
    }
    openIntel(found);
  };

  if (model.rows.length === 0) {
    return (
      <div className="min-w-0 space-y-4">
        <div className="k-panel p-5">
          <div className="k-section-eyebrow">
            <Wallet className="h-3.5 w-3.5" />
            Crypto Money Trail (USDT)
          </div>
          <h2 className="mt-3 text-base font-bold">No crypto records added to this case yet</h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Upload a crypto Excel or CSV file containing wallet addresses, token amounts, and transaction IDs.
            Case 189 includes a ready-to-explore sample crypto trail. Wallets without a known exchange remain labeled Unattributed.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" className="w-full sm:w-auto" icon={<Download className="h-3.5 w-3.5" />} onClick={downloadSampleCrypto}>
              Sample Crypto File (.csv)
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
            <Button variant="primary" className="w-full sm:w-auto" disabled={role !== "IO"} onClick={() => inputRef.current?.click()}>
              Upload Crypto File
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="crypto-intel-root min-w-0 space-y-4">
      <div className="k-panel overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-4">
          <div className="min-w-0 flex-1">
            <div className="k-section-eyebrow flex-wrap">
              <Wallet className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Crypto Money Trail (USDT)</span>
              <span className="text-[var(--border-strong)]">·</span>
              <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                கிரிப்டோ விசாரணை
              </span>
            </div>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              Based strictly on uploaded case files (offline). Exchange names appear only when present in the file — unknown wallets stay marked Unattributed.
            </p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Button variant="outline" className="w-full sm:w-auto" onClick={downloadSampleCrypto}>Sample Crypto File</Button>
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
            <Button variant="primary" className="w-full sm:w-auto" disabled={role !== "IO"} onClick={() => inputRef.current?.click()}>
              Upload Crypto File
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

      {/* Sub-view Switcher to avoid stacking 5 dense panels */}
      <div className="seg-scroll w-full max-w-full">
        <SegmentedControl
          ariaLabel="Crypto investigation sections"
          value={cryptoTab}
          onChange={setCryptoTab}
          options={[
            { value: "FLOW", label: "Flow & Lookup" },
            { value: "WALLETS", label: `All Wallets (${intelModel.holders.length})` },
            { value: "TRANSACTIONS", label: `Transactions (${visibleTx.length})` },
          ]}
        />
      </div>

      {alertNotice && (
        <div ref={alertNoticeRef} className="k-callout k-callout-info">
          <span>{alertNotice}</span>
        </div>
      )}

      {intel && (
        <div ref={intelRef} id="wallet-intel-anchor">
        <CryptoWalletIntelPanel
          intel={intel}
          role={role}
          onClose={() => {
            setInspectAddress(null);
          }}
          onCopy={handleCopy}
          onSelectCitation={onSelectCitation}
          onInspectAddress={openIntel}
          onEditEntity={onEditEntity}
          onCreateAlert={(params) => {
            onCreateAlert(params);
            setAlertNotice(`Watchlist alert saved for ${params.address}.`);
          }}
          onTraceAddress={(address) => {
            setTraceAddress(address);
            setGraphFocus(address);
            setCryptoTab("FLOW");
            onWalletAction("WALLET_TRACE", `Traced upstream/downstream evidence path for ${address}.`, address);
            setTimeout(() => graphRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
          }}
          onVisualize={(address) => {
            setGraphFocus(address);
            setTraceAddress(address);
            setCryptoTab("FLOW");
            onWalletAction("WALLET_VISUALIZE", `Visualized wallet-to-wallet flow centered on ${address}.`, address);
            setTimeout(() => graphRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
          }}
        />
        </div>
      )}

      {cryptoTab === "FLOW" && (
        <>
          <div className="k-panel overflow-hidden p-4">
            <div className="k-section-eyebrow flex-wrap">
              <Search className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Search Wallet Address</span>
              <span className="text-[var(--border-strong)]">·</span>
              <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                பணப்பை முகவரி தேடல்
              </span>
            </div>
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              Paste any wallet address from the table or diagram below to inspect its money movement. All lookups work offline from your case files.
            </p>
            <div className="mt-3 flex min-w-0 flex-col gap-2 sm:flex-row">
              <SearchInput
                value={lookup}
                onChange={setLookup}
                placeholder="Paste or type a wallet address"
                aria-label="Wallet address lookup"
                className="min-w-0 flex-1"
              />
              <Button variant="primary" className="w-full sm:w-auto" onClick={runLookup}>Check Wallet</Button>
            </div>
            {lookupError && <p className="mt-2 text-xs text-[var(--warn)]">{lookupError}</p>}
          </div>

          {caseAlerts.length > 0 && (
            <div ref={alertsRef} className="k-panel overflow-hidden p-4">
              <div className="k-section-eyebrow">
                Active Watchlist Alerts
                <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                  கண்காணிப்பு எச்சரிக்கைகள்
                </span>
              </div>
              <div className="mt-3 space-y-2">
                {caseAlerts.map((alert) => (
                  <button
                    key={alert.id}
                    type="button"
                    className="block w-full rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-3 text-left text-xs"
                    onClick={() => openIntel(alert.address)}
                  >
                    <div className="font-semibold">{alert.kind === "OUTBOUND" ? "Outbound movement watch" : "Threshold watch"}</div>
                    <div className="mt-1 break-all font-mono text-[10px]">{alert.address}</div>
                    <div className="mt-1 text-[var(--text-secondary)]">
                      {alert.note}
                      {alert.thresholdAmount != null ? ` · threshold ${alert.thresholdAmount}` : ""}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="k-panel overflow-hidden" id="wallet-flow-graph" ref={graphRef}>
            <div className="k-panel-head">
              <span className="k-section-eyebrow">
                Wallet-to-Wallet Flow
                <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                  பணப்பை ஓட்ட வரைபடம்
                </span>
              </span>
              {traceAddress && (
                <Button size="sm" variant="ghost" onClick={() => { setTraceAddress(null); setGraphFocus(null); }}>
                  Clear highlight
                </Button>
              )}
            </div>
            <div className="p-4">
              <div className="crypto-hop-grid">
                {model.hops.map((hop, hopIdx) => (
                  <React.Fragment key={hop.role}>
                    <div className="min-w-0 rounded-xl border border-[var(--border)] bg-[var(--surface-inset)] p-3">
                      <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">{hop.role}</div>
                      <div className="space-y-2">
                        {hop.wallets.map((w) => {
                          const connected = tracedIntel?.connectedAddresses.includes(w.address.toLowerCase());
                          const focused = graphFocus && w.address.toLowerCase() === graphFocus.toLowerCase();
                          const dimmed = Boolean(tracedIntel) && !connected;
                          return (
                            <button
                              key={w.address}
                              type="button"
                              onClick={() => openIntel(w.address)}
                              className={`block w-full rounded-lg border p-2 text-left transition hover:border-[var(--accent)] ${
                                focused
                                  ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                                  : connected
                                    ? "border-[var(--info)] bg-[var(--info-soft)]"
                                    : "border-[var(--border)] bg-[var(--surface)]"
                              } ${dimmed ? "opacity-40" : ""}`}
                            >
                              <div className="text-xs font-semibold text-[var(--text-primary)]">
                                {entityLabels[w.address] || w.exchange || "Unknown Wallet"}
                              </div>
                              <div className="mt-0.5 break-all font-mono text-[10px] text-[var(--text-secondary)]">
                                {shortAddress(w.address)}
                              </div>
                              <div className="mt-1 text-[10.5px] text-[var(--text-muted)]">
                                {networkLabel(w.network)}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {hopIdx < model.hops.length - 1 && (
                      <div className="crypto-hop-arrow text-lg text-[var(--accent)]" aria-hidden="true">→</div>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {cryptoTab === "WALLETS" && (
        <>
          <div className="k-panel overflow-hidden">
            <div className="k-panel-head holder-explorer-head">
              <div className="min-w-0">
                <div className="holder-explorer-title">
                  <span className="k-section-eyebrow">Wallets Summary</span>
                  <span lang="ta" className="holder-explorer-ta font-ta normal-case tracking-normal">
                    பணப்பை சுருக்கம்
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  Grouped by role in the money trail. Amounts reflect what was traced in case files (not live balances).
                </p>
              </div>
              <div className="holder-export-row holder-export-desktop">
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Download className="h-3.5 w-3.5" />}
                  onClick={() => exportHolders("csv")}
                >
                  Download CSV
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Download className="h-3.5 w-3.5" />}
                  onClick={() => exportHolders("xlsx")}
                >
                  Download Excel (.xlsx)
                </Button>
              </div>
              <div className="holder-export-row holder-export-mobile">
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Download className="h-3.5 w-3.5" />}
                  aria-label="Download Master Sheet (.csv)"
                  title="Download CSV"
                  onClick={() => exportHolders("csv")}
                >
                  CSV
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  icon={<Download className="h-3.5 w-3.5" />}
                  aria-label="Download Master Sheet (.xlsx)"
                  title="Download Excel"
                  onClick={() => exportHolders("xlsx")}
                >
                  XLSX
                </Button>
              </div>
            </div>

            {/* Unified Clean Search + Collapsible Advanced Filters (Desktop & Mobile) */}
            <div className="flex min-w-0 flex-col gap-2 p-3">
              <div className="holder-mobile-search-row">
                <SearchInput
                  value={filters.query}
                  onChange={(value) => setFilter("query", value)}
                  placeholder="Search wallets by address, exchange, network, or token…"
                  aria-label="Search wallets"
                />
                <Button
                  size="sm"
                  variant={filtersOpen || activeFilterCount > 0 ? "primary" : "outline"}
                  className="holder-filter-toggle"
                  icon={<Filter className="h-3.5 w-3.5" />}
                  aria-expanded={filtersOpen}
                  aria-controls="holder-unified-filters"
                  onClick={() => setFiltersOpen((open) => !open)}
                >
                  {activeFilterCount > 0 ? `Filters (${activeFilterCount})` : "Filters"}
                </Button>
                {activeFilterCount > 0 && (
                  <Button size="sm" variant="ghost" onClick={resetFilters}>
                    Reset
                  </Button>
                )}
              </div>
              {filtersOpen && (
                <div id="holder-unified-filters" className="holder-filter-panel sm:grid-cols-3 lg:grid-cols-4">
                  <label>
                    Role
                    <select
                      className="ui-input ui-input-sm"
                      value={filters.category}
                      aria-label="Filter role"
                      onChange={(e) => setFilter("category", e.target.value)}
                    >
                      <option value="">All roles</option>
                      {categoryOptions.map((option) => (
                        <option key={option.id} value={option.id}>{option.label}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Network
                    <select
                      className="ui-input ui-input-sm"
                      value={filters.network}
                      aria-label="Filter network"
                      onChange={(e) => setFilter("network", e.target.value)}
                    >
                      <option value="">All networks</option>
                      {networkOptions.map((option) => (
                        <option key={option.id} value={option.id}>{option.label}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Token
                    <select
                      className="ui-input ui-input-sm"
                      value={filters.token}
                      aria-label="Filter token"
                      onChange={(e) => setFilter("token", e.target.value)}
                    >
                      <option value="">All tokens</option>
                      {tokenOptions.map((token) => (
                        <option key={token} value={token}>{token}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Min amount
                    <Input
                      fieldSize="sm"
                      inputMode="decimal"
                      value={filters.minValue}
                      onChange={(e) => setFilter("minValue", e.target.value)}
                      placeholder="e.g. 1000"
                      aria-label="Minimum traced value"
                    />
                  </label>
                  <label>
                    Min share %
                    <Input
                      fieldSize="sm"
                      inputMode="decimal"
                      value={filters.minShare}
                      onChange={(e) => setFilter("minShare", e.target.value)}
                      placeholder="e.g. 10"
                      aria-label="Minimum share percent"
                    />
                  </label>
                  <label>
                    Exchange / Label
                    <Input
                      fieldSize="sm"
                      value={filters.entity}
                      onChange={(e) => setFilter("entity", e.target.value)}
                      placeholder="Exchange or label"
                      aria-label="Filter entity"
                    />
                  </label>
                  <label className="col-span-2 sm:col-span-1 lg:col-span-2">
                    Source File / Row
                    <Input
                      fieldSize="sm"
                      value={filters.citation}
                      onChange={(e) => setFilter("citation", e.target.value)}
                      placeholder="File name or row"
                      aria-label="Filter citation"
                    />
                  </label>
                </div>
              )}
            </div>
        <div className="holder-mobile-groups space-y-2 p-3 pt-0">
          {intelModel.hierarchy.map((category) => {
            const catWallets = category.networks
              .flatMap((n) => n.tokens.flatMap((t) => t.wallets))
              .filter((w) => filteredKeys.has(w.key));
            if (!catWallets.length) return null;
            const catOpen = expanded[`mcat:${category.id}`] ?? true;
            return (
              <div key={`mobile-${category.id}`} className="holder-group">
                <button
                  type="button"
                  className="holder-group-toggle"
                  aria-expanded={catOpen}
                  onClick={() => setExpanded((prev) => ({ ...prev, [`mcat:${category.id}`]: !catOpen }))}
                >
                  <span className="holder-group-title">{category.label}</span>
                  <span className="k-badge">{catWallets.length}</span>
                  <ChevronDown className={`holder-group-chevron h-4 w-4 ${catOpen ? "is-open" : ""}`} />
                </button>
                {catOpen && (
                  <div className="space-y-2 border-t border-[var(--border)] p-2.5">
                    {catWallets.map((wallet) => (
                      <HolderWalletCard
                        key={wallet.key}
                        wallet={wallet}
                        onCopy={handleCopy}
                        onInspect={openIntel}
                        onSelectCitation={onSelectCitation}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {filteredHolders.length === 0 && (
            <p className="px-1 py-3 text-xs text-[var(--text-secondary)]">No wallets match the current filters.</p>
          )}
        </div>
        <div className="holder-desktop-table space-y-2 p-3 pt-0">
          {intelModel.hierarchy.map((category) => {
            const catWallets = category.networks.flatMap((n) => n.tokens.flatMap((t) => t.wallets)).filter((w) => filteredKeys.has(w.key));
            if (!catWallets.length) return null;
            const catOpen = expanded[`cat:${category.id}`] ?? true;
            return (
              <div key={category.id} className="rounded-lg border border-[var(--border)]">
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
                  onClick={() => setExpanded((prev) => ({ ...prev, [`cat:${category.id}`]: !catOpen }))}
                >
                  <span className="text-xs font-bold">
                    {category.label}
                    <span lang="ta" className="ml-2 font-ta font-normal text-[var(--text-muted)]">{category.labelTa}</span>
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">{catWallets.length} wallets · {catOpen ? "Hide" : "Expand"}</span>
                </button>
                {catOpen && category.networks.map((network) => {
                  const netWallets = network.tokens.flatMap((t) => t.wallets).filter((w) => filteredKeys.has(w.key));
                  if (!netWallets.length) return null;
                  const netKey = `net:${category.id}:${network.network}`;
                  const netOpen = expanded[netKey] ?? true;
                  return (
                    <div key={netKey} className="border-t border-[var(--border)]">
                      <button
                        type="button"
                        className="flex w-full items-center justify-between gap-2 bg-[var(--surface-inset)] px-3 py-2 text-left"
                        onClick={() => setExpanded((prev) => ({ ...prev, [netKey]: !netOpen }))}
                      >
                        <span className="text-[11px] font-semibold">{network.networkLabel}</span>
                        <span className="text-[11px] text-[var(--text-muted)]">{netWallets.length} · {netOpen ? "Hide" : "Expand"}</span>
                      </button>
                      {netOpen && network.tokens.map((tokenGroup) => {
                        const tokenWallets = tokenGroup.wallets.filter((w) => filteredKeys.has(w.key));
                        if (!tokenWallets.length) return null;
                        const tokKey = `tok:${category.id}:${network.network}:${tokenGroup.token}`;
                        const tokOpen = expanded[tokKey] ?? true;
                        return (
                          <div key={tokKey} className="border-t border-[var(--border)]">
                            <button
                              type="button"
                              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
                              onClick={() => setExpanded((prev) => ({ ...prev, [tokKey]: !tokOpen }))}
                            >
                              <span className="text-[11px] font-semibold">{tokenGroup.token}</span>
                              <span className="text-[11px] text-[var(--text-muted)]">{tokenWallets.length} · {tokOpen ? "Hide" : "Expand"}</span>
                            </button>
                            {tokOpen && (
                              <div className="table-scroll px-3 pb-3">
                                <table className="k-table">
                                  <thead>
                                    <tr>
                                      <th>Wallet Address</th>
                                      <th>Entity / Title</th>
                                      <th>Value (Latest / Traced)</th>
                                      <th>Share / Ownership %</th>
                                      <th>Source Citation</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {tokenWallets.map((wallet) => (
                                      <tr key={wallet.key}>
                                        <td>
                                          <div className="flex items-start gap-1">
                                            <span className="break-all font-mono text-[11px]">{wallet.address}</span>
                                            <button type="button" aria-label="Copy wallet" onClick={() => handleCopy(wallet.address)}>
                                              <Copy className="h-3.5 w-3.5" />
                                            </button>
                                          </div>
                                          <Button className="mt-1" size="sm" variant="outline" onClick={() => openIntel(wallet.address)}>
                                            View Details
                                          </Button>
                                        </td>
                                        <td>
                                          <div>{wallet.entityTitle}</div>
                                          <div className="text-[10px] text-[var(--text-muted)]">{wallet.evidenceKindLabel}</div>
                                        </td>
                                        <td>{formatTokenAndInr(wallet.tracedValue, wallet.token, wallet.amountInr)}</td>
                                        <td>{wallet.sharePct.toFixed(2)}%</td>
                                        <td>
                                          <button
                                            type="button"
                                            className="font-mono text-[10px] text-[var(--info)]"
                                            onClick={() => onSelectCitation(wallet.citation)}
                                          >
                                            {wallet.citationLabel}
                                          </button>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            );
          })}
          {filteredHolders.length === 0 && (
            <p className="px-1 py-3 text-xs text-[var(--text-secondary)]">No wallets match the current filters.</p>
          )}
        </div>
      </div>

      <div className="k-panel overflow-hidden">
        <div className="k-panel-head"><span className="k-section-eyebrow">Wallet & Exchange Directory</span></div>
        <div className="crypto-mobile-list space-y-2 p-3">
          {model.wallets.map((w) => (
            <div key={w.address} className="crypto-mobile-card">
              <div className="flex min-w-0 items-start justify-between gap-2">
                <span className="k-badge">{entityLabels[w.address] || w.exchange || "Unattributed"}</span>
                <span className="k-badge k-badge-info">{networkShortLabel(w.network)} · {w.token}</span>
              </div>
              <div className="mt-2 text-[11px] text-[var(--text-secondary)]">
                {roleLabel(w.role)} · recv {w.totalReceived} · sent {w.totalSent} · {w.txCount} tx
              </div>
              <div className="holder-wallet-address-row">
                <span className="holder-wallet-address" title={w.address}>{shortAddress(w.address)}</span>
                <button type="button" aria-label="Copy wallet" onClick={() => handleCopy(w.address)}>
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="holder-wallet-card-bottom">
                <button
                  type="button"
                  className="holder-citation-pill"
                  onClick={() => onSelectCitation(w.citation)}
                >
                  [{w.citation.fileName}, Row {w.citation.rowNumber}]
                </button>
                <Button size="sm" variant="outline" onClick={() => openIntel(w.address)}>
                  Inspect
                </Button>
              </div>
            </div>
          ))}
        </div>
        <div className="table-scroll crypto-desktop-table">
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
                <tr key={w.address} className="cursor-pointer" onClick={() => openIntel(w.address)}>
                  <td>
                    <div className="flex items-start gap-1">
                      <span className="font-mono text-[11px]" title={w.address}>{shortAddress(w.address)}</span>
                      <button type="button" aria-label="Copy wallet" onClick={(e) => { e.stopPropagation(); handleCopy(w.address); }}>
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                  <td>{networkLabel(w.network)}</td>
                  <td>{roleLabel(w.role)}</td>
                  <td>{entityLabels[w.address] || w.exchange || "Unattributed"}</td>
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
        </>
      )}

      {cryptoTab === "TRANSACTIONS" && (
      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">Transaction Trail</span>
          {tracedIntel && (
            <span className="text-[11px] text-[var(--text-muted)]">Filtered to highlighted wallet · {visibleTx.length} transactions</span>
          )}
        </div>
        <div className="crypto-mobile-list space-y-2 p-3">
          {visibleTx.map((r) => {
            const cit = cryptoCitation(activeCase, r);
            return (
              <div key={r.txHash} className="crypto-mobile-card text-[11px]">
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <span className="k-badge k-badge-info">{networkShortLabel(r.network)} · {r.token}</span>
                  <span className="font-semibold">{r.amount} {r.token}</span>
                </div>
                <div className="mt-2 text-[var(--text-secondary)]">{r.timestamp}</div>
                <div className="holder-wallet-address-row">
                  <span className="holder-wallet-address" title={r.txHash}>{shortAddress(r.txHash)}</span>
                  <button type="button" aria-label="Copy tx hash" onClick={() => handleCopy(r.txHash)}>
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-1 min-w-0 font-mono text-[10px] text-[var(--text-secondary)]">
                  {shortAddress(r.fromWallet)} → {shortAddress(r.toWallet)}
                </div>
                <div className="mt-1 text-[var(--text-secondary)]">fee {r.networkFee} {r.feeToken}</div>
                <button type="button" className="holder-citation-pill mt-2" onClick={() => onSelectCitation(cit)}>
                  [{r.fileName}, Row {r.rowNumber}]
                </button>
              </div>
            );
          })}
        </div>
        <div className="table-scroll crypto-desktop-table">
          <table className="k-table">
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Time</th>
                <th>Network</th>
                <th>From → To</th>
                <th>Amount</th>
                <th>Fee</th>
                <th>Proof</th>
              </tr>
            </thead>
            <tbody>
              {visibleTx.map((r) => {
                const cit = cryptoCitation(activeCase, r);
                return (
                  <tr key={r.txHash}>
                    <td>
                      <div className="flex items-center gap-1 font-mono text-[11px]">
                        {r.txHash.slice(0, 10)}…{r.txHash.slice(-6)}
                        <button type="button" aria-label="Copy tx hash" onClick={() => handleCopy(r.txHash)}>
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
      )}
    </div>
  );
}

function HolderWalletCard({
  wallet,
  onCopy,
  onInspect,
  onSelectCitation,
}: {
  wallet: HolderWalletRow;
  onCopy: (value: string) => void;
  onInspect: (address: string) => void;
  onSelectCitation: (citation: HolderWalletRow["citation"]) => void;
}) {
  return (
    <article className="holder-wallet-card">
      <div className="holder-wallet-card-top">
        <span className="k-badge k-badge-accent">{wallet.entityTitle}</span>
        <span className="k-badge k-badge-info">
          {networkShortLabel(wallet.network)} · {wallet.token}
        </span>
      </div>
      <div className="holder-wallet-value">
        <strong>
          {wallet.tracedValue.toLocaleString()} {wallet.token}
        </strong>
        <span className="holder-wallet-share">{wallet.sharePct.toFixed(1)}%</span>
      </div>
      <div className="holder-wallet-address-row">
        <span className="holder-wallet-address" title={wallet.address}>
          {shortAddress(wallet.address)}
        </span>
        <button type="button" aria-label="Copy wallet address" onClick={() => onCopy(wallet.address)}>
          <Copy className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="holder-wallet-card-bottom">
        <button
          type="button"
          className="holder-citation-pill"
          title={wallet.citationLabel}
          onClick={() => onSelectCitation(wallet.citation)}
        >
          {wallet.citationLabel}
        </button>
        <Button size="sm" variant="outline" onClick={() => onInspect(wallet.address)}>
          Inspect
        </Button>
      </div>
    </article>
  );
}
