"use client";

import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  FileSearch,
  Globe,
  MessageSquare,
  Network,
  ShieldCheck,
} from "lucide-react";
import { useAppState } from "@/lib/store";
import { NavTab } from "./Sidebar";

export function OverviewView({ onSelectTab }: { onSelectTab: (tab: NavTab) => void }) {
  const {
    connectors,
    conversations,
    indicators,
    correlations,
    profiles,
    ecommerceRuns,
  } = useAppState();

  const agents = [
    {
      num: "Agent 1",
      name: "Persona & Conversation Agent",
      role: "Non-entrapment victim personas adapting dynamically to unexpected scammer disclosures across Telegram, WhatsApp, IG, Messenger & X.",
      metric: `${conversations.filter((c) => c.status === "Active").length} Active Sessions`,
      status: "Active",
      accent: "border-[var(--border)] bg-[var(--surface)]",
      badgeColor: "text-cyan-300 bg-cyan-500/15 border-cyan-500/40",
      tab: "conversations" as NavTab,
      icon: MessageSquare,
    },
    {
      num: "Agent 2",
      name: "Adaptive E-Commerce Interaction Agent",
      role: "Passively inspects differently structured test storefronts (/store-a & /store-b) to extract UPI, bank, QR & support widgets with zero payment.",
      metric: `${ecommerceRuns.length} / 2 Stores Inspected`,
      status: "Ready",
      accent: "border-[var(--border)] bg-[var(--surface)]",
      badgeColor: "text-emerald-300 bg-emerald-500/15 border-emerald-500/40",
      tab: "ecommerce" as NavTab,
      icon: Globe,
    },
    {
      num: "Agent 3",
      name: "Intelligence Extraction & Correlation",
      role: "Extracts phones, UPI IDs, bank accounts, IFSC, crypto wallets, handles & URLs linked to source messages and correlates across platforms.",
      metric: `${indicators.length} Indicators · ${correlations.length} Links`,
      status: "Active",
      accent: "border-[var(--border)] bg-[var(--surface)]",
      badgeColor: "text-amber-300 bg-[var(--accent)]/15 border-amber-500/40",
      tab: "correlation" as NavTab,
      icon: Network,
    },
    {
      num: "Agent 4",
      name: "Suspect Profiling & Evidence Preservation",
      role: "Builds unified Suspect Dossiers with confidence scores, TTP tags, contradictions, and SHA-256 hashed DRAFT evidence bundles.",
      metric: `${profiles.length} Unified Dossiers`,
      status: "Active",
      accent: "border-[var(--border)] bg-[var(--surface)]",
      badgeColor: "text-violet-300 bg-violet-500/15 border-violet-500/40",
      tab: "profiles" as NavTab,
      icon: FileSearch,
    },
  ];

  const escalatedConvs = conversations.filter((c) => c.escalationAlert);
  const pendingCorrs = correlations.filter((c) => c.verification === "Pending");

  return (
    <div className="stagger min-w-0 space-y-6">
      {/* Hero Banner */}
      <section className="relative min-w-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 max-w-2xl space-y-2">
            <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-amber-500/40 bg-[var(--accent)]/15 px-3 py-1 text-[11px] font-semibold text-amber-300">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>TN POLICE HACKATHON 2026 · TRACK 3 COMMAND CENTER</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)] sm:text-2xl">
              Kaval AI Honeypot — Interactive Suspect Identification &amp; Profiling
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              Four coordinated AI agents manage investigator-approved honeypot conversations across
              messaging platforms and fraudulent e-commerce storefronts, extracting verifiable
              payment &amp; identity leads while enforcing strict non-entrapment and human takeover controls.
            </p>
          </div>
          <div className="grid w-full min-w-0 grid-cols-2 gap-3 text-center sm:w-auto sm:min-w-[230px]">
            <div className="rounded-xl bg-[var(--surface-inset)] border border-[var(--border)] p-3">
              <div className="text-2xl font-bold text-amber-400">{indicators.length}</div>
              <div className="text-[11px] text-[var(--text-secondary)]">Extracted Indicators</div>
            </div>
            <div className="rounded-xl bg-[var(--surface-inset)] border border-[var(--border)] p-3">
              <div className="text-2xl font-bold text-emerald-400">{correlations.length}</div>
              <div className="text-[11px] text-[var(--text-secondary)]">Cross-Platform Links</div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 Coordinated Honeypot Agents */}
      <section className="space-y-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <Bot className="h-4 w-4 shrink-0 text-amber-400" />
            Four Coordinated Honeypot Agents
          </h2>
          <span className="text-xs text-[var(--text-secondary)]">
            Autonomous within approved scope · Full officer override
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {agents.map((ag) => {
            const Icon = ag.icon;
            return (
              <div
                key={ag.num}
                className={`flex min-w-0 flex-col justify-between gap-4 rounded-xl border p-4 sm:p-5 ${ag.accent}`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${ag.badgeColor}`}
                    >
                      <Icon className="h-3.5 w-3.5" /> {ag.num}
                    </span>
                    <span className="font-mono-code text-xs text-[var(--text-secondary)]">{ag.metric}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">{ag.name}</h3>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{ag.role}</p>
                </div>
                <button
                  onClick={() => onSelectTab(ag.tab)}
                  className="inline-flex min-h-11 items-center gap-1.5 self-start text-xs font-semibold text-amber-300 hover:text-amber-200 sm:min-h-0"
                >
                  Open {ag.num} Workspace <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3-Step Judge Demo Flow */}
      <section className="min-w-0 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-amber-400">
          3-Minute Hackathon Judge Demo Flow
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <button
            onClick={() => onSelectTab("conversations")}
            className="text-left rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] hover:border-cyan-500/50 p-4 space-y-1.5 transition"
          >
            <div className="font-bold text-cyan-300">1. Live Scammer Chat &amp; Takeover</div>
            <p className="text-[var(--text-secondary)]">
              Play the scammer on Telegram/WhatsApp, watch Agent 1 adapt to unexpected crypto/bank
              disclosures, test Auto-Pause on OTP, and perform Officer Manual Takeover.
            </p>
          </button>
          <button
            onClick={() => onSelectTab("ecommerce")}
            className="text-left rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] hover:border-emerald-500/50 p-4 space-y-1.5 transition"
          >
            <div className="font-bold text-emerald-300">2. Run Adaptive E-Commerce Agent 2</div>
            <p className="text-[var(--text-secondary)]">
              Inspect both built-in differently structured test stores (/store-a &amp; /store-b)
              passively and watch shared UPI/bank indicators feed into the Correlation Graph.
            </p>
          </button>
          <button
            onClick={() => onSelectTab("profiles")}
            className="text-left rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] hover:border-amber-500/50 p-4 space-y-1.5 transition"
          >
            <div className="font-bold text-amber-300">3. Verify Graph &amp; Export SHA-256 Dossier</div>
            <p className="text-[var(--text-secondary)]">
              Approve/reject cross-platform links and download the SHA-256 hashed JSON, CSV, and
              watermarked DRAFT HTML Suspect Dossier.
            </p>
          </button>
        </div>
      </section>

      {/* Platform Connectors & Pending Approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="min-w-0 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              6-Platform Integration Status
            </h2>
            <button
              onClick={() => onSelectTab("cases")}
              className="min-h-11 text-xs text-amber-300 hover:underline sm:min-h-0"
            >
              Manage Connectors
            </button>
          </div>
          <div className="space-y-2">
            {connectors.map((conn) => (
              <div
                key={conn.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-inset)] px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[var(--text-primary)]">{conn.platform}</div>
                  <div className="break-anywhere text-[11px] text-[var(--text-secondary)]">{conn.accountHandle}</div>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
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
            ))}
          </div>
        </section>

        <section className="min-w-0 space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Investigator Alerts &amp; Pending Reviews
          </h2>
          <div className="space-y-2.5 text-xs">
            {escalatedConvs.map((c) => (
              <div
                key={c.id}
                className="flex items-start gap-2.5 rounded-lg border border-rose-500/40 bg-rose-950/20 p-3"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <div className="min-w-0 space-y-1">
                  <div className="break-anywhere font-semibold text-rose-200">
                    Safety Auto-Pause: {c.platform} ({c.suspectHandle})
                  </div>
                  <div className="text-[var(--text-secondary)]">{c.escalationAlert}</div>
                  <button
                    onClick={() => onSelectTab("conversations")}
                    className="text-amber-300 font-semibold hover:underline"
                  >
                    Inspect &amp; Override →
                  </button>
                </div>
              </div>
            ))}
            {pendingCorrs.slice(0, 2).map((corr) => (
              <div
                key={corr.id}
                className="flex items-start gap-2.5 rounded-lg border border-amber-500/35 bg-amber-950/15 p-3"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                <div className="min-w-0 space-y-1">
                  <div className="break-anywhere font-semibold text-amber-200">
                    Pending Association Review ({corr.sharedIndicatorValue})
                  </div>
                  <div className="text-[var(--text-secondary)]">
                    {corr.sourcePlatform} ({corr.sourceAccount}) ↔ {corr.targetPlatform} (
                    {corr.targetAccount})
                  </div>
                  <button
                    onClick={() => onSelectTab("correlation")}
                    className="text-amber-300 font-semibold hover:underline"
                  >
                    Approve / Reject Link →
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
