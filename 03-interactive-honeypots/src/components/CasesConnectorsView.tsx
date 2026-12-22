"use client";

import { useState } from "react";
import { Briefcase, PlusCircle, Plug } from "lucide-react";
import { useAppState } from "@/lib/store";
import { FraudCategory, PlatformType } from "@/lib/types";
import { NavTab } from "./Sidebar";

export function CasesConnectorsView({
  onSelectTab,
}: {
  onSelectTab: (tab: NavTab) => void;
}) {
  const { cases, connectors, createCaseAndConversation } = useAppState();

  const [caseRef, setCaseRef] = useState("TN-CCW-2026-0430");
  const [title, setTitle] = useState("");
  const [fraudCategory, setFraudCategory] = useState<FraudCategory>("Fraudulent E-Commerce");
  const [platform, setPlatform] = useState<PlatformType>("Telegram");
  const [leadIdentifier, setLeadIdentifier] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("/test-stores/store-a");
  const [background, setBackground] = useState("");
  const [objective, setObjective] = useState(
    "Passively elicit UPI/bank payment identifiers and cross-platform handles without making any payment."
  );
  const [scope, setScope] = useState(
    "Authorised test account only. Zero payment, zero OTP/password sharing, no unapproved account expansion."
  );
  const [createdBanner, setCreatedBanner] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !leadIdentifier.trim()) return;
    createCaseAndConversation({
      caseRef,
      title,
      fraudCategory,
      platform,
      leadIdentifier,
      websiteUrl,
      background: background || "NCRP complaint intake — pending honeypot verification.",
      engagementObjective: objective,
      permittedScope: scope,
    });
    setCreatedBanner(`Case ${caseRef} created and queued in Live Honeypot Chats (Pending Officer Approval).`);
    setTitle("");
    setLeadIdentifier("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-amber-400" />
          Case Intake &amp; 6-Platform Connector Architecture
        </h1>
        <p className="text-xs text-[var(--text-secondary)] mt-1">
          Create investigator-approved honeypot cases and inspect standardized connector status,
          live webhook routes, and platform API limitations (Section B(c), B(n), D.10).
        </p>
      </div>

      {/* Case Creation Form */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-2">
          <PlusCircle className="w-4 h-4" /> New Case &amp; Suspect Lead Intake
        </h2>

        {createdBanner && (
          <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-200 flex items-center justify-between">
            <span>{createdBanner}</span>
            <button
              onClick={() => onSelectTab("conversations")}
              className="font-bold text-amber-300 underline"
            >
              Open in Live Chats →
            </button>
          </div>
        )}

        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <input
            value={caseRef}
            onChange={(e) => setCaseRef(e.target.value)}
            placeholder="Case Reference (e.g. TN-CCW-2026-0430)"
            className="rounded-md bg-[var(--bg)] border border-[var(--border-strong)] px-3 py-2 text-[var(--text-primary)]"
            required
          />
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Case Title (e.g. Madurai Fake Job Desk)"
            className="rounded-md bg-[var(--bg)] border border-[var(--border-strong)] px-3 py-2 text-[var(--text-primary)]"
            required
          />
          <select
            value={fraudCategory}
            onChange={(e) => setFraudCategory(e.target.value as FraudCategory)}
            className="rounded-md bg-[var(--bg)] border border-[var(--border-strong)] px-3 py-2 text-[var(--text-primary)]"
          >
            <option>Fraudulent E-Commerce</option>
            <option>Online Investment &amp; Trading Fraud</option>
            <option>Task-Based Scam</option>
            <option>Fake Employment &amp; Recruitment</option>
            <option>Customer-Care Impersonation</option>
            <option>Loan &amp; Financial-Service Fraud</option>
          </select>
          <select
            value={platform}
            onChange={(e) => setPlatform(e.target.value as PlatformType)}
            className="rounded-md bg-[var(--bg)] border border-[var(--border-strong)] px-3 py-2 text-[var(--text-primary)]"
          >
            <option>Telegram</option>
            <option>WhatsApp</option>
            <option>Instagram</option>
            <option>Facebook Messenger</option>
            <option>X</option>
            <option>E-Commerce</option>
          </select>
          <input
            value={leadIdentifier}
            onChange={(e) => setLeadIdentifier(e.target.value)}
            placeholder="Suspect Handle / Phone (e.g. @test_scam_handle)"
            className="rounded-md bg-[var(--bg)] border border-[var(--border-strong)] px-3 py-2 text-[var(--text-primary)]"
            required
          />
          <input
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="Optional Website URL"
            className="rounded-md bg-[var(--bg)] border border-[var(--border-strong)] px-3 py-2 text-[var(--text-primary)]"
          />
          <input
            value={background}
            onChange={(e) => setBackground(e.target.value)}
            placeholder="Background & NCRP Reference"
            className="md:col-span-3 rounded-md bg-[var(--bg)] border border-[var(--border-strong)] px-3 py-2 text-[var(--text-primary)]"
          />
          <input
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            placeholder="Approved Engagement Objective"
            className="md:col-span-2 rounded-md bg-[var(--bg)] border border-[var(--border-strong)] px-3 py-2 text-[var(--text-primary)]"
          />
          <button
            type="submit"
            className="rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] font-bold py-2 px-4"
          >
            Create Case (Pending Approval)
          </button>
        </form>
      </section>

      {/* Active Cases List */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Registered Investigation Cases ({cases.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {cases.map((c) => (
            <div
              key={c.id}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-4 space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono-code font-bold text-amber-400">{c.caseRef}</span>
                <span className="rounded bg-[var(--surface-hover)] px-2 py-0.5 text-[10px] text-emerald-300">
                  {c.status}
                </span>
              </div>
              <div className="font-semibold text-[var(--text-primary)]">{c.title}</div>
              <div className="text-[var(--text-secondary)]">{c.fraudCategory} · {c.platform}</div>
              <div className="font-mono-code text-[11px] text-cyan-300">{c.leadIdentifier}</div>
              <p className="text-[var(--text-secondary)] line-clamp-2 pt-1">{c.background}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6-Platform Connector Registry */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)] flex items-center gap-2">
          <Plug className="w-4 h-4 text-cyan-400" />
          Standardized Platform Connectors (Simulated vs Live Readiness)
        </h2>
        <div className="space-y-3">
          {connectors.map((conn) => (
            <div
              key={conn.id}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-4 text-xs space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-bold text-[var(--text-primary)] mr-2">{conn.platform}</span>
                  <span className="font-mono-code text-cyan-300">{conn.accountHandle}</span>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold border ${
                    conn.status === "Live Connected"
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                      : conn.status === "Connected (Test Harness)"
                        ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/40"
                        : conn.status === "Pending Approval"
                          ? "bg-[var(--accent)]/15 text-amber-300 border-amber-500/40"
                          : "bg-rose-500/15 text-rose-300 border-rose-500/40"
                  }`}
                >
                  {conn.status}
                </span>
              </div>
              <div className="text-[var(--text-secondary)]">
                <strong>API Spec:</strong> {conn.apiSpec}
                {conn.webhookPath && (
                  <span className="ml-3 font-mono-code text-amber-300">
                    Endpoint: {conn.webhookPath}
                  </span>
                )}
              </div>
              <div className="text-[var(--text-secondary)]">
                <strong>Transparent Limitation / Access Note:</strong> {conn.limitations}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
