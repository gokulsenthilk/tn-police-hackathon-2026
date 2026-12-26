import {
  Citation,
  CryptoNetwork,
  CryptoTxRow,
  InvestigationCase,
  RejectedRow,
  WalletRole,
} from "./types";

export interface CryptoWalletSummary {
  address: string;
  network: CryptoNetwork;
  role: WalletRole;
  exchange: string;
  totalReceived: number;
  totalSent: number;
  txCount: number;
  token: string;
  citation: Citation;
}

export interface CryptoWorkbenchModel {
  rows: CryptoTxRow[];
  wallets: CryptoWalletSummary[];
  hops: { role: string; wallets: CryptoWalletSummary[] }[];
  kpis: {
    totalUsdt: number;
    totalInr: number | null;
    uniqueWallets: number;
    txCount: number;
    totalFees: number;
    feeSummary: string;
    exchanges: string[];
  };
}

function getFileHash(c: InvestigationCase, fileName: string): string {
  return c.files.find((f) => f.fileName === fileName)?.sha256 || "pending";
}

function citationFor(c: InvestigationCase, row: CryptoTxRow): Citation {
  return {
    id: `cit-crypto-${row.fileId}-${row.rowNumber}`,
    caseId: c.id,
    crimeNumber: c.crimeNumber,
    fileName: row.fileName,
    rowNumber: row.rowNumber,
    recordType: "CRYPTO",
    sheetName: row.sheetName,
    excerpt: `${row.timestamp} | ${row.fromWallet} → ${row.toWallet} | ${row.amount} ${row.token} | ${row.txHash}`,
    fileSha256: getFileHash(c, row.fileName),
  };
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeNetwork(raw: string): CryptoNetwork {
  const v = raw.toUpperCase();
  if (v.includes("TRON") || v.includes("TRC")) return "TRON_TRC20";
  if (v.includes("ETH") || v.includes("ERC")) return "ETH_ERC20";
  if (v.includes("BTC") || v.includes("BITCOIN")) return "BTC";
  return "OTHER";
}

function normalizeRole(raw: string): WalletRole {
  const v = raw.toUpperCase();
  if (v.includes("ORIGIN") || v.includes("ON-RAMP") || v.includes("ONRAMP") || v.includes("VICTIM")) {
    return "ORIGIN";
  }
  if (v.includes("MULE") || v.includes("LAYER 1") || v.includes("LAYER1") || v.includes("LAYER-1")) {
    return "MULE";
  }
  if (v.includes("EXCHANGE") || v.includes("DEPOSIT")) return "EXCHANGE_DEPOSIT";
  if (v.includes("HOP") || v.includes("INTERMEDIATE")) return "INTERMEDIATE_HOP";
  return "UNKNOWN";
}

export function networkLabel(network: CryptoNetwork): string {
  if (network === "TRON_TRC20") return "TRON / TRC-20";
  if (network === "ETH_ERC20") return "Ethereum / ERC-20";
  if (network === "BTC") return "Bitcoin";
  return "Other";
}

export function roleLabel(role: WalletRole): string {
  if (role === "ORIGIN") return "Origin";
  if (role === "MULE") return "Layer 1 / Mule";
  if (role === "INTERMEDIATE_HOP") return "Intermediate Hop";
  if (role === "EXCHANGE_DEPOSIT") return "Exchange Deposit";
  return "Unknown";
}

export function parseCryptoCsvContent(params: {
  caseId: string;
  fileId: string;
  fileName: string;
  rawContent: string;
  sheetName?: string;
}): { rows: CryptoTxRow[]; rejected: RejectedRow[]; warnings: string[] } {
  const lines = params.rawContent.replace(/\r\n/g, "\n").split("\n").filter((l) => l.trim());
  const rejected: RejectedRow[] = [];
  const warnings: string[] = [];
  if (lines.length < 2) {
    return { rows: [], rejected, warnings: ["Crypto sheet has no data rows."] };
  }
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const idx = (keys: string[]) => headers.findIndex((h) => keys.some((k) => h.includes(k)));
  const iHash = idx(["tx_hash", "txid", "hash"]);
  const iTime = idx(["timestamp", "date", "time"]);
  const iNet = idx(["network", "chain"]);
  const iFrom = idx(["from_wallet", "from"]);
  const iTo = idx(["to_wallet", "to"]);
  const iToken = idx(["token", "asset"]);
  const iAmt = idx(["amount"]);
  const iInr = idx(["amount_inr", "inr"]);
  const iFee = idx(["network_fee", "fee"]);
  const iFeeTok = idx(["fee_token"]);
  const iFromRole = idx(["from_role"]);
  const iToRole = idx(["to_role"]);
  const iEx = idx(["exchange"]);

  const rows: CryptoTxRow[] = [];
  for (let r = 1; r < lines.length; r++) {
    const cols = parseCsvLine(lines[r]);
    const txHash = cols[iHash >= 0 ? iHash : 0] || "";
    const fromWallet = cols[iFrom >= 0 ? iFrom : 3] || "";
    const toWallet = cols[iTo >= 0 ? iTo : 4] || "";
    const amount = Number(cols[iAmt >= 0 ? iAmt : 6]);
    if (!txHash || !fromWallet || !toWallet || !Number.isFinite(amount) || amount <= 0) {
      rejected.push({
        rowNumber: r + 1,
        reason: "Missing tx hash, wallet, or valid amount",
        rawSnippet: lines[r].slice(0, 100),
      });
      continue;
    }
    const inrRaw = iInr >= 0 ? cols[iInr] : "";
    const inr = inrRaw ? Number(inrRaw) : NaN;
    rows.push({
      caseId: params.caseId,
      fileId: params.fileId,
      fileName: params.fileName,
      sheetName: params.sheetName || "CSV",
      rowNumber: r + 1,
      txHash,
      timestamp: cols[iTime >= 0 ? iTime : 1] || "",
      network: normalizeNetwork(cols[iNet >= 0 ? iNet : 2] || ""),
      fromWallet,
      toWallet,
      token: cols[iToken >= 0 ? iToken : 5] || "USDT",
      amount,
      amountInr: Number.isFinite(inr) ? inr : null,
      networkFee: Number(cols[iFee >= 0 ? iFee : 8]) || 0,
      feeToken: cols[iFeeTok >= 0 ? iFeeTok : 9] || "",
      fromRole: normalizeRole(cols[iFromRole >= 0 ? iFromRole : 10] || ""),
      toRole: normalizeRole(cols[iToRole >= 0 ? iToRole : 11] || ""),
      exchange: cols[iEx >= 0 ? iEx : 12] || "",
    });
  }
  return { rows, rejected, warnings };
}

export function buildCryptoWorkbench(c: InvestigationCase): CryptoWorkbenchModel {
  const rows = [...(c.parsed.crypto || [])].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const walletMap = new Map<string, CryptoWalletSummary>();

  const ensure = (
    address: string,
    network: CryptoNetwork,
    role: WalletRole,
    exchange: string,
    token: string,
    citation: Citation
  ) => {
    const key = `${network}::${address}`;
    const existing = walletMap.get(key);
    if (existing) {
      if (existing.role === "UNKNOWN" && role !== "UNKNOWN") existing.role = role;
      if (!existing.exchange && exchange) existing.exchange = exchange;
      existing.txCount += 1;
      return existing;
    }
    const created: CryptoWalletSummary = {
      address,
      network,
      role,
      exchange,
      totalReceived: 0,
      totalSent: 0,
      txCount: 1,
      token,
      citation,
    };
    walletMap.set(key, created);
    return created;
  };

  rows.forEach((row) => {
    const cit = citationFor(c, row);
    const from = ensure(row.fromWallet, row.network, row.fromRole, "", row.token, cit);
    const to = ensure(
      row.toWallet,
      row.network,
      row.toRole,
      row.exchange,
      row.token,
      cit
    );
    from.totalSent += row.amount;
    to.totalReceived += row.amount;
  });

  const wallets = [...walletMap.values()];
  const hops = [
    { role: "Victim / On-Ramp", wallets: wallets.filter((w) => w.role === "ORIGIN") },
    { role: "Layer 1 / Mule", wallets: wallets.filter((w) => w.role === "MULE") },
    { role: "Hop 1 / Intermediate", wallets: wallets.filter((w) => w.role === "INTERMEDIATE_HOP") },
    { role: "Exchange Deposit", wallets: wallets.filter((w) => w.role === "EXCHANGE_DEPOSIT") },
    { role: "Unknown", wallets: wallets.filter((w) => w.role === "UNKNOWN") },
  ].filter((h) => h.wallets.length > 0);

  const inrValues = rows.map((r) => r.amountInr).filter((n): n is number => n != null);
  return {
    rows,
    wallets,
    hops,
    kpis: {
      totalUsdt: rows.reduce((s, r) => s + (r.token.toUpperCase() === "USDT" ? r.amount : 0), 0),
      totalInr: inrValues.length ? inrValues.reduce((s, n) => s + n, 0) : null,
      uniqueWallets: wallets.length,
      txCount: rows.length,
      totalFees: rows.reduce((s, r) => s + r.networkFee, 0),
      feeSummary: (() => {
        const byToken = new Map<string, number>();
        rows.forEach((r) => {
          const token = r.feeToken || "fee";
          byToken.set(token, (byToken.get(token) || 0) + r.networkFee);
        });
        return [...byToken.entries()]
          .map(([token, amt]) => `${Number(amt.toFixed(4))} ${token}`)
          .join(" · ") || "Not Available / Pending";
      })(),
      exchanges: [...new Set(rows.map((r) => r.exchange).filter(Boolean))],
    },
  };
}

export function cryptoCitation(c: InvestigationCase, row: CryptoTxRow): Citation {
  return citationFor(c, row);
}

export const SAMPLE_CRYPTO_CSV = `tx_hash,timestamp,network,from_wallet,to_wallet,token,amount,amount_inr,network_fee,fee_token,from_role,to_role,exchange
a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcd01,2026-11-29 03:05:12,TRON / TRC-20,TMuleOnRamp9xK2pQ7vL4nR8sT1uV3wX5yZ,THop1LayerA8cD2eF4gH6iJ8kL0mN2oP4q,USDT,12000,1020000,1.1,TRX,ORIGIN,INTERMEDIATE_HOP,
b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcd02,2026-11-29 03:18:44,TRON / TRC-20,THop1LayerA8cD2eF4gH6iJ8kL0mN2oP4q,THop2LayerB7cE1fG3hI5jK7lM9nO1pQ3r,USDT,11940,1014900,1.0,TRX,INTERMEDIATE_HOP,INTERMEDIATE_HOP,
c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcd03,2026-11-29 03:41:09,TRON / TRC-20,THop2LayerB7cE1fG3hI5jK7lM9nO1pQ3r,TWazirDepositC6dF8gH0iJ2kL4mN6oP8q,USDT,11880,1009800,1.0,TRX,INTERMEDIATE_HOP,EXCHANGE_DEPOSIT,WazirX
d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcd04,2026-11-29 04:02:55,Ethereum / ERC-20,0xMuleOnRamp91ab23cd45ef67890123456789abcd,0xHopEthA12bc34de56fg78hi90jk12lm34no56,USDT,3500,297500,4.8,ETH,ORIGIN,INTERMEDIATE_HOP,
e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcd05,2026-11-29 04:27:31,Ethereum / ERC-20,0xHopEthA12bc34de56fg78hi90jk12lm34no56,0xBinanceDepB98zy76xw54vu32ts10rq98po76,USDT,3488,296480,5.1,ETH,INTERMEDIATE_HOP,EXCHANGE_DEPOSIT,Binance`;
