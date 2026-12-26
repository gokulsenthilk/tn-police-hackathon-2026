import * as XLSX from "xlsx";
import { formatInr } from "./crypto";
import {
  buildCryptoWorkbench,
  cryptoCitation,
  CryptoWalletSummary,
  networkLabel,
} from "./cryptoWorkbench";
import {
  Citation,
  CryptoNetwork,
  CryptoTxRow,
  InvestigationCase,
  WalletRole,
} from "./types";

export const DEMO_CRYPTO_SEED_FILE = "Crypto_USDT_Case189.csv";

export type HolderCategoryId =
  | "MULE"
  | "EXCHANGE"
  | "INTERMEDIATE"
  | "ORIGIN"
  | "UNKNOWN";

export interface HolderWalletRow {
  key: string;
  address: string;
  network: CryptoNetwork;
  token: string;
  role: WalletRole;
  categoryId: HolderCategoryId;
  categoryLabel: string;
  categoryLabelTa: string;
  networkLabel: string;
  entityTitle: string;
  evidenceEntity: string;
  investigatorLabel: string;
  tracedValue: number;
  netHeld: number;
  totalReceived: number;
  totalSent: number;
  amountInr: number | null;
  sharePct: number;
  txCount: number;
  citation: Citation;
  citationLabel: string;
  evidenceKind: "DEMO_SEED" | "UPLOADED";
  evidenceKindLabel: string;
}

export interface HolderTokenGroup {
  token: string;
  wallets: HolderWalletRow[];
}

export interface HolderNetworkGroup {
  network: CryptoNetwork;
  networkLabel: string;
  tokens: HolderTokenGroup[];
}

export interface HolderCategoryGroup {
  id: HolderCategoryId;
  label: string;
  labelTa: string;
  networks: HolderNetworkGroup[];
}

export interface WalletFlowPoint {
  timestamp: string;
  netHeld: number;
  inflow: number;
  outflow: number;
}

export interface WalletHoldingSlice {
  key: string;
  network: CryptoNetwork;
  networkLabel: string;
  token: string;
  received: number;
  sent: number;
  netHeld: number;
  amountInr: number | null;
  sharePct: number;
}

export interface WalletCounterpartyRow {
  timestamp: string;
  counterparty: string;
  counterpartyEntity: string;
  token: string;
  amount: number;
  amountInr: number | null;
  fee: number;
  feeToken: string;
  txHash: string;
  citation: Citation;
  citationLabel: string;
}

export interface WalletIntelRecord {
  address: string;
  found: boolean;
  entityTitle: string;
  evidenceEntity: string;
  investigatorLabel: string;
  networks: CryptoNetwork[];
  tokens: string[];
  totalReceived: number;
  totalSent: number;
  netHeld: number;
  tracedValue: number;
  amountInr: number | null;
  txCount: number;
  citation: Citation | null;
  citationLabel: string;
  evidenceKindLabel: string;
  holdings: WalletHoldingSlice[];
  balanceOverTime: WalletFlowPoint[];
  inflows: WalletCounterpartyRow[];
  outflows: WalletCounterpartyRow[];
  connectedAddresses: string[];
  connectedTxHashes: string[];
}

export interface CryptoIntelModel {
  holders: HolderWalletRow[];
  hierarchy: HolderCategoryGroup[];
  caseTracedValue: number;
  walletsByAddress: Map<string, CryptoWalletSummary[]>;
}

const CATEGORY_META: Record<
  HolderCategoryId,
  { label: string; labelTa: string }
> = {
  MULE: { label: "Layer 1 / Mule Wallets", labelTa: "அடுக்கு 1 / மியூல் பணப்பைகள்" },
  EXCHANGE: { label: "Exchanges & Off-Ramps", labelTa: "பரிமாற்றகங்கள் & வெளியேற்றங்கள்" },
  INTERMEDIATE: { label: "Intermediate Hops", labelTa: "இடைநிலை தாவல்கள்" },
  ORIGIN: { label: "Origin / Victim On-Ramps", labelTa: "தொடக்கம் / பாதிக்கப்பட்டவர் நுழைவு" },
  UNKNOWN: { label: "Unattributed Role", labelTa: "பண்பு குறிக்கப்படாத பங்கு" },
};

export function networkTickerLabel(network: CryptoNetwork): string {
  if (network === "TRON_TRC20") return "TRON / TRC-20";
  if (network === "ETH_ERC20") return "Ethereum / ERC-20";
  if (network === "BTC") return "Bitcoin / BTC";
  return "Other";
}

