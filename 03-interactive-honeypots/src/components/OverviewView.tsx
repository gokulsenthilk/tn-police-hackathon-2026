"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  FileSearch,
  Globe,
  MessageSquare,
  Network,
  Play,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useAppState } from "@/lib/store";
import { Button } from "@/components/ui";
import { NavTab } from "./Sidebar";

export function OverviewView({
  onSelectTab,
  onStartTour,
  uiLang = "en",
}: {
  onSelectTab: (tab: NavTab) => void;
  onStartTour?: () => void;
  uiLang?: "en" | "ta";
}) {
  const {
    connectors,
    conversations,
    indicators,
    correlations,
    profiles,
    ecommerceRuns,
  } = useAppState();
  const [showQuickStart, setShowQuickStart] = useState(true);
  const isTa = uiLang === "ta";

  const activeSessions = conversations.filter((c) => c.status === "Active").length;
  const escalatedConvs = conversations.filter((c) => c.escalationAlert);
  const pendingCorrs = correlations.filter((c) => c.verification === "Pending");

  const agents = [
    {
      num: "Agent 1",
      name: "Live Honeypot Chat Persona",
      role: "Safely engages scammers across Telegram, WhatsApp, Instagram, Messenger & X to gather UPI/bank/crypto leads with instant officer takeover.",
      metric: `${activeSessions} active chats`,
      badgeClass: "k-badge-info",
      tab: "conversations" as NavTab,
      icon: MessageSquare,
    },
    {
      num: "Agent 2",
      name: "Fake Store Inspector",
      role: "Passively inspects differently structured test storefronts (/store-a & /store-b) to extract UPI, bank, QR & support details with zero payments.",
      metric: `${ecommerceRuns.length} / 2 stores checked`,
      badgeClass: "k-badge-ok",
      tab: "ecommerce" as NavTab,
      icon: Globe,
    },
    {
      num: "Agent 3",
      name: "Cross-Platform Link Finder",
      role: "Extracts phones, UPI IDs, bank accounts, IFSC, crypto wallets & URLs and detects when scammers reuse them across platforms.",
      metric: `${indicators.length} leads · ${correlations.length} links`,
      badgeClass: "k-badge-accent",
      tab: "correlation" as NavTab,
      icon: Network,
    },
    {
      num: "Agent 4",
      name: "Suspect Profiles & Evidence Seal",
      role: "Builds unified Suspect Profiles with confidence scores, contradictions, and SHA-256 tamper-proof DRAFT evidence exports.",
      metric: `${profiles.length} dossiers`,
      badgeClass: "k-badge-violet",
      tab: "profiles" as NavTab,
      icon: FileSearch,
    },
  ];

  return (
    <div className="stagger min-w-0 space-y-4">
      {/* Main Overview Panel + 4 Headline KPI Strip (Matches 01-cybercrime-investigation) */}
      <div className="k-panel overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 px-4 py-4 sm:px-5">
          <div className="min-w-0 flex-1">
            <div className="k-section-eyebrow flex-wrap">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{isTa ? "ஹனிபாட் கண்காணிப்பு பலகை" : "Interactive Honeypot Dashboard"}</span>
              <span className="text-[var(--border-strong)]">·</span>
              <span lang={isTa ? "en" : "ta"} className="font-ta normal-case tracking-normal text-[var(--text-muted)]">
                {isTa ? "Interactive Honeypot Dashboard" : "ஹனிபாட் கண்காணிப்பு பலகை"}
              </span>
            </div>
            <p className="mt-2 max-w-3xl text-xs leading-relaxed text-[var(--text-secondary)]">
              Four coordinated AI helpers manage officer-approved decoy chats and passive fake-store checks to uncover verifiable payment and identity leads — with strict safety auto-pause and instant manual officer takeover.
            </p>
          </div>
          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
            <Button
              variant="primary"
              className="w-full sm:w-auto"
              icon={<MessageSquare className="h-3.5 w-3.5" />}
              onClick={() => onSelectTab("conversations")}
            >
              {isTa ? "நேரடி உரையாடல்கள்" : "Open Live Chats"}
            </Button>
            <Button
              variant="outline"
              className="w-full sm:w-auto"
              icon={<Globe className="h-3.5 w-3.5" />}
              onClick={() => onSelectTab("ecommerce")}
            >
              {isTa ? "போலி கடை ஆய்வு" : "Inspect Fake Stores"}
            </Button>
          </div>
        </div>

        <div className="k-kpi-strip">
          <div className="k-kpi-cell">
            <div className="k-kpi-label">{isTa ? "செயலில் உள்ள உரையாடல்கள்" : "Active Chats"}</div>
            <div className="k-kpi-value text-[var(--info)]">{activeSessions}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">{isTa ? "கண்டறியப்பட்ட ஆதாரங்கள்" : "Extracted Leads"}</div>
            <div className="k-kpi-value text-[var(--accent)]">{indicators.length}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">{isTa ? "தள தொடர்புகள்" : "Cross-Platform Links"}</div>
            <div className="k-kpi-value text-[var(--ok)]">{correlations.length}</div>
          </div>
          <div className="k-kpi-cell">
            <div className="k-kpi-label">{isTa ? "சந்தேக நபர் அறிக்கைகள்" : "Suspect Dossiers"}</div>
            <div className="k-kpi-value">{profiles.length}</div>
          </div>
        </div>
      </div>

      {/* Dismissible 3-Step Quick Start Guide */}
      {showQuickStart && (
        <div className="k-panel overflow-hidden">
          <div className="flex items-start justify-between gap-3 px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2 text-xs font-bold text-[var(--text-primary)]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span>How Kaval Honeypot works in 3 simple steps</span>
            </div>
            <div className="flex items-center gap-1.5">
              {onStartTour && (
                <Button size="sm" variant="outline" icon={<Play className="h-3 w-3" />} onClick={onStartTour}>
                  Guided Tour
                </Button>
              )}
              <button
                type="button"
                onClick={() => setShowQuickStart(false)}
                className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                aria-label="Hide quick start guide"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div className="grid gap-2 border-t border-[var(--border)] bg-[var(--surface-inset)] p-3 sm:grid-cols-3 sm:gap-3 sm:px-5 sm:py-3.5">
            <button
              type="button"
              onClick={() => onSelectTab("conversations")}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-left text-xs transition hover:border-[var(--accent)]"
            >
              <div className="font-bold text-[var(--accent)]">1. Live Chat &amp; Safety Takeover</div>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                Test scammer messages on Telegram/WhatsApp, watch Safety Auto-Pause on OTP, and try Officer Manual Takeover.
              </p>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab("ecommerce")}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-left text-xs transition hover:border-[var(--accent)]"
            >
              <div className="font-bold text-[var(--accent)]">2. Inspect Fake Stores (Zero Pay)</div>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                Run passive inspection on built-in test stores (/store-a &amp; /store-b) to extract shared UPI &amp; bank accounts.
              </p>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab("profiles")}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-left text-xs transition hover:border-[var(--accent)]"
            >
              <div className="font-bold text-[var(--accent)]">3. Verify Links &amp; Export Dossier</div>
              <p className="mt-1 text-[11.5px] leading-snug text-[var(--text-secondary)]">
                Approve cross-platform links and download tamper-proof SHA-256 HTML, JSON, or CSV suspect dossiers.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* 4 Coordinated Agents */}
      <div className="k-panel overflow-hidden">
        <div className="k-panel-head">
          <span className="k-section-eyebrow">
            <Bot className="h-3.5 w-3.5 text-[var(--accent)]" />
            Four Coordinated AI Helpers
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">
            Autonomous within approved scope · Full officer override
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2">
          {agents.map((ag) => {
            const Icon = ag.icon;
            return (
              <div
                key={ag.num}
                className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-inset)] p-4"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={`k-badge ${ag.badgeClass}`}>
                      <Icon className="h-3 w-3" /> {ag.num}
                    </span>
                    <span className="font-mono-code text-[11px] font-semibold text-[var(--text-secondary)]">
                      {ag.metric}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">{ag.name}</h3>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{ag.role}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTab(ag.tab)}
                  className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  Open {ag.num} <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Alerts & Platform Connectors */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="k-panel overflow-hidden">
          <div className="k-panel-head">
            <span className="k-section-eyebrow">Officer Alerts &amp; Pending Reviews</span>
          </div>
          <div className="space-y-2.5 p-4 text-xs">
            {escalatedConvs.map((c) => (
              <div key={c.id} className="k-callout k-callout-crit">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--crit)]" />
                <div className="min-w-0 space-y-1">
                  <div className="break-anywhere font-semibold text-[var(--text-primary)]">
                    Safety Auto-Pause: {c.platform} ({c.suspectHandle})
                  </div>
                  <div className="text-[var(--text-secondary)]">{c.escalationAlert}</div>
                  <button
                    type="button"
                    onClick={() => onSelectTab("conversations")}
                    className="font-semibold text-[var(--accent)] hover:underline"
                  >
                    Inspect &amp; Take Over →
                  </button>
                </div>
              </div>
            ))}
            {pendingCorrs.slice(0, 2).map((corr) => (
              <div key={corr.id} className="k-callout k-callout-warn">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warn)]" />
                <div className="min-w-0 space-y-1">
                  <div className="break-anywhere font-semibold text-[var(--text-primary)]">
                    Pending Link Review ({corr.sharedIndicatorValue})
                  </div>
                  <div className="text-[var(--text-secondary)]">
                    {corr.sourcePlatform} ({corr.sourceAccount}) ↔ {corr.targetPlatform} ({corr.targetAccount})
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTab("correlation")}
                    className="font-semibold text-[var(--accent)] hover:underline"
                  >
                    Approve / Reject Link →
                  </button>
                </div>
              </div>
            ))}
            {escalatedConvs.length === 0 && pendingCorrs.length === 0 && (
              <p className="text-xs text-[var(--text-secondary)]">No urgent alerts right now.</p>
            )}
          </div>
        </div>

        <div className="k-panel overflow-hidden">
          <div className="k-panel-head">
            <span className="k-section-eyebrow">6-Platform Channel Status</span>
            <Button size="sm" variant="ghost" onClick={() => onSelectTab("cases")}>
              Manage Channels
            </Button>
          </div>
          <div className="space-y-2 p-4">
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
                  className={`k-badge ${
                    conn.status === "Live Connected"
                      ? "k-badge-ok"
                      : conn.status === "Connected (Test Harness)"
                        ? "k-badge-info"
                        : conn.status === "Pending Approval"
                          ? "k-badge-warn"
                          : "k-badge-crit"
                  }`}
                >
                  {conn.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
