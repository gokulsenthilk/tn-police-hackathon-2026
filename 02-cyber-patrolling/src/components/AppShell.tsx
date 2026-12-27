"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/client-api";
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  GitBranch,
  HelpCircle,
  LayoutGrid,
  Play,
  Radar,
  RotateCcw,
  Scale,
  Shield,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { Button, SegmentedControl } from "@/components/ui";
import PatrolTourOverlay, { PATROL_TOUR_STEPS } from "@/components/PatrolTourOverlay";

interface PatrolShellContextValue {
  uiLang: "en" | "ta";
  startTour: () => void;
  showToast: (message: string) => void;
}

const PatrolShellContext = createContext<PatrolShellContextValue>({
  uiLang: "en",
  startTour: () => {},
  showToast: () => {},
});

export function usePatrolShell() {
  return useContext(PatrolShellContext);
}

const INSIGHT_ROUTES = ["/graph", "/monitoring", "/rules"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const [uiLang, setUiLang] = useState<"en" | "ta">("en");
  const [textScale, setTextScale] = useState<"normal" | "large">("normal");
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [tourStepIndex, setTourStepIndex] = useState<number | null>(null);
  const [showWelcomeTour, setShowWelcomeTour] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [resetting, setResetting] = useState(false);

  const isTa = uiLang === "ta";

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
      if (localStorage.getItem("kaval-patrol-tour-seen") !== "1") {
        setShowWelcomeTour(true);
      }
    } catch { /* ignore */ }
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setAccountMenuOpen(false);
  }, [pathname]);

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

  const dismissWelcomeTour = useCallback(() => {
    setShowWelcomeTour(false);
    try { localStorage.setItem("kaval-patrol-tour-seen", "1"); } catch { /* ignore */ }
  }, []);

  const goToTourStep = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(PATROL_TOUR_STEPS.length - 1, index));
      const targetHref = PATROL_TOUR_STEPS[clamped].href;
      setTourStepIndex(clamped);
      setAccountMenuOpen(false);
      if (pathname !== targetHref) {
        router.push(targetHref);
      }
    },
    [pathname, router]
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

  const handleResetDemo = async () => {
    setResetting(true);
    setAccountMenuOpen(false);
    try {
      await apiFetch("/api/reset", { method: "POST" });
      router.push("/");
      router.refresh();
      showToast(isTa ? "மாதிரி தரவு மீட்டமைக்கப்பட்டது." : "Demo data reset.");
    } finally {
      setResetting(false);
    }
  };

  const isInsightsActive = INSIGHT_ROUTES.some((r) => pathname.startsWith(r));
  const isQueueActive = pathname.startsWith("/queue") || pathname.startsWith("/notices");
  const isAuditActive = pathname.startsWith("/audit");
  const isHelpActive = pathname.startsWith("/help");

  const primaryTabs = [
    { href: "/", label: isTa ? "முகப்பு" : "Overview", ta: "முகப்பு", icon: LayoutGrid, active: pathname === "/" },
    { href: "/intake", label: isTa ? "NCRP பதிவேற்று" : "Upload NCRP", ta: "NCRP பதிவேற்று", icon: Upload, active: pathname.startsWith("/intake") },
    { href: "/patrol", label: isTa ? "ரோந்து இயக்கு" : "Run Patrol", ta: "ரோந்து இயக்கு", icon: Radar, active: pathname.startsWith("/patrol") },
    { href: "/queue", label: isTa ? "சரிபார்ப்பு பட்டியல்" : "Review Queue", ta: "சரிபார்ப்பு பட்டியல்", icon: ClipboardList, active: isQueueActive },
    { href: "/graph", label: isTa ? "பகுப்பாய்வு" : "Insights", ta: "பகுப்பாய்வு", icon: GitBranch, active: isInsightsActive },
  ];

  const insightSubTabs = [
    { href: "/graph", label: isTa ? "இணையதள தொடர்புகள்" : "Website Links", icon: GitBranch, active: pathname.startsWith("/graph") },
    { href: "/monitoring", label: isTa ? "கண்காணிப்பு & மறுஆய்வு" : "Re-Checks", icon: Activity, active: pathname.startsWith("/monitoring") },
    { href: "/rules", label: isTa ? "மதிப்பீட்டு விதிகள்" : "Risk Rules", icon: Scale, active: pathname.startsWith("/rules") },
  ];

  return (
    <PatrolShellContext.Provider value={{ uiLang, startTour, showToast }}>
      <div className="flex min-h-[100dvh] flex-col bg-[var(--bg)] text-[var(--text-primary)]">
        {/* ==================== UNIFIED FIXED TOP NAVBAR ==================== */}
        <div className="no-print sticky top-0 z-30">
          <header className="k-topnav">
            {/* Left: Brand Logo (Clicks to Overview) */}
            <div className="k-topnav-brand">
              <Link
                href="/"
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
                    Kaval Patrol
                  </div>
                </div>
              </Link>
            </div>

            {/* Center: 5 Clean Primary Destinations */}
            <nav className="k-topnav-tabs" aria-label="Main navigation" data-tour="primary-nav">
              {primaryTabs.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={`${item.label} · ${item.ta}`}
                    aria-current={item.active ? "page" : undefined}
                    className={`k-topnav-tab ${item.active ? "active" : ""}`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Right: Clean 2-Control Area (? Help + Officer Account Menu) */}
            <div className="k-topnav-actions" data-tour="right-controls">
              <Link
                href="/help"
                title="Help Center & Guided Tour · உதவி மையம்"
                aria-label="Open Help Center"
                aria-current={isHelpActive ? "page" : undefined}
                className={`k-audit-btn ${isHelpActive ? "active" : ""}`}
              >
                <HelpCircle className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">{isTa ? "உதவி" : "Help"}</span>
              </Link>

              <div className="relative" ref={accountMenuRef}>
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={accountMenuOpen}
                  aria-label="Open officer menu"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  className={`k-account-pill ${accountMenuOpen || isAuditActive ? "active" : ""}`}
                >
                  <span className="k-account-avatar" aria-hidden="true">OP</span>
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
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          Cyber Patrolling Desk
                        </span>
                        <span className="k-badge k-badge-ok">
                          <span className="live-dot" /> Demo
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-[var(--text-secondary)]">
                        TN Police Cyber Crime Wing · Track 2
                      </div>
                      <div className="mt-1 text-[10.5px] text-[var(--ok)]">
                        Officer verification required before any notice
                      </div>
                    </div>

                    <div className="border-b border-[var(--border)] p-1.5">
                      <button type="button" role="menuitem" onClick={startTour} className="k-account-menu-item">
                        <Play className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <span>{isTa ? "வழிகாட்டி சுற்றுலா (6 படிகள்)" : "Start Guided Tour (6 Steps)"}</span>
                      </button>
                      <Link href="/help" role="menuitem" onClick={() => setAccountMenuOpen(false)} className={`k-account-menu-item ${isHelpActive ? "active" : ""}`}>
                        <HelpCircle className="h-3.5 w-3.5 text-[var(--info)]" />
                        <span>{isTa ? "உதவி மையம் & விளக்கம்" : "Help Center & Glossary"}</span>
                      </Link>
                      <Link href="/audit" role="menuitem" onClick={() => setAccountMenuOpen(false)} className={`k-account-menu-item ${isAuditActive ? "active" : ""}`}>
                        <ShieldCheck className="h-3.5 w-3.5 text-[var(--ok)]" />
                        <span>{isTa ? "தணிக்கை பதிவு" : "System Audit Log"}</span>
                      </Link>
                    </div>

                    <div className="space-y-2.5 border-b border-[var(--border)] px-3.5 py-2.5">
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

                    <div className="p-1.5">
                      <button
                        type="button"
                        role="menuitem"
                        disabled={resetting}
                        onClick={() => void handleResetDemo()}
                        className="k-account-menu-item k-account-menu-danger"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{resetting ? "Resetting…" : isTa ? "மாதிரி தரவை மீட்டமை" : "Reset Demo Data"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Secondary Sub-Navigation for Insights */}
          {isInsightsActive && (
            <nav className="k-subnav" data-tour="sub-nav" aria-label="Insights tools">
              <span className="k-subnav-label hidden sm:inline">
                {isTa ? "பகுப்பாய்வு:" : "Insights:"}
              </span>
              <div className="k-subnav-items">
                {insightSubTabs.map((sub) => {
                  const Icon = sub.icon;
                  return (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      aria-current={sub.active ? "page" : undefined}
                      className={`k-subnav-tab ${sub.active ? "active" : ""}`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{sub.label}</span>
                    </Link>
                  );
                })}
              </div>
            </nav>
          )}
        </div>

        {/* First-Time Welcome Tour Prompt */}
        {showWelcomeTour && tourStepIndex === null && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border)] bg-[var(--accent-soft)] px-4 py-2.5 text-xs sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <span className="font-semibold text-[var(--text-primary)]">
                {isTa
                  ? "முதல் முறையாக பயன்படுத்துகிறீர்களா? 1 நிமிட வழிகாட்டி சுற்றுலாவைத் தொடங்குங்கள்."
                  : "First time here? Take a quick 1-minute guided tour to see how Cyber Patrolling works."}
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

        {/* Main Workspace Canvas */}
        <main className="anim-in mx-auto w-full min-w-0 max-w-[1280px] flex-1 px-3 py-4 sm:px-5 sm:py-6 lg:px-7">
          {children}
        </main>

        <footer className="no-print border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-[11px] leading-relaxed text-[var(--text-muted)] sm:px-7">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2">
            <span>Kaval AI Patrol · Synthetic NCRP demo data · AI output is decision support only — verify independently before operational action.</span>
            <span className="k-badge">TN Police Hackathon 2026 · Track 2</span>
          </div>
        </footer>

        {tourStepIndex !== null && (
          <PatrolTourOverlay
            stepIndex={tourStepIndex}
            onChangeStep={goToTourStep}
            onClose={() => {
              setTourStepIndex(null);
              showToast("Guided tour closed. Click Help (?) anytime to restart.");
            }}
          />
        )}

        {toastMessage && (
          <div role="status" aria-live="polite" className="k-toast no-print">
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
    </PatrolShellContext.Provider>
  );
}

export function Panel({ title, subtitle, children, action, className = "" }: { title?: string; subtitle?: string; children: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <section className={`k-panel overflow-hidden ${className}`}>
      {(title || action) && (
        <div className="k-panel-head">
          <div className="min-w-0 flex-1">
            {title && <h2 className="k-section-eyebrow">{title}</h2>}
            {subtitle && <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{subtitle}</p>}
          </div>
          {action ? <div className="max-w-full shrink-0">{action}</div> : null}
        </div>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="k-panel flex flex-wrap items-start justify-between gap-4 px-4 py-4 sm:px-5">
      <div className="min-w-0 max-w-3xl flex-1">
        <p className="k-section-eyebrow text-[var(--accent)]">{eyebrow}</p>
        <h2 className="mt-1.5 text-lg font-bold tracking-[-0.015em] text-[var(--text-primary)] sm:text-xl">{title}</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{description}</p>
      </div>
      {action ? <div className="w-full min-w-0 sm:w-auto">{action}</div> : null}
    </div>
  );
}

export const RISK_META: Record<string, { color: string; bg: string; border: string; label: string }> = {
  Critical: { color: "var(--crit)", bg: "var(--crit-soft)", border: "color-mix(in srgb, var(--crit) 40%, transparent)", label: "Critical" },
  High: { color: "var(--high)", bg: "var(--high-soft)", border: "color-mix(in srgb, var(--high) 40%, transparent)", label: "High" },
  Medium: { color: "var(--med)", bg: "var(--warn-soft)", border: "color-mix(in srgb, var(--med) 40%, transparent)", label: "Medium" },
  Low: { color: "var(--low)", bg: "var(--ok-soft)", border: "color-mix(in srgb, var(--low) 40%, transparent)", label: "Low" },
};
export function riskColor(level: string) { return RISK_META[level]?.color ?? "var(--muted)"; }

export function RiskBadge({ level }: { level: string }) {
  const m = RISK_META[level] ?? RISK_META.Low;
  return <span className="inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide" style={{ color: m.color, background: m.bg, border: `1px solid ${m.border}` }}><span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: m.color }} />{level}</span>;
}
export function StatusBadge({ status }: { status: string }) {
  const hot = status === "Blacklisted" || status === "Previously Actioned";
  return <span className={`k-badge ${hot ? "k-badge-crit" : "k-badge-info"}`}>{status}</span>;
}
export function ScoreMeter({ score, level, showValue = true }: { score: number; level?: string; showValue?: boolean }) {
  const color = level ? riskColor(level) : score >= 75 ? "var(--crit)" : score >= 50 ? "var(--high)" : score >= 25 ? "var(--med)" : "var(--ok)";
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--surface-hover)]"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(3, Math.min(100, score))}%`, background: color }} /></div>
      {showValue && <span className="mono shrink-0 text-sm font-semibold" style={{ color }}>{score}</span>}
    </div>
  );
}
export function ScoreRing({ score, level, size = 92 }: { score: number; level: string; size?: number }) {
  const c = riskColor(level); const r = (size - 10) / 2; const circ = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90"><circle cx={size/2} cy={size/2} r={r} stroke="var(--border)" strokeWidth="7" fill="none"/><circle cx={size/2} cy={size/2} r={r} stroke={c} strokeWidth="7" fill="none" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ - (circ * Math.min(100, score)) / 100} className="transition-[stroke-dashoffset] duration-700" /></svg>
      <div className="absolute inset-0 grid place-items-center text-center"><div><p className="mono text-[22px] font-semibold leading-none" style={{ color: c }}>{score}</p><p className="mt-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--text-muted)]">/ 100 risk</p></div></div>
    </div>
  );
}
export function HashChip({ value, label = "Tamper-Proof Seal" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button title={`Copy SHA-256: ${value}`} onClick={() => { void navigator.clipboard?.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1400); }} className="group inline-flex min-h-9 max-w-full items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-inset)] px-3 py-1 text-left transition hover:border-[var(--info)]">
      <span className="shrink-0 text-[10px] font-bold tracking-wider uppercase text-[var(--accent)]">{label}</span>
      <span className="mono min-w-0 truncate text-[11px] text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">{value.slice(0, 14)}…{value.slice(-6)}</span>
      <span className="shrink-0 text-[11px] font-semibold text-[var(--info)]">{copied ? "Copied ✓" : "Copy"}</span>
    </button>
  );
}
export function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return <div className="grid place-items-center rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-inset)] px-4 py-10 text-center sm:px-6"><div><p className="text-2xl text-[var(--text-muted)]">◎</p><p className="mt-2.5 text-sm font-bold text-[var(--text-primary)]">{title}</p><p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-secondary)]">{text}</p>{action && <div className="mt-4">{action}</div>}</div></div>;
}