export function networkShortLabel(network: CryptoNetwork): string {
  if (network === "TRON_TRC20") return "TRC-20";
  if (network === "ETH_ERC20") return "ERC-20";
  if (network === "BTC") return "BTC";
  return "Other";
}

export function citationLabel(citation: Citation): string {
  return `[${citation.fileName}, ${citation.sheetName || "CSV"}, Row ${citation.rowNumber}]`;
}

export function isDemoSeedCryptoFile(fileName: string): boolean {
  return fileName === DEMO_CRYPTO_SEED_FILE;
}

export function evidenceKindForFile(fileName: string): HolderWalletRow["evidenceKind"] {
  return isDemoSeedCryptoFile(fileName) ? "DEMO_SEED" : "UPLOADED";
}

export function evidenceKindLabel(fileName: string): string {
  return isDemoSeedCryptoFile(fileName) ? "Demo seed data" : "Uploaded evidence";
}

export function normalizeAddress(address: string): string {
  return address.trim();
}

export function addressesEqual(a: string, b: string): boolean {
  return normalizeAddress(a).toLowerCase() === normalizeAddress(b).toLowerCase();
}

function uniqueTxs(rows: CryptoTxRow[]): CryptoTxRow[] {
  const seen = new Set<string>();
  const out: CryptoTxRow[] = [];
  rows.forEach((row) => {
    if (seen.has(row.txHash)) return;
    seen.add(row.txHash);
    out.push(row);
  });
  return out;
}

function sumInr(rows: CryptoTxRow[]): number | null {
  const values = uniqueTxs(rows)
    .map((r) => r.amountInr)
    .filter((n): n is number => n != null);
  if (!values.length) return null;
  return values.reduce((s, n) => s + n, 0);
}

function hopDepthByAddress(rows: CryptoTxRow[]): Map<string, number> {
  const depth = new Map<string, number>();
  rows.forEach((row) => {
    if (row.fromRole === "ORIGIN" || row.fromRole === "MULE") {
      const key = row.fromWallet.toLowerCase();
      if (!depth.has(key)) depth.set(key, row.fromRole === "MULE" ? 1 : 0);
    }
  });
  let changed = true;
  while (changed) {
    changed = false;
    rows.forEach((row) => {
      const fromKey = row.fromWallet.toLowerCase();
      const toKey = row.toWallet.toLowerCase();
      const fromDepth = depth.get(fromKey);
      if (fromDepth == null) return;
      const next = fromDepth + 1;
      const current = depth.get(toKey);
      if (current == null || next < current) {
        depth.set(toKey, next);
        changed = true;
      }
    });
  }
  return depth;
}

export function holderCategoryFor(
  role: WalletRole,
  depth: number | undefined
): HolderCategoryId {
  if (role === "EXCHANGE_DEPOSIT") return "EXCHANGE";
  if (role === "ORIGIN") return "ORIGIN";
  if (role === "MULE") return "MULE";
  if (role === "INTERMEDIATE_HOP" && depth === 1) return "MULE";
  if (role === "INTERMEDIATE_HOP") return "INTERMEDIATE";
  return "UNKNOWN";
}

export function resolveEntityTitle(
  investigatorLabel: string | undefined,
  evidenceEntity: string
): string {
  const label = (investigatorLabel || "").trim();
  if (label) return label;
  const evidence = evidenceEntity.trim();
  if (evidence) return evidence;
  return "Unattributed";
}

function relatedRows(rows: CryptoTxRow[], address: string): CryptoTxRow[] {
  return rows.filter(
    (r) => addressesEqual(r.fromWallet, address) || addressesEqual(r.toWallet, address)
  );
}

