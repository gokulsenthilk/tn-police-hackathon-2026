import { buildCryptoWorkbench } from "./cryptoWorkbench";
import { buildFinancialWorkbench } from "./financialWorkbench";
import { BankInfoRequest, InvestigationCase } from "./types";

export interface CaseDashboardRow {
  caseId: string;
  crimeNumber: string;
  ncrpId: string;
  title: string;
  titleTa: string;
  status: InvestigationCase["status"];
  investigator: string;
  reportedFraudInr: number;
  linkedAccounts: number;
  financialTxCount: number;
  atmWithdrawals: number;
  cryptoWallets: number;
  pendingRequests: number;
}

export interface CaseDashboardModel {
  kpis: {
    activeCases: number;
    totalFraudInr: number;
    linkedAccountsOrSuspects: number;
    pendingResponses: number;
  };
  rows: CaseDashboardRow[];
}

export function buildCaseDashboard(
  cases: InvestigationCase[],
  requests: BankInfoRequest[]
): CaseDashboardModel {
  const rows = cases.map((c) => {
    const fin = buildFinancialWorkbench(c, requests);
    const crypto = buildCryptoWorkbench(c);
    const pending = requests.filter((r) => r.caseId === c.id && r.status !== "RESPONDED").length;
    const atmWithdrawals = fin.transactions.filter((t) => t.kind === "WITHDRAWAL").length;
    return {
      caseId: c.id,
      crimeNumber: c.crimeNumber,
      ncrpId: c.ncrpId || "Not Available / Pending",
      title: c.title,
      titleTa: c.titleTa,
      status: c.status,
      investigator: c.investigator || "Not Available / Pending",
      reportedFraudInr: c.totalLossInr,
      linkedAccounts: fin.kpis.accountsInvolved,
      financialTxCount: fin.transactions.length,
      atmWithdrawals,
      cryptoWallets: crypto.kpis.uniqueWallets,
      pendingRequests: Math.max(pending, fin.kpis.pendingResponses),
    };
  });

  const suspectNames = new Set(
    cases.flatMap((c) => c.parsed.caf.map((r) => r.subscriberName).filter(Boolean))
  );

  return {
    kpis: {
      activeCases: cases.filter((c) => c.status === "ACTIVE" || c.status === "UNDER_REVIEW").length,
      totalFraudInr: cases.reduce((s, c) => s + c.totalLossInr, 0),
      linkedAccountsOrSuspects:
        rows.reduce((s, r) => s + r.linkedAccounts, 0) + suspectNames.size,
      pendingResponses: rows.reduce((s, r) => s + r.pendingRequests, 0),
    },
    rows,
  };
}
