import { formatInr } from "./crypto";
import {
  BankInfoRequest,
  Citation,
  HoldStatus,
  InvestigationCase,
  MoneyTrailMode,
  NcrpTrailRow,
} from "./types";

export interface WorkbenchAccount {
  accountNumber: string;
  accountHolder: string;
  bankName: string;
  ifsc: string;
  layer: number;
  isVictim: boolean;
  isCashTerminal: boolean;
  amountReceived: number;
  amountTransferredOnward: number;
  amountWithdrawn: number;
  amountHeld: number;
  unresolvedBalance: number;
  holdStatus: HoldStatus;
  bankResponse: string;
  pendingResponse: boolean;
  citations: Citation[];
}

export interface WorkbenchTxn {
  id: string;
  kind: "INFLOW" | "ONWARD" | "WITHDRAWAL";
  layer: number;
  sourceAccount: string;
  beneficiaryAccount: string;
  amount: number;
  mode: MoneyTrailMode;
  dateTime: string;
  transactionId: string;
  citation: Citation;
  row: NcrpTrailRow;
}

export interface LayerBucket {
  layer: number;
  label: string;
  accounts: WorkbenchAccount[];
}

export interface WorkbenchKpis {
  accountsInvolved: number;
  totalReportedLoss: number;
  totalTracedInflow: number;
  totalOnwardTransfers: number;
  totalAtmCashWithdrawals: number;
  amountHeldFrozen: number;
  unresolvedGap: number;
  transactionLayers: number;
  pendingResponses: number;
  reportReadiness: "READY" | "PARTIAL" | "NOT_READY";
  reportReadinessLabel: string;
}

export interface FinancialWorkbenchModel {
  rows: NcrpTrailRow[];
  accounts: WorkbenchAccount[];
  transactions: WorkbenchTxn[];
  layers: LayerBucket[];
  kpis: WorkbenchKpis;
  missingItems: string[];
}

function getFileHash(c: InvestigationCase, fileName: string): string {
  return c.files.find((f) => f.fileName === fileName)?.sha256 || "pending";
}

function citationFor(c: InvestigationCase, row: NcrpTrailRow): Citation {
  return {
    id: `cit-ncrp-${row.fileId}-${row.sheetName}-${row.rowNumber}`,
    caseId: c.id,
    crimeNumber: c.crimeNumber,
    fileName: row.fileName,
    rowNumber: row.rowNumber,
    recordType: "NCRP_TRAIL",
    sheetName: row.sheetName,
    excerpt: `${row.dateTime} | L${row.layer} ${row.sourceAccount} → ${row.beneficiaryAccount} | ${row.mode} ${formatInr(row.amount)} | ${row.transactionId || "no-UTR"}`,
    fileSha256: getFileHash(c, row.fileName),
  };
}

function txnKey(row: NcrpTrailRow): string {
  return (
    row.transactionId ||
    `${row.sourceAccount}|${row.beneficiaryAccount}|${row.amount}|${row.dateTime}|${row.mode}`
  );
}