export function buildCryptoIntel(
  c: InvestigationCase,
  entityLabels: Record<string, string> = {}
): CryptoIntelModel {
  const workbench = buildCryptoWorkbench(c);
  const rows = workbench.rows;
  const depths = hopDepthByAddress(rows);
  const caseTracedValue = rows.reduce((s, r) => s + r.amount, 0) || 1;

  const holders: HolderWalletRow[] = workbench.wallets.map((wallet) => {
    const related = relatedRows(rows, wallet.address).filter((r) => r.network === wallet.network);
    const citation = wallet.citation;
    const investigatorLabel = entityLabels[wallet.address] || entityLabels[wallet.address.toLowerCase()] || "";
    const evidenceEntity = wallet.exchange || "";
    const categoryId = holderCategoryFor(wallet.role, depths.get(wallet.address.toLowerCase()));
    const tracedValue = Math.max(wallet.totalReceived, wallet.totalSent);
    return {
      key: `${wallet.network}::${wallet.address}`,
      address: wallet.address,
      network: wallet.network,
      token: wallet.token,
      role: wallet.role,
      categoryId,
      categoryLabel: CATEGORY_META[categoryId].label,
      categoryLabelTa: CATEGORY_META[categoryId].labelTa,
      networkLabel: networkTickerLabel(wallet.network),
      entityTitle: resolveEntityTitle(investigatorLabel, evidenceEntity),
      evidenceEntity,
      investigatorLabel,
      tracedValue,
      netHeld: wallet.totalReceived - wallet.totalSent,
      totalReceived: wallet.totalReceived,
      totalSent: wallet.totalSent,
      amountInr: sumInr(related),
      sharePct: (tracedValue / caseTracedValue) * 100,
      txCount: wallet.txCount,
      citation,
      citationLabel: citationLabel(citation),
      evidenceKind: evidenceKindForFile(citation.fileName),
      evidenceKindLabel: evidenceKindLabel(citation.fileName),
    };
  });

  holders.sort((a, b) => b.tracedValue - a.tracedValue || a.address.localeCompare(b.address));

  const categoryOrder: HolderCategoryId[] = ["MULE", "EXCHANGE", "INTERMEDIATE", "ORIGIN", "UNKNOWN"];
  const hierarchy: HolderCategoryGroup[] = categoryOrder
    .map((id) => {
      const inCategory = holders.filter((h) => h.categoryId === id);
      const networks = [...new Set(inCategory.map((h) => h.network))].map((network) => {
        const inNetwork = inCategory.filter((h) => h.network === network);
        const tokens = [...new Set(inNetwork.map((h) => h.token))].map((token) => ({
          token,
          wallets: inNetwork.filter((h) => h.token === token),
        }));
        return {
          network,
          networkLabel: networkTickerLabel(network),
          tokens,
        };
      });
      return {
        id,
        label: CATEGORY_META[id].label,
        labelTa: CATEGORY_META[id].labelTa,
        networks,
      };
    })
    .filter((group) => group.networks.length > 0);

  const walletsByAddress = new Map<string, CryptoWalletSummary[]>();
  workbench.wallets.forEach((wallet) => {
    const key = wallet.address.toLowerCase();
    const list = walletsByAddress.get(key) || [];
    list.push(wallet);
    walletsByAddress.set(key, list);
  });

  return { holders, hierarchy, caseTracedValue: rows.reduce((s, r) => s + r.amount, 0), walletsByAddress };
}

export function findWalletAddress(
  c: InvestigationCase,
  query: string
): string | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  const workbench = buildCryptoWorkbench(c);
  const exact = workbench.wallets.find((w) => w.address.toLowerCase() === q);
  if (exact) return exact.address;
  const partial = workbench.wallets.find((w) => w.address.toLowerCase().includes(q));
  return partial?.address || null;
}

function connectedPath(rows: CryptoTxRow[], address: string): {
  addresses: Set<string>;
  txHashes: Set<string>;
} {
  const addresses = new Set<string>([address.toLowerCase()]);
  const txHashes = new Set<string>();
  let grew = true;
  while (grew) {
    grew = false;
    rows.forEach((row) => {
      const from = row.fromWallet.toLowerCase();
      const to = row.toWallet.toLowerCase();
      if (addresses.has(from) || addresses.has(to)) {
        if (!addresses.has(from)) {
          addresses.add(from);
          grew = true;
        }
        if (!addresses.has(to)) {
          addresses.add(to);
          grew = true;
        }
        txHashes.add(row.txHash);
      }
    });
  }
  return { addresses, txHashes };
}

