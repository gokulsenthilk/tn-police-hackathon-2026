"use client";

import { useState } from "react";
import { Briefcase, PlusCircle, Plug } from "lucide-react";
import { useAppState } from "@/lib/store";
import { FraudCategory, PlatformType } from "@/lib/types";
import { Button, Input, SearchableSelect } from "@/components/ui";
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
    <div className="min-w-0 space-y-4">
      <div className="k-panel px-4 py-4 sm:px-5">
        <div className="k-section-eyebrow flex-wrap">
          <Briefcase className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>Cases &amp; Platform Channels</span>
          <span className="text-[var(--border-strong)]">·</span>
          <span lang="ta" className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
            வழக்குகள் &amp; தள இணைப்புகள்
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
          Add new officer-approved honeypot cases and check connection status across all 6 supported messaging and storefront platforms.
        </p>
      </div>

      {/* Case Creation Form */}
      <section className="min-w-0 space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-2">
          <PlusCircle className="w-4 h-4" /> New Case &amp; Suspect Lead Intake
        </h2>

        {createdBanner && (
          <div className="flex flex-col gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/30 p-3 text-xs text-emerald-200 sm:flex-row sm:items-center sm:justify-between">
            <span className="min-w-0">{createdBanner}</span>
            <button
              onClick={() => onSelectTab("conversations")}
              className="min-h-11 shrink-0 font-bold text-amber-300 underline sm:min-h-0"
            >
              Open in Live Chats →
            </button>
          </div>
        )}

        <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <Input
            value={caseRef}
            onChange={(e) => setCaseRef(e.target.value)}
            placeholder="Case Reference (e.g. TN-CCW-2026-0430)"
            required
          />
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Case Title (e.g. Madurai Fake Job Desk)"
            required
          />
          <SearchableSelect
            value={fraudCategory}
            onChange={setFraudCategory}
            options={[
              { value: "Fraudulent E-Commerce", label: "Fraudulent E-Commerce" },
              { value: "Online Investment & Trading Fraud", label: "Online Investment & Trading Fraud" },
              { value: "Task-Based Scam", label: "Task-Based Scam" },
              { value: "Fake Employment & Recruitment", label: "Fake Employment & Recruitment" },
              { value: "Customer-Care Impersonation", label: "Customer-Care Impersonation" },
              { value: "Loan & Financial-Service Fraud", label: "Loan & Financial-Service Fraud" },
            ]}
            aria-label="Fraud category"
          />
          <SearchableSelect
            value={platform}
            onChange={setPlatform}
            options={[
              { value: "Telegram", label: "Telegram" },
              { value: "WhatsApp", label: "WhatsApp" },
              { value: "Instagram", label: "Instagram" },
              { value: "Facebook Messenger", label: "Facebook Messenger" },
              { value: "X", label: "X" },
              { value: "E-Commerce", label: "E-Commerce" },
            ]}
            aria-label="Platform"
          />
          <Input
            value={leadIdentifier}
            onChange={(e) => setLeadIdentifier(e.target.value)}
            placeholder="Suspect Handle / Phone (e.g. @test_scam_handle)"
            required
          />
          <Input
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="Optional Website URL"
          />
          <Input
            value={background}
            onChange={(e) => setBackground(e.target.value)}
            placeholder="Background & NCRP Reference"
            className="md:col-span-3"
          />
          <Input
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            placeholder="Approved Engagement Objective"
            className="md:col-span-2"
          />
          <Button type="submit" variant="primary" className="w-full md:w-auto">
            Create Case (Pending Approval)
          </Button>
        </form>
      </section>

      {/* Active Cases List */}
      <section className="min-w-0 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Registered Investigation Cases ({cases.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {cases.map((c) => (
            <div
              key={c.id}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-4 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-code font-bold text-amber-400">{c.caseRef}</span>
                <span className="rounded bg-[var(--surface-hover)] px-2 py-0.5 text-[10px] text-emerald-300">
                  {c.status}
                </span>
              </div>
              <div className="font-semibold text-[var(--text-primary)]">{c.title}</div>
              <div className="text-[var(--text-secondary)]">{c.fraudCategory} · {c.platform}</div>
              <div className="break-anywhere font-mono-code text-[11px] text-cyan-300">{c.leadIdentifier}</div>
              <p className="text-[var(--text-secondary)] line-clamp-2 pt-1">{c.background}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6-Platform Connector Registry */}
      <section className="min-w-0 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h2 className="flex items-start gap-2 text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          <Plug className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
          Standardized Platform Connectors (Simulated vs Live Readiness)
        </h2>
        <div className="space-y-3">
          {connectors.map((conn) => (
            <div
              key={conn.id}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] p-4 text-xs space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="mr-2 text-sm font-bold text-[var(--text-primary)]">{conn.platform}</span>
                  <span className="break-anywhere font-mono-code text-cyan-300">{conn.accountHandle}</span>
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
              <div className="break-anywhere text-[var(--text-secondary)]">
                <strong>API Spec:</strong> {conn.apiSpec}
                {conn.webhookPath && (
                  <span className="mt-1 block font-mono-code text-amber-300 sm:ml-3 sm:mt-0 sm:inline">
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
