"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Briefcase,
  CheckCircle2,
  ChevronDown,
  FileSearch,
  Globe,
  HelpCircle,
  LayoutGrid,
  MessageSquare,
  Network,
  Play,
  Shield,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { AppStateProvider, useAppState } from "@/lib/store";
import { NavTab } from "@/components/Sidebar";
import { OverviewView } from "@/components/OverviewView";
import { ConversationsView } from "@/components/ConversationsView";
import { EcommerceView } from "@/components/EcommerceView";
import { CorrelationView } from "@/components/CorrelationView";
import { ProfilesView } from "@/components/ProfilesView";
import { CasesConnectorsView } from "@/components/CasesConnectorsView";
import { AuditLogView } from "@/components/AuditLogView";
import HelpGuideView from "@/components/HelpGuideView";
import HoneypotTourOverlay, { HONEYPOT_TOUR_STEPS } from "@/components/HoneypotTourOverlay";
import ThemeToggle from "@/components/ThemeToggle";
import { Button, SegmentedControl } from "@/components/ui";

type SuspectsSubTab = "correlation" | "profiles";
type PrimaryGroup = "overview" | "conversations" | "ecommerce" | "suspects" | "cases" | "audit" | "help";

function getPrimaryGroup(tab: NavTab): PrimaryGroup {
  if (tab === "correlation" || tab === "profiles") return "suspects";
  return tab;
}