export function buildWalletIntel(
  c: InvestigationCase,
  address: string,
  entityLabels: Record<string, string> = {}
): WalletIntelRecord {
  const workbench = buildCryptoWorkbench(c);
  const rows = workbench.rows;
  const matches = workbench.wallets.filter((w) => addressesEqual(w.address, address));
  const investigatorLabel =
    entityLabels[address] || entityLabels[address.toLowerCase()] || "";

  if (!matches.length) {
    return {
      address,
      found: false,
      entityTitle: "Unattributed",
      evidenceEntity: "",
      investigatorLabel,
      networks: [],
      tokens: [],
      totalReceived: 0,
      totalSent: 0,
      netHeld: 0,
      tracedValue: 0,
      amountInr: null,
      txCount: 0,
      citation: null,
      citationLabel: "",
      evidenceKindLabel: "",
      holdings: [],
      balanceOverTime: [],
      inflows: [],
      outflows: [],
      connectedAddresses: [],
      connectedTxHashes: [],
    };
  }

  const related = relatedRows(rows, address);
  const evidenceEntity = matches.map((m) => m.exchange).find(Boolean) || "";
  const totalReceived = matches.reduce((s, m) => s + m.totalReceived, 0);
  const totalSent = matches.reduce((s, m) => s + m.totalSent, 0);
  const path = connectedPath(rows, address);
  const caseTraced = rows.reduce((s, r) => s + r.amount, 0) || 1;

  const holdings: WalletHoldingSlice[] = matches.map((m) => {
    const sliceRows = related.filter((r) => r.network === m.network && r.token === m.token);
    const traced = Math.max(m.totalReceived, m.totalSent);
    return {
      key: `${m.network}::${m.token}`,
      network: m.network,
      networkLabel: `${networkTickerLabel(m.network)} ${m.token}`,
      token: m.token,
      received: m.totalReceived,
      sent: m.totalSent,
      netHeld: m.totalReceived - m.totalSent,
      amountInr: sumInr(sliceRows),
      sharePct: (traced / caseTraced) * 100,
    };
  });

  const sorted = [...related].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  let running = 0;
  const balanceOverTime: WalletFlowPoint[] = sorted.map((row) => {
    const inbound = addressesEqual(row.toWallet, address);
    const inflow = inbound ? row.amount : 0;
    const outflow = inbound ? 0 : row.amount;
    running += inflow - outflow;
    return { timestamp: row.timestamp, netHeld: running, inflow, outflow };
  });

  const toCounterparty = (row: CryptoTxRow, inbound: boolean): WalletCounterpartyRow => {
    const counterparty = inbound ? row.fromWallet : row.toWallet;
    const counterpartyMatch = workbench.wallets.find((w) => addressesEqual(w.address, counterparty));
    const citation = cryptoCitation(c, row);
    return {
      timestamp: row.timestamp,
      counterparty,
      counterpartyEntity: resolveEntityTitle(
        entityLabels[counterparty] || entityLabels[counterparty.toLowerCase()],
        counterpartyMatch?.exchange || ""
      ),
      token: row.token,
      amount: row.amount,
      amountInr: row.amountInr,
      fee: row.networkFee,
      feeToken: row.feeToken,
      txHash: row.txHash,
      citation,
      citationLabel: citationLabel(citation),
    };
  };

  const citation = matches[0].citation;
  return {
    address: matches[0].address,
    found: true,
    entityTitle: resolveEntityTitle(investigatorLabel, evidenceEntity),
    evidenceEntity,
    investigatorLabel,
    networks: [...new Set(matches.map((m) => m.network))],
    tokens: [...new Set(matches.map((m) => m.token))],
    totalReceived,
    totalSent,
    netHeld: totalReceived - totalSent,
    tracedValue: Math.max(totalReceived, totalSent),
    amountInr: sumInr(related),
    txCount: uniqueTxs(related).length,
    citation,
    citationLabel: citationLabel(citation),
    evidenceKindLabel: evidenceKindLabel(citation.fileName),
    holdings,
    balanceOverTime,
    inflows: sorted.filter((r) => addressesEqual(r.toWallet, address)).map((r) => toCounterparty(r, true)),
    outflows: sorted.filter((r) => addressesEqual(r.fromWallet, address)).map((r) => toCounterparty(r, false)),
    connectedAddresses: [...path.addresses],
    connectedTxHashes: [...path.txHashes],
  };
}

export interface HolderFilters {
  address: string;
  entity: string;
  value: string;
  share: string;
  citation: string;
  category: string;
  network: string;
  token: string;
  query: string;
  minValue: string;
  minShare: string;
}

export const EMPTY_HOLDER_FILTERS: HolderFilters = {
  address: "",
  entity: "",
  value: "",
  share: "",
  citation: "",
  category: "",
  network: "",
  token: "",
  query: "",
  minValue: "",
  minShare: "",
};

export function holderFilterActiveCount(filters: HolderFilters): number {
  return (Object.keys(EMPTY_HOLDER_FILTERS) as (keyof HolderFilters)[]).filter(
    (key) => filters[key].trim() !== ""
  ).length;
}

function parseMinNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

export function filterHolderRows(
  rows: HolderWalletRow[],
  filters: HolderFilters
): HolderWalletRow[] {
  const includes = (hay: string, needle: string) =>
    !needle.trim() || hay.toLowerCase().includes(needle.trim().toLowerCase());
  const minValue = parseMinNumber(filters.minValue);
  const minShare = parseMinNumber(filters.minShare);
  return rows.filter((row) => {
    const valueText = `${row.tracedValue} ${row.token} ${row.amountInr ?? ""} ${row.netHeld}`;
    const searchHay = [
      row.address,
      row.entityTitle,
      row.evidenceEntity,
      row.investigatorLabel,
      row.categoryLabel,
      row.categoryId,
      row.networkLabel,
      row.network,
      networkShortLabel(row.network),
      row.token,
      row.citationLabel,
      row.evidenceKindLabel,
    ].join(" ");
    return (
      includes(searchHay, filters.query) &&
      includes(row.address, filters.address) &&
      includes(`${row.entityTitle} ${row.evidenceEntity} ${row.investigatorLabel}`, filters.entity) &&
      includes(valueText, filters.value) &&
      includes(row.sharePct.toFixed(2), filters.share) &&
      includes(`${row.citationLabel} ${row.evidenceKindLabel}`, filters.citation) &&
      includes(`${row.categoryLabel} ${row.categoryId}`, filters.category) &&
      includes(`${row.networkLabel} ${row.network} ${networkShortLabel(row.network)}`, filters.network) &&
      includes(row.token, filters.token) &&
      (minValue == null || row.tracedValue >= minValue) &&
      (minShare == null || row.sharePct >= minShare)
    );
  });
}

export function holderExportRows(rows: HolderWalletRow[]): Record<string, string | number>[] {
  return rows.map((row) => ({
    Category: row.categoryLabel,
    Network: row.networkLabel,
    Token: row.token,
    "Wallet Address": row.address,
    "Entity / Title": row.entityTitle,
    "Evidence Attribution": row.evidenceEntity || "Unattributed",
    "Investigator Label": row.investigatorLabel || "",
    "Traced Value": row.tracedValue,
    "Net Held (evidence)": row.netHeld,
    "INR Equivalent (evidence)": row.amountInr ?? "Not Available / Pending",
    "Share %": Number(row.sharePct.toFixed(2)),
    "Source Citation": row.citationLabel,
    "Evidence Kind": row.evidenceKindLabel,
  }));
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadHolderMasterSheet(
  rows: HolderWalletRow[],
  format: "csv" | "xlsx",
  crimeNumber: string
) {
  const exportRows = holderExportRows(rows);
  const stamp = crimeNumber.replace(/[^\w]+/g, "_");
  if (format === "csv") {
    const headers = Object.keys(exportRows[0] || {
      Category: "",
      Network: "",
      Token: "",
      "Wallet Address": "",
    });
    const escape = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
    const csv = [
      headers.map(escape).join(","),
      ...exportRows.map((row) => headers.map((h) => escape(row[h] ?? "")).join(",")),
    ].join("\n");
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), `Wallet_Holders_${stamp}.csv`);
    return;
  }
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet(exportRows);
  XLSX.utils.book_append_sheet(workbook, sheet, "Top_Holders");
  const notes = XLSX.utils.aoa_to_sheet([
    ["Disclaimer", "Values are computed only from parsed case evidence. No live chain balances are queried."],
    ["Unattributed", "Wallets without an exchange or suspect label in evidence remain Unattributed."],
    ["Demo seed", `${DEMO_CRYPTO_SEED_FILE} is synthetic demo seed data when present on the case.`],
  ]);
  XLSX.utils.book_append_sheet(workbook, notes, "Notes");
  const out = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const bytes = new Uint8Array(out as ArrayBuffer);
  downloadBlob(
    new Blob([bytes], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
    `Wallet_Holders_${stamp}.xlsx`
  );
}

export function formatTokenAndInr(amount: number, token: string, inr: number | null): string {
  const inrText = inr != null ? formatInr(inr) : "INR Not Available / Pending";
  return `${amount} ${token} · ${inrText}`;
}

export function shortAddress(address: string): string {
  if (address.length <= 18) return address;
  return `${address.slice(0, 10)}…${address.slice(-6)}`;
}

export { networkLabel };
