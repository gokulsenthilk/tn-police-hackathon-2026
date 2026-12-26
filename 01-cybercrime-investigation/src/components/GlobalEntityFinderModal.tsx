"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowUpRight,
  FileSearch,
  Landmark,
  PhoneCall,
  Search,
  User,
  Wallet,
  X,
} from "lucide-react";
import { Citation, InvestigationCase } from "@/lib/types";
import { Button, SearchInput } from "@/components/ui";

export type FinderTargetTab = "CHAT" | "FINANCIAL" | "CRYPTO" | "TELECOM" | "EVIDENCE";

export interface EntitySearchHit {
  id: string;
  caseId: string;
  crimeNumber: string;
  caseTitle: string;
  category: "PHONE" | "BANK" | "CRYPTO" | "DEVICE_IP" | "PERSON";
  categoryLabel: string;
  value: string;
  context: string;
  targetTab: FinderTargetTab;
  citation?: Citation;
}

interface Props {
  cases: InvestigationCase[];
  uiLang: "en" | "ta";
  onClose: () => void;
  onOpenCaseTab: (caseId: string, tab: FinderTargetTab) => void;
  onInspectCitation: (citation: Citation) => void;
}

function searchAllCases(cases: InvestigationCase[], rawQuery: string): EntitySearchHit[] {
  const q = rawQuery.trim().toLowerCase();
  if (q.length < 2) return [];

  const hits: EntitySearchHit[] = [];
  const seen = new Set<string>();

  const pushHit = (hit: EntitySearchHit) => {
    const key = `${hit.caseId}|${hit.category}|${hit.value.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    hits.push(hit);
  };

  for (const c of cases) {
    const fileHashById = new Map(c.files.map((f) => [f.id, f.sha256]));

    // 1. NCRP Trail (accounts, banks, remarks, layer)
    for (const row of c.parsed.ncrp || []) {
      const accounts = [row.sourceAccount, row.beneficiaryAccount].filter(Boolean);
      const blob = [
        row.sourceAccount,
        row.beneficiaryAccount,
        row.bankName,
        row.accountHolder,
        row.ifsc,
        row.transactionId,
        row.acknowledgementNo,
      ]
        .join(" ")
        .toLowerCase();
      if (blob.includes(q)) {
        const matchedVal =
          accounts.find((a) => a.toLowerCase().includes(q)) ||
          row.beneficiaryAccount ||
          row.sourceAccount ||
          row.bankName ||
          row.transactionId;
        pushHit({
          id: `ncrp-${c.id}-${row.fileId}-${row.rowNumber}-${matchedVal}`,
          caseId: c.id,
          crimeNumber: c.crimeNumber,
          caseTitle: c.title,
          category: "BANK",
          categoryLabel: "Bank / NCRP",
          value: matchedVal,
          context: `${row.accountHolder || "Account"} · ${row.bankName || "Bank"} · Layer ${row.layer} · ₹${row.amount.toLocaleString("en-IN")}`,
          targetTab: "FINANCIAL",
          citation: {
            id: `cit-ncrp-${c.id}-${row.rowNumber}`,
            caseId: c.id,
            crimeNumber: c.crimeNumber,
            fileName: row.fileName,
            sheetName: row.sheetName,
            rowNumber: row.rowNumber,
            recordType: "NCRP_TRAIL",
            fileSha256: fileHashById.get(row.fileId) || "",
            excerpt: `${row.sourceAccount} → ${row.beneficiaryAccount} | ${row.bankName} | ₹${row.amount}`,
          },
        });
      }
    }

    // 2. Bank Statements
    for (const row of c.parsed.bank) {
      const blob = [
        row.accountNumber,
        row.bankName,
        row.accountHolder,
        row.counterparty,
        row.referenceNo,
        row.narration,
      ]
        .join(" ")
        .toLowerCase();
      if (blob.includes(q)) {
        const val =
          (row.counterparty.toLowerCase().includes(q) && row.counterparty) ||
          (row.referenceNo.toLowerCase().includes(q) && row.referenceNo) ||
          row.accountNumber;
        const amount = row.debit > 0 ? row.debit : row.credit;
        const direction = row.debit > 0 ? "Debit" : "Credit";
        pushHit({
          id: `bank-${c.id}-${row.fileId}-${row.rowNumber}-${val}`,
          caseId: c.id,
          crimeNumber: c.crimeNumber,
          caseTitle: c.title,
          category: "BANK",
          categoryLabel: "Bank / UPI",
          value: val,
          context: `${direction} ₹${amount.toLocaleString("en-IN")} via ${row.mode} · ${row.bankName || row.narration}`,
          targetTab: "FINANCIAL",
          citation: {
            id: `cit-bank-${c.id}-${row.rowNumber}`,
            caseId: c.id,
            crimeNumber: c.crimeNumber,
            fileName: row.fileName,
            rowNumber: row.rowNumber,
            recordType: "BANK",
            fileSha256: fileHashById.get(row.fileId) || "",
            excerpt: `${row.dateTime} | ${row.accountNumber} | ${direction} ₹${amount} | ${row.counterparty}`,
          },
        });
      }
    }

    // 3. Crypto Wallets & Transactions
    for (const row of c.parsed.crypto || []) {
      const blob = [
        row.fromWallet,
        row.toWallet,
        row.txHash,
        row.exchange,
        row.network,
        row.token,
      ]
        .join(" ")
        .toLowerCase();
      if (blob.includes(q)) {
        const val =
          (row.fromWallet.toLowerCase().includes(q) && row.fromWallet) ||
          (row.toWallet.toLowerCase().includes(q) && row.toWallet) ||
          (row.txHash.toLowerCase().includes(q) && row.txHash) ||
          row.toWallet;
        pushHit({
          id: `crypto-${c.id}-${row.fileId}-${row.rowNumber}-${val}`,
          caseId: c.id,
          crimeNumber: c.crimeNumber,
          caseTitle: c.title,
          category: "CRYPTO",
          categoryLabel: "Crypto Wallet",
          value: val,
          context: `${row.amount} ${row.token} on ${row.network}${row.exchange ? ` · ${row.exchange}` : ""}`,
          targetTab: "CRYPTO",
          citation: {
            id: `cit-crypto-${c.id}-${row.rowNumber}`,
            caseId: c.id,
            crimeNumber: c.crimeNumber,
            fileName: row.fileName,
            sheetName: row.sheetName,
            rowNumber: row.rowNumber,
            recordType: "CRYPTO",
            fileSha256: fileHashById.get(row.fileId) || "",
            excerpt: `${row.fromWallet} → ${row.toWallet} | ${row.amount} ${row.token} | ${row.txHash}`,
          },
        });
      }
    }

    // 4. CAF (SIM Owners)
    for (const row of c.parsed.caf) {
      const blob = [
        row.mobileNumber,
        row.subscriberName,
        row.address,
        row.operator,
        row.idType,
        row.idNumber,
        row.imeiAtActivation,
      ]
        .join(" ")
        .toLowerCase();
      if (blob.includes(q)) {
        const isPersonMatch = row.subscriberName.toLowerCase().includes(q);
        pushHit({
          id: `caf-${c.id}-${row.fileId}-${row.rowNumber}`,
          caseId: c.id,
          crimeNumber: c.crimeNumber,
          caseTitle: c.title,
          category: isPersonMatch ? "PERSON" : "PHONE",
          categoryLabel: isPersonMatch ? "SIM Owner" : "Phone Number",
          value: isPersonMatch ? `${row.subscriberName} (${row.mobileNumber})` : row.mobileNumber,
          context: `${row.operator} · ${row.address}`,
          targetTab: "TELECOM",
          citation: {
            id: `cit-caf-${c.id}-${row.rowNumber}`,
            caseId: c.id,
            crimeNumber: c.crimeNumber,
            fileName: row.fileName,
            rowNumber: row.rowNumber,
            recordType: "CAF",
            fileSha256: fileHashById.get(row.fileId) || "",
            excerpt: `${row.mobileNumber} | ${row.subscriberName} | ${row.operator} | ${row.address}`,
          },
        });
      }
    }

    // 5. CDR (Phones, IMEI, IMSI, Towers)
    for (const row of c.parsed.cdr) {
      const blob = [
        row.callingNumber,
        row.calledNumber,
        row.imei,
        row.imsi,
        row.towerLocation,
      ]
        .join(" ")
        .toLowerCase();
      if (blob.includes(q)) {
        const isDevice =
          row.imei.toLowerCase().includes(q) || row.imsi.toLowerCase().includes(q);
        const val = isDevice
          ? row.imei.toLowerCase().includes(q)
            ? `IMEI ${row.imei}`
            : `IMSI ${row.imsi}`
          : row.callingNumber.toLowerCase().includes(q)
            ? row.callingNumber
            : row.calledNumber;
        pushHit({
          id: `cdr-${c.id}-${row.fileId}-${row.rowNumber}-${val}`,
          caseId: c.id,
          crimeNumber: c.crimeNumber,
          caseTitle: c.title,
          category: isDevice ? "DEVICE_IP" : "PHONE",
          categoryLabel: isDevice ? "Device / SIM" : "Call Record",
          value: val,
          context: `${row.dateTime} · ${row.callingNumber} → ${row.calledNumber} · ${row.towerLocation}`,
          targetTab: "TELECOM",
          citation: {
            id: `cit-cdr-${c.id}-${row.rowNumber}`,
            caseId: c.id,
            crimeNumber: c.crimeNumber,
            fileName: row.fileName,
            rowNumber: row.rowNumber,
            recordType: "CDR",
            fileSha256: fileHashById.get(row.fileId) || "",
            excerpt: `${row.dateTime} | ${row.callingNumber} → ${row.calledNumber} | IMEI ${row.imei} | ${row.towerLocation}`,
          },
        });
      }
    }

    // 6. IPDR (IPs & phones)
    for (const row of c.parsed.ipdr) {
      const blob = [
        row.subscriberNumber,
        row.sourceIp,
        row.destIp,
        row.publicNatIp,
        row.protocol,
      ]
        .join(" ")
        .toLowerCase();
      if (blob.includes(q)) {
        const matchedIp =
          (row.publicNatIp.toLowerCase().includes(q) && row.publicNatIp) ||
          (row.destIp.toLowerCase().includes(q) && row.destIp) ||
          row.sourceIp;
        pushHit({
          id: `ipdr-${c.id}-${row.fileId}-${row.rowNumber}`,
          caseId: c.id,
          crimeNumber: c.crimeNumber,
          caseTitle: c.title,
          category: "DEVICE_IP",
          categoryLabel: "Internet IP",
          value: matchedIp,
          context: `${row.sessionStart} · ${row.subscriberNumber} · ${row.protocol} → ${row.destIp}`,
          targetTab: "TELECOM",
          citation: {
            id: `cit-ipdr-${c.id}-${row.rowNumber}`,
            caseId: c.id,
            crimeNumber: c.crimeNumber,
            fileName: row.fileName,
            rowNumber: row.rowNumber,
            recordType: "IPDR",
            fileSha256: fileHashById.get(row.fileId) || "",
            excerpt: `${row.sessionStart} | ${row.subscriberNumber} | IP ${matchedIp} | ${row.protocol}`,
          },
        });
      }
    }
  }

  return hits.slice(0, 35);
}

function categoryIcon(cat: EntitySearchHit["category"]) {
  if (cat === "BANK") return <Landmark className="h-3.5 w-3.5 text-[var(--ok)]" />;
  if (cat === "CRYPTO") return <Wallet className="h-3.5 w-3.5 text-[var(--violet)]" />;
  if (cat === "PHONE" || cat === "DEVICE_IP") return <PhoneCall className="h-3.5 w-3.5 text-[var(--info)]" />;
  return <User className="h-3.5 w-3.5 text-[var(--accent)]" />;
}

export default function GlobalEntityFinderModal({
  cases,
  uiLang,
  onClose,
  onOpenCaseTab,
  onInspectCitation,
}: Props) {
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const input = containerRef.current?.querySelector("input");
    input?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const hits = useMemo(() => searchAllCases(cases, query), [cases, query]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-start justify-center bg-[var(--overlay)] p-4 pt-10 sm:p-6 sm:pt-16"
      onClick={onClose}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="entity-finder-title"
        className="k-panel k-modal-dialog flex max-h-[calc(100dvh-5rem)] w-full max-w-2xl min-w-0 flex-col overflow-hidden rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="k-panel-head shrink-0">
          <div className="flex min-w-0 items-center gap-2">
            <Search className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <div className="min-w-0">
              <h3 id="entity-finder-title" className="text-sm font-bold text-[var(--text-primary)]">
                {uiLang === "ta"
                  ? "அனைத்து வழக்குகளிலும் தேடுங்கள்"
                  : "Find Phone, Account, Wallet or Person"}
              </h3>
              <div className="text-[11px] text-[var(--text-muted)]">
                {uiLang === "ta"
                  ? "எந்த தொலைபேசி எண், வங்கி கணக்கு, UPI அல்லது பணப்பை முகவரியையும் உள்ளிடவும்"
                  : `Searches across all ${cases.length} loaded cases instantly (offline)`}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
            aria-label="Close finder"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-[var(--border)] bg-[var(--surface-inset)] p-4">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Type phone number, bank account, UPI ID, IMEI, wallet address, or name..."
            aria-label="Search across all cases"
          />
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-[var(--text-muted)]">
            <span>Try:</span>
            {["98401", "AXIS", "USDT", "Selvam"].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setQuery(sample)}
                className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {query.trim().length < 2 ? (
            <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
              Enter at least 2 characters to search phone numbers, bank accounts, UPI IDs, IMEIs, IP addresses, or crypto wallets across all cases.
            </div>
          ) : hits.length === 0 ? (
            <div className="py-8 text-center text-xs text-[var(--text-secondary)]">
              No matching records found for <strong className="text-[var(--text-primary)]">&ldquo;{query.trim()}&rdquo;</strong> across loaded cases.
            </div>
          ) : (
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-[var(--text-muted)]">
                Found {hits.length} matching record{hits.length === 1 ? "" : "s"}
              </div>
              {hits.map((hit) => (
                <div
                  key={hit.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-inset)] p-3 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {categoryIcon(hit.category)}
                      <span className="k-badge">{hit.categoryLabel}</span>
                      <span className="font-mono text-[11px] font-bold text-[var(--accent)]">
                        {hit.crimeNumber}
                      </span>
                    </div>
                    <span className="truncate text-[11px] text-[var(--text-muted)]">
                      {hit.caseTitle}
                    </span>
                  </div>
                  <div className="mt-1.5 break-all font-mono text-xs font-bold text-[var(--text-primary)]">
                    {hit.value}
                  </div>
                  <div className="mt-0.5 break-words text-[11.5px] text-[var(--text-secondary)]">
                    {hit.context}
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<ArrowUpRight className="h-3.5 w-3.5" />}
                      onClick={() => {
                        onOpenCaseTab(hit.caseId, hit.targetTab);
                        onClose();
                      }}
                    >
                      Open in Case
                    </Button>
                    {hit.citation && (
                      <Button
                        size="sm"
                        variant="outline"
                        icon={<FileSearch className="h-3.5 w-3.5" />}
                        onClick={() => {
                          onInspectCitation(hit.citation!);
                          onClose();
                        }}
                      >
                        View Proof ({hit.citation.fileName}:{hit.citation.rowNumber})
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