function CommandCenterShell() {
  const { activeOfficer, conversations, correlations, profiles, auditLog } = useAppState();

  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const [lastSuspectsTab, setLastSuspectsTab] = useState<SuspectsSubTab>("correlation");
  const [uiLang, setUiLang] = useState<"en" | "ta">("en");
  const [textScale, setTextScale] = useState<"normal" | "large">("normal");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const [tourStepIndex, setTourStepIndex] = useState<number | null>(null);
  const [showWelcomeTour, setShowWelcomeTour] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isTa = uiLang === "ta";
  const activeGroup = getPrimaryGroup(activeTab);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3200);
  }, []);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("kaval-ui-lang");
      if (savedLang === "en" || savedLang === "ta") setUiLang(savedLang);
      const savedScale = localStorage.getItem("kaval-text-scale");
      if (savedScale === "normal" || savedScale === "large") {
        setTextScale(savedScale);
        document.documentElement.dataset.textScale = savedScale;
      }
      if (localStorage.getItem("kaval-honeypot-tour-seen") !== "1") {
        setShowWelcomeTour(true);
      }
    } catch { /* ignore */ }
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!accountMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAccountMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [accountMenuOpen]);

  const navigateToTab = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    setAccountMenuOpen(false);
    if (tab === "correlation" || tab === "profiles") {
      setLastSuspectsTab(tab);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const dismissWelcomeTour = useCallback(() => {
    setShowWelcomeTour(false);
    try { localStorage.setItem("kaval-honeypot-tour-seen", "1"); } catch { /* ignore */ }
  }, []);

  const goToTourStep = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(HONEYPOT_TOUR_STEPS.length - 1, index));
      const targetTab = HONEYPOT_TOUR_STEPS[clamped].tab;
      setTourStepIndex(clamped);
      setAccountMenuOpen(false);
      navigateToTab(targetTab);
    },
    [navigateToTab]
  );

  const startTour = useCallback(() => {
    dismissWelcomeTour();
    goToTourStep(0);
  }, [dismissWelcomeTour, goToTourStep]);

  const handleChangeLang = (next: "en" | "ta") => {
    setUiLang(next);
    try { localStorage.setItem("kaval-ui-lang", next); } catch { /* ignore */ }
    showToast(next === "ta" ? "தமிழ் இடைமுகம் செயல்படுத்தப்பட்டது." : "Interface switched to English.");
  };

  const handleChangeScale = (next: "normal" | "large") => {
    setTextScale(next);
    document.documentElement.dataset.textScale = next;
    try { localStorage.setItem("kaval-text-scale", next); } catch { /* ignore */ }
    showToast(next === "large" ? "Large text enabled." : "Normal text size restored.");
  };

  const activeConvs = conversations.filter((c) => c.status === "Active").length;
  const pendingCorrs = correlations.filter((c) => c.verification === "Pending").length;
  const initials = activeOfficer
    .split(" ")
    .filter((w) => /^[A-Za-z]/.test(w))
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "IO";

  const primaryTabs: Array<{
    id: Exclude<PrimaryGroup, "audit" | "help">;
    label: string;
    ta: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    badgeTone?: "warn" | "info";
    onClick: () => void;
  }> = [
    {
      id: "overview",
      label: isTa ? "முகப்பு" : "Overview",
      ta: "முகப்பு",
      icon: LayoutGrid,
      onClick: () => navigateToTab("overview"),
    },
    {
      id: "conversations",
      label: isTa ? "நேரடி உரையாடல்" : "Live Chats",
      ta: "நேரடி உரையாடல்",
      icon: MessageSquare,
      badge: activeConvs > 0 ? String(activeConvs) : undefined,
      badgeTone: "info",
      onClick: () => navigateToTab("conversations"),
    },
    {
      id: "ecommerce",
      label: isTa ? "போலி கடைகள்" : "Fake Stores",
      ta: "போலி கடைகள்",
      icon: Globe,
      onClick: () => navigateToTab("ecommerce"),
    },
    {
      id: "suspects",
      label: isTa ? "சந்தேக நபர்கள்" : "Links & Suspects",
      ta: "தொடர்புகள் & சந்தேக நபர்கள்",
      icon: Network,
      badge: pendingCorrs > 0 ? `${pendingCorrs} new` : undefined,
      badgeTone: "warn",
      onClick: () => navigateToTab(lastSuspectsTab),
    },
    {
      id: "cases",
      label: isTa ? "வழக்குகள்" : "Cases & Channels",
      ta: "வழக்குகள் & தளங்கள்",
      icon: Briefcase,
      onClick: () => navigateToTab("cases"),
    },
  ];

  const suspectsSubTabs: Array<{
    id: SuspectsSubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    meta?: string;
  }> = [
    {
      id: "correlation",
      label: isTa ? "தள தொடர்புகள்" : "Shared Links",
      icon: Network,
      meta: pendingCorrs > 0 ? `${pendingCorrs} pending` : `${correlations.length} links`,
    },
    {
      id: "profiles",
      label: isTa ? "சந்தேக நபர் அறிக்கை" : "Suspect Profiles",
      icon: FileSearch,
      meta: `${profiles.length} dossiers`,
    },
  ];

  return (
    <div className="flex min-h-[100dvh] min-w-0 flex-col bg-[var(--bg)] text-[var(--text-primary)]">
      {/* ==================== UNIFIED FIXED TOP NAVBAR ==================== */}
      <div className="sticky top-0 z-30">
        <header className="k-topnav">
          {/* Left: Brand Logo */}
          <div className="k-topnav-brand">
            <button
              type="button"
              onClick={() => navigateToTab("overview")}
              title="Go to Overview"
              className="flex min-w-0 items-center gap-2.5 rounded-lg py-1 pr-1 text-left transition hover:opacity-85"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)]">
                <Shield className="h-4 w-4" />
              </div>
              <div className="leading-tight">
                <div className="text-[9.5px] font-bold uppercase tracking-[0.15em] text-[var(--accent)]">
                  TN Police · CCW
                </div>
                <div className="text-[13px] font-bold tracking-[-0.015em] text-[var(--text-primary)]">
                  Kaval Honeypot
                </div>
              </div>
            </button>
          </div>

          {/* Center: 5 Clean Primary Tabs */}
          <nav className="k-topnav-tabs" aria-label="Main navigation" data-tour="primary-nav">
            {primaryTabs.map((item) => {
              const Icon = item.icon;
              const active = activeGroup === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={`${item.label} · ${item.ta}`}
                  aria-current={active ? "page" : undefined}
                  onClick={item.onClick}
                  className={`k-topnav-tab ${active ? "active" : ""}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className={`k-nav-pill ${item.badgeTone === "warn" ? "k-nav-pill-warn" : "k-nav-pill-info"}`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Clean 2-Control Area (? Help + Officer Account Menu) */}
          <div className="k-topnav-actions" data-tour="right-controls">
            <button
              type="button"
              title="Help Center & Guided Tour · உதவி மையம்"
              aria-label="Open Help Center"
              aria-current={activeTab === "help" ? "page" : undefined}
              onClick={() => navigateToTab("help")}
              className={`k-audit-btn ${activeTab === "help" ? "active" : ""}`}
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{isTa ? "உதவி" : "Help"}</span>
            </button>

            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                aria-label="Open officer menu"
                onClick={() => setAccountMenuOpen((o) => !o)}
                className={`k-account-pill ${accountMenuOpen || activeTab === "audit" ? "active" : ""}`}
              >
                <span className="k-account-avatar" aria-hidden="true">{initials}</span>
                <span className="hidden text-left leading-tight sm:block">
                  <span className="block text-[11.5px] font-bold text-[var(--text-primary)]">
                    {isTa ? "அதிகாரி" : "Officer"}
                  </span>
                </span>
                <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform ${accountMenuOpen ? "rotate-180" : ""}`} />
              </button>

              {accountMenuOpen && (
                <div role="menu" aria-label="Officer and system menu" className="k-account-menu">
                  <div className="border-b border-[var(--border)] px-3.5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                        {activeOfficer}
                      </span>
                      <span className="k-badge k-badge-ok">
                        <span className="live-dot" /> Demo
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                      TN Police Cyber Crime Wing · Track 3
                    </div>
                    <div className="mt-1 text-[10.5px] text-[var(--ok)]">
                      Human takeover &amp; safety auto-pause active
                    </div>
                  </div>

                  <div className="border-b border-[var(--border)] p-1.5">
                    <button type="button" role="menuitem" onClick={startTour} className="k-account-menu-item">
                      <Play className="h-3.5 w-3.5 text-[var(--accent)]" />
                      <span>{isTa ? "வழிகாட்டி சுற்றுலா (6 படிகள்)" : "Start Guided Tour (6 Steps)"}</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigateToTab("help")}
                      className={`k-account-menu-item ${activeTab === "help" ? "active" : ""}`}
                    >
                      <HelpCircle className="h-3.5 w-3.5 text-[var(--info)]" />
                      <span>{isTa ? "உதவி மையம் & விளக்கம்" : "Help Center & Glossary"}</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => navigateToTab("audit")}
                      className={`k-account-menu-item ${activeTab === "audit" ? "active" : ""}`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-[var(--ok)]" />
                      <span>{isTa ? "தணிக்கை பதிவு" : `System Audit Log (${auditLog.length})`}</span>
                    </button>
                  </div>

                  <div className="space-y-2.5 px-3.5 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {isTa ? "மொழி" : "Language"}
                      </span>
                      <SegmentedControl
                        ariaLabel="Interface language"
                        size="sm"
                        value={uiLang}
                        onChange={handleChangeLang}
                        options={[
                          { value: "en", label: "EN" },
                          { value: "ta", label: "தமிழ்" },
                        ]}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {isTa ? "எழுத்து அளவு" : "Text Size"}
                      </span>
                      <SegmentedControl
                        ariaLabel="Text size"
                        size="sm"
                        value={textScale}
                        onChange={handleChangeScale}
                        options={[
                          { value: "normal", label: isTa ? "சாதாரண" : "Normal" },
                          { value: "large", label: isTa ? "பெரியது" : "Large" },
                        ]}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {isTa ? "தோற்றம்" : "Theme"}
                      </span>
                      <ThemeToggle />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Secondary Sub-Navigation for Links & Suspects */}
        {activeGroup === "suspects" && (
          <nav className="k-subnav" data-tour="sub-nav" aria-label="Links and suspect profiles">
            <span className="k-subnav-label hidden sm:inline">
              {isTa ? "சந்தேக நபர்கள்:" : "Intelligence:"}
            </span>
            <div className="k-subnav-items">
              {suspectsSubTabs.map((sub) => {
                const Icon = sub.icon;
                const active = activeTab === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => navigateToTab(sub.id)}
                    className={`k-subnav-tab ${active ? "active" : ""}`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{sub.label}</span>
                    {sub.meta && <span className="k-subnav-meta">{sub.meta}</span>}
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </div>

      {/* First-Time Welcome Tour Prompt */}
      {showWelcomeTour && tourStepIndex === null && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border)] bg-[var(--accent-soft)] px-4 py-2.5 text-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" />
            <span className="font-semibold text-[var(--text-primary)]">
              {isTa
                ? "முதல் முறையாக பயன்படுத்துகிறீர்களா? 1 நிமிட வழிகாட்டி சுற்றுலாவைத் தொடங்குங்கள்."
                : "First time here? Take a quick 1-minute guided tour to see how Interactive Honeypots work."}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="primary" icon={<Play className="h-3 w-3" />} onClick={startTour}>
              {isTa ? "சுற்றுலா தொடங்கு" : "Start 1-Min Tour"}
            </Button>
            <Button size="sm" variant="ghost" onClick={dismissWelcomeTour}>
              {isTa ? "பின்னர் பார்க்கலாம்" : "Maybe Later"}
            </Button>
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <main className="app-main view-enter mx-auto w-full min-w-0 max-w-[1360px] flex-1 overflow-x-hidden">
        {activeTab === "overview" && (
          <OverviewView onSelectTab={navigateToTab} onStartTour={startTour} uiLang={uiLang} />
        )}
        {activeTab === "conversations" && <ConversationsView />}
        {activeTab === "ecommerce" && <EcommerceView />}
        {activeTab === "correlation" && <CorrelationView />}
        {activeTab === "profiles" && <ProfilesView />}
        {activeTab === "cases" && <CasesConnectorsView onSelectTab={navigateToTab} />}
        {activeTab === "audit" && <AuditLogView onBackToOverview={() => navigateToTab("overview")} />}
        {activeTab === "help" && <HelpGuideView onStartTour={startTour} onNavigate={navigateToTab} />}
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[11px] leading-relaxed text-[var(--text-muted)] sm:px-6">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2">
          <span>Kaval AI Honeypot · Authorised test harness · AI output is decision support only — officer verification required.</span>
          <span className="k-badge">TN Police Hackathon 2026 · Track 3</span>
        </div>
      </footer>

      {tourStepIndex !== null && (
        <HoneypotTourOverlay
          stepIndex={tourStepIndex}
          onChangeStep={goToTourStep}
          onClose={() => {
            setTourStepIndex(null);
            showToast("Guided tour closed. Click Help (?) anytime to restart.");
          }}
        />
      )}

      {toastMessage && (
        <div role="status" aria-live="polite" className="k-toast">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ok)]" />
          <span className="min-w-0 flex-1 break-words">{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <AppStateProvider>
      <CommandCenterShell />
    </AppStateProvider>
  );
}