function uniqueRows(rows: NcrpTrailRow[]): NcrpTrailRow[] {
  const seen = new Set<string>();
  const out: NcrpTrailRow[] = [];
  for (const row of rows) {
    const key = txnKey(row);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return out;
}

function isWithdrawal(mode: MoneyTrailMode, account: string, holder: string): boolean {
  if (mode === "ATM" || mode === "CASH") return true;
  const blob = `${account} ${holder}`.toUpperCase();
  return blob.includes("ATM") || blob.includes("CASH WITHDRAW");
}

function worseHold(a: HoldStatus, b: HoldStatus): HoldStatus {
  const rank: Record<HoldStatus, number> = {
    NONE: 0,
    RELEASED: 1,
    HOLD_REQUESTED: 2,
    PENDING_RESPONSE: 3,
    PARTIAL_HOLD: 4,
    FROZEN: 5,
  };
  return rank[b] > rank[a] ? b : a;
}

export function deriveTrailFromBank(c: InvestigationCase): NcrpTrailRow[] {
  return c.parsed.bank.map((row) => {
    const withdrawal = row.mode === "ATM" || row.mode === "POS";
    const credit = row.credit > 0;
    return {
      caseId: c.id,
      fileId: row.fileId,
      fileName: row.fileName,
      sheetName: "BankStatement",
      rowNumber: row.rowNumber,
      acknowledgementNo: "",
      crimeNo: c.crimeNumber,
      layer: credit ? 1 : withdrawal ? 2 : 2,
      sourceAccount: credit ? row.counterparty || "VICTIM" : row.accountNumber,
      sourceHolder: credit ? row.counterparty : row.accountHolder,
      sourceBank: credit ? "" : row.bankName,
      sourceIfsc: "",
      beneficiaryAccount: credit
        ? row.accountNumber
        : withdrawal
          ? row.counterparty || "ATM-CASH"
          : row.counterparty || "UNKNOWN",
      accountHolder: credit ? row.accountHolder : row.counterparty,
      bankName: credit ? row.bankName : "",
      ifsc: "",
      transactionId: row.referenceNo,
      amount: credit ? row.credit : row.debit,
      dateTime: row.dateTime,
      mode: row.mode === "POS" ? "POS" : row.mode,
      holdStatus: "NONE",
      amountHeld: 0,
      bankResponse: row.narration,
      balance: row.balance,
    };
  });
}

export function getTrailRows(c: InvestigationCase): NcrpTrailRow[] {
  if (c.parsed.ncrp?.length) return c.parsed.ncrp;
  return deriveTrailFromBank(c);
}

export function buildFinancialWorkbench(
  c: InvestigationCase,
  requests: BankInfoRequest[] = []
): FinancialWorkbenchModel {
  const rows = uniqueRows(getTrailRows(c)).filter((r) => r.amount > 0);
  const accountMap = new Map<string, WorkbenchAccount>();

  const ensure = (
    accountNumber: string,
    extras: Partial<WorkbenchAccount>
  ): WorkbenchAccount => {
    const key = accountNumber || "UNKNOWN";
    const existing = accountMap.get(key);
    if (existing) {
      existing.accountHolder = existing.accountHolder || extras.accountHolder || "";
      existing.bankName = existing.bankName || extras.bankName || "";
      existing.ifsc = existing.ifsc || extras.ifsc || "";
      if (extras.layer != null) existing.layer = Math.min(existing.layer, extras.layer);
      if (extras.holdStatus) existing.holdStatus = worseHold(existing.holdStatus, extras.holdStatus);
      if ((extras.amountHeld || 0) > existing.amountHeld) existing.amountHeld = extras.amountHeld || 0;
      if (extras.bankResponse) existing.bankResponse = extras.bankResponse;
      if (extras.pendingResponse) existing.pendingResponse = true;
      if (extras.isVictim) existing.isVictim = true;
      if (extras.isCashTerminal) existing.isCashTerminal = true;
      return existing;
    }
    const created: WorkbenchAccount = {
      accountNumber: key,
      accountHolder: extras.accountHolder || "",
      bankName: extras.bankName || "",
      ifsc: extras.ifsc || "",
      layer: extras.layer ?? 0,
      isVictim: Boolean(extras.isVictim),
      isCashTerminal: Boolean(extras.isCashTerminal),
      amountReceived: 0,
      amountTransferredOnward: 0,
      amountWithdrawn: 0,
      amountHeld: extras.amountHeld || 0,
      unresolvedBalance: 0,
      holdStatus: extras.holdStatus || "NONE",
      bankResponse: extras.bankResponse || "",
      pendingResponse: Boolean(extras.pendingResponse),
      citations: [],
    };
    accountMap.set(key, created);
    return created;
  };

  const transactions: WorkbenchTxn[] = [];

  rows.forEach((row) => {
    const cit = citationFor(c, row);
    const withdrawal = isWithdrawal(row.mode, row.beneficiaryAccount, row.accountHolder);
    const source = ensure(row.sourceAccount, {
      accountHolder: row.sourceHolder,
      bankName: row.sourceBank,
      ifsc: row.sourceIfsc,
      layer: Math.max(0, row.layer - 1),
      isVictim: row.layer <= 1,
    });
    const dest = ensure(row.beneficiaryAccount, {
      accountHolder: row.accountHolder,
      bankName: row.bankName,
      ifsc: row.ifsc,
      layer: withdrawal ? row.layer : row.layer,
      isCashTerminal: withdrawal,
      holdStatus:
        row.holdStatus === "NONE" && row.amountHeld > 0 ? "PARTIAL_HOLD" : row.holdStatus,
      amountHeld: row.amountHeld,
      bankResponse: row.bankResponse,
      pendingResponse:
        !withdrawal &&
        (row.holdStatus === "PENDING_RESPONSE" ||
          /await|pending|no bank response/i.test(row.bankResponse)),
    });
    source.citations.push(cit);
    dest.citations.push(cit);

    if (row.layer <= 1 && !withdrawal) {
      source.amountTransferredOnward += row.amount;
      dest.amountReceived += row.amount;
      transactions.push({
        id: txnKey(row),
        kind: "INFLOW",
        layer: row.layer,
        sourceAccount: row.sourceAccount,
        beneficiaryAccount: row.beneficiaryAccount,
        amount: row.amount,
        mode: row.mode,
        dateTime: row.dateTime,
        transactionId: row.transactionId,
        citation: cit,
        row,
      });
    } else if (withdrawal) {
      source.amountWithdrawn += row.amount;
      dest.amountReceived += row.amount;
      transactions.push({
        id: txnKey(row),
        kind: "WITHDRAWAL",
        layer: row.layer,
        sourceAccount: row.sourceAccount,
        beneficiaryAccount: row.beneficiaryAccount,
        amount: row.amount,
        mode: row.mode,
        dateTime: row.dateTime,
        transactionId: row.transactionId,
        citation: cit,
        row,
      });
    } else {
      source.amountTransferredOnward += row.amount;
      dest.amountReceived += row.amount;
      transactions.push({
        id: txnKey(row),
        kind: "ONWARD",
        layer: row.layer,
        sourceAccount: row.sourceAccount,
        beneficiaryAccount: row.beneficiaryAccount,
        amount: row.amount,
        mode: row.mode,
        dateTime: row.dateTime,
        transactionId: row.transactionId,
        citation: cit,
        row,
      });
    }
  });

  const caseRequests = requests.filter((r) => r.caseId === c.id);
  caseRequests.forEach((req) => {
    if (!req.accountNumber) return;
    const acc = ensure(req.accountNumber, {
      bankName: req.bankName,
      ifsc: req.ifsc,
      holdStatus: req.holdStatus,
      amountHeld: req.amountHeld,
      pendingResponse: req.status !== "RESPONDED" && req.kind !== "TELECOM",
      bankResponse: req.responseReceived || req.notes,
    });
    if (req.amountHeld > acc.amountHeld) acc.amountHeld = req.amountHeld;
    acc.holdStatus = worseHold(acc.holdStatus, req.holdStatus);
    if (req.status !== "RESPONDED") acc.pendingResponse = true;
  });

  const accounts = [...accountMap.values()].map((acc) => {
    const remaining = Math.max(
      0,
      acc.amountReceived - acc.amountTransferredOnward - acc.amountWithdrawn
    );
    const unresolved = Math.max(0, remaining - acc.amountHeld);
    return { ...acc, unresolvedBalance: acc.isVictim ? 0 : unresolved };
  });

  const tracedInflow = transactions
    .filter((t) => t.kind === "INFLOW")
    .reduce((s, t) => s + t.amount, 0);
  const firstHopOnward = transactions
    .filter((t) => t.kind === "ONWARD" && t.layer === 2)
    .reduce((s, t) => s + t.amount, 0);
  const onwardFallback = transactions
    .filter((t) => t.kind === "ONWARD")
    .reduce((s, t) => s + t.amount, 0);
  const atmCash = transactions
    .filter((t) => t.kind === "WITHDRAWAL")
    .reduce((s, t) => s + t.amount, 0);
  const held = accounts
    .filter((a) => !a.isVictim && !a.isCashTerminal)
    .reduce((s, a) => s + a.amountHeld, 0);
  const pendingFromRows = accounts.filter((a) => a.pendingResponse).length;
  const pendingFromTracker = caseRequests.filter((r) => r.status !== "RESPONDED").length;
  const pendingResponses = Math.max(pendingFromRows, pendingFromTracker);
  const maxLayer = rows.reduce((m, r) => Math.max(m, r.layer), 0);
  const unresolvedGap = Math.max(0, c.totalLossInr - held);

  let reportReadiness: WorkbenchKpis["reportReadiness"] = "READY";
  let reportReadinessLabel = "Trail reconstructed · holds recorded";
  if (pendingResponses > 0 || unresolvedGap > c.totalLossInr * 0.5) {
    reportReadiness = "NOT_READY";
    reportReadinessLabel = "Pending bank replies or large unsecured gap";
  } else if (unresolvedGap > 0 || accounts.some((a) => a.unresolvedBalance > 0)) {
    reportReadiness = "PARTIAL";
    reportReadinessLabel = "Partial trail · residual balances remain";
  }

  const layers: LayerBucket[] = [];
  const victimAccounts = accounts.filter((a) => a.isVictim && !a.isCashTerminal);
  if (victimAccounts.length) {
    layers.push({ layer: 0, label: "Victim Account", accounts: victimAccounts });
  }
  for (let layer = 1; layer <= Math.max(maxLayer, 1); layer++) {
    const bucket = accounts.filter(
      (a) => !a.isVictim && !a.isCashTerminal && a.layer === layer
    );
    if (bucket.length) {
      layers.push({
        layer,
        label: layer === 1 ? "Layer 1 Beneficiary Accounts" : `Layer ${layer} Accounts`,
        accounts: bucket,
      });
    }
  }
  const cash = accounts.filter((a) => a.isCashTerminal);
  if (cash.length) {
    layers.push({ layer: maxLayer + 1, label: "ATM / Cash Withdrawals", accounts: cash });
  }

  const missingItems: string[] = [];
  if (!c.parsed.ncrp?.length) {
    missingItems.push("No NCRP / CFCFRMS money-trail sheet is parsed yet; trail is inferred from bank statements.");
  }
  accounts
    .filter((a) => a.pendingResponse && !a.isCashTerminal)
    .forEach((a) =>
      missingItems.push(
        `Pending bank response for ${a.accountNumber} (${a.accountHolder || a.bankName || "unknown holder"}).`
      )
    );
  if (atmCash > 0) {
    missingItems.push(
      `ATM / cash withdrawals totalling ${formatInr(atmCash)} need CCTV and terminal logs.`
    );
  }
  if (held <= 0) {
    missingItems.push("No held or frozen amount is recorded against beneficiary accounts.");
  }
  caseRequests
    .filter((r) => r.kind === "TELECOM" && r.status !== "RESPONDED")
    .forEach((r) => missingItems.push(`Telecom response pending: ${r.targetLabel}.`));

  return {
    rows,
    accounts: accounts.sort((a, b) => a.layer - b.layer || a.accountNumber.localeCompare(b.accountNumber)),
    transactions: transactions.sort((a, b) => a.dateTime.localeCompare(b.dateTime)),
    layers,
    missingItems,
    kpis: {
      accountsInvolved: accounts.filter((a) => !a.isCashTerminal).length,
      totalReportedLoss: c.totalLossInr,
      totalTracedInflow: tracedInflow,
      totalOnwardTransfers: firstHopOnward || onwardFallback,
      totalAtmCashWithdrawals: atmCash,
      amountHeldFrozen: held,
      unresolvedGap,
      transactionLayers: maxLayer,
      pendingResponses,
      reportReadiness,
      reportReadinessLabel,
    },
  };
}

export function accountTransactions(
  model: FinancialWorkbenchModel,
  accountNumber: string
): WorkbenchTxn[] {
  return model.transactions.filter(
    (t) => t.sourceAccount === accountNumber || t.beneficiaryAccount === accountNumber
  );
}

export function holdBadgeLabel(status: HoldStatus): string {
  switch (status) {
    case "FROZEN":
      return "Frozen";
    case "PARTIAL_HOLD":
      return "Partial hold";
    case "HOLD_REQUESTED":
      return "Hold requested";
    case "PENDING_RESPONSE":
      return "Pending bank response";
    case "RELEASED":
      return "Released";
    default:
      return "No hold";
  }
}
