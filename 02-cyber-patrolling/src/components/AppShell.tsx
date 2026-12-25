"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/client-api";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  GitBranch,
  LayoutDashboard,
  Menu,
  Radar,
  Scale,
  ScrollText,
  Shield,
  Upload,
  X,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

const NAV = [
  { href: "/", label: "Command Desk", icon: LayoutDashboard, hint: "Overview", group: "Operations" },
  { href: "/intake", label: "NCRP Intake", icon: Upload, hint: "Daily export", group: "Operations" },
  { href: "/patrol", label: "Agentic Patrol", icon: Radar, hint: "Live agents", group: "Operations" },
  { href: "/queue", label: "Triage Queue", icon: ClipboardList, hint: "Prioritised", group: "Operations" },
  { href: "/graph", label: "Infrastructure", icon: GitBranch, hint: "Clusters", group: "Intelligence" },
  { href: "/monitoring", label: "Monitoring", icon: Activity, hint: "Re-checks", group: "Intelligence" },
  { href: "/rules", label: "Scoring Rules", icon: Scale, hint: "Weights", group: "Governance" },
  { href: "/audit", label: "Audit Log", icon: ScrollText, hint: "Hash-chained", group: "Governance" },
];

function Clock() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const f = () => setNow(new Date().toLocaleTimeString("en-IN", { hour12: false, timeZone: "Asia/Kolkata" }));
    f(); const t = setInterval(f, 1000); return () => clearInterval(t);
  }, []);
  return <span className="mono hidden text-xs text-[var(--faint)] md:inline">{now} IST</span>;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const demoBarRef = useRef<HTMLDivElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [isDesktopNav, setIsDesktopNav] = useState(false);
  const current = NAV.find((n) => n.href === pathname || (n.href !== "/" && pathname.startsWith(n.href)));
  const sidebarCollapsed = collapsed && isDesktopNav;

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem("kaval-nav-collapsed") === "1");
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktopNav(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const el = demoBarRef.current;
    if (!el) return;
    const apply = () => {
      document.documentElement.style.setProperty("--demo-bar-h", `${Math.ceil(el.getBoundingClientRect().height)}px`);
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    window.addEventListener("resize", apply);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", apply);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  const toggleCollapsed = () => {
    setCollapsed((v) => {
      const next = !v;
      try { localStorage.setItem("kaval-nav-collapsed", next ? "1" : "0"); } catch { /* ignore */ }
      return next;
    });
  };

  const groups = ["Operations", "Intelligence", "Governance"] as const;

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      <div ref={demoBarRef} className="demo-bar no-print sticky top-0 z-40">
        <div className="flex min-w-0 items-start gap-2 font-semibold sm:items-center">
          <span className="live-dot mt-1 shrink-0 sm:mt-0" />
          <span className="min-w-0 leading-snug">DEMO · Synthetic NCRP data · AI output is decision support only</span>
        </div>
        <span className="chip mono hidden lg:inline-flex">TN Police Hackathon 2026 · Track 2</span>
      </div>

      <div className="flex min-h-[calc(100dvh-var(--demo-bar-h))]">
        {mobileOpen && (
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-50 bg-[var(--overlay)] lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}
        <aside
          className={`sidebar no-print ${sidebarCollapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""} lg:sticky lg:top-[var(--demo-bar-h)] lg:h-[calc(100dvh-var(--demo-bar-h))]`}
          aria-hidden={!isDesktopNav && !mobileOpen}
        >
          <div className="sidebar-head flex items-center gap-3 border-b border-[var(--line)] px-3 py-3.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[var(--line)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <Shield className="h-4 w-4" />
            </div>
            <div className="brand-copy min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--brass)]">TN Police · CCW</p>
              <h1 className="truncate text-sm font-semibold tracking-tight">Kaval AI Patrol</h1>
            </div>
            <button type="button" className="hidden min-h-11 min-w-11 items-center justify-center rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--surface-hover)] lg:inline-flex" onClick={toggleCollapsed} aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}>
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
            <button type="button" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--surface-hover)] lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="flex-1 space-y-4 overflow-y-auto px-2 py-3">
            {groups.map((group) => (
              <div key={group}>
                <p className="nav-group-label px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--faint)]">{group}</p>
                <div className="flex flex-col gap-0.5">
                  {NAV.filter((item) => item.group === group).map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                    return (
                      <Link key={item.href} href={item.href} data-tip={item.label} onClick={() => setMobileOpen(false)} className={`nav-item ${active ? "active" : ""}`}>
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="nav-label min-w-0 flex-1 leading-tight">
                          <span className="block text-[13px] font-semibold">{item.label}</span>
                          <span className="block text-[11px] font-normal text-[var(--faint)]">{item.hint}</span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          <div className="space-y-3 border-t border-[var(--line)] p-3">
            <div className="footer-copy rounded-lg border border-[var(--line)] bg-[var(--surface-inset)] p-3">
              <div className="flex items-center gap-2 text-xs font-semibold"><span className="live-dot" /> Human-in-the-loop</div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--muted)]">Notices stay locked until an officer verifies the finding.</p>
            </div>
            <div className="flex items-center justify-between gap-2">
              <ThemeToggle compact={sidebarCollapsed} />
              <span className="footer-copy chip">Demo mode</span>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="app-header no-print sticky top-[var(--demo-bar-h)] z-30 flex flex-wrap items-center gap-2 border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] px-3 py-2.5 backdrop-blur-md sm:gap-3 sm:px-4 sm:py-3 lg:px-7">
            <button type="button" className="btn-ghost !min-h-11 !min-w-11 !px-2.5 !py-1.5 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation" aria-expanded={mobileOpen}>
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{current?.label ?? "Evidence Record"}</p>
              <p className="hidden truncate text-[11px] text-[var(--faint)] sm:block">Cyber Crime Wing · Command console</p>
            </div>
            <Clock />
            <span className="chip hidden sm:inline-flex"><span className="live-dot" /> Systems nominal</span>
            <button className="btn-ghost !min-h-11 !px-3 !py-1.5 !text-xs" onClick={async () => { await apiFetch("/api/reset", { method: "POST" }); router.push("/"); router.refresh(); }}>Reset demo</button>
          </header>
          <main className="anim-in mx-auto w-full min-w-0 max-w-[1240px] flex-1 px-3 py-5 sm:px-4 sm:py-6 lg:px-7 lg:py-8">{children}</main>
          <footer className="no-print border-t border-[var(--line)] px-4 py-4 text-[11px] leading-relaxed text-[var(--faint)] sm:px-7">Kaval AI Patrol — demonstration system on synthetic data. Verify every AI finding independently before operational use.</footer>
        </div>
      </div>
    </div>
  );
}

export function Panel({ title, subtitle, children, action, className = "" }: { title?: string; subtitle?: string; children: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <section className={`card min-w-0 p-4 sm:p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">{title && <h2 className="text-[13px] font-semibold uppercase tracking-[0.12em] text-[var(--text)]">{title}</h2>}{subtitle && <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{subtitle}</p>}</div>
          {action ? <div className="max-w-full shrink-0">{action}</div> : null}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-3xl"><p className="eyebrow">{eyebrow}</p><h2 className="mt-2 text-[24px] font-semibold leading-[1.12] tracking-tight sm:text-[32px]">{title}</h2><p className="mt-2.5 text-sm leading-relaxed text-[var(--muted)]">{description}</p></div>
      {action ? <div className="w-full min-w-0 sm:w-auto">{action}</div> : null}
    </div>
  );
}

export const RISK_META: Record<string, { color: string; bg: string; border: string; label: string }> = {
  Critical: { color: "var(--crit)", bg: "var(--crit-soft)", border: "color-mix(in srgb, var(--crit) 40%, transparent)", label: "Critical" },
  High: { color: "var(--high)", bg: "color-mix(in srgb, var(--high) 12%, transparent)", border: "color-mix(in srgb, var(--high) 40%, transparent)", label: "High" },
  Medium: { color: "var(--med)", bg: "var(--warn-soft)", border: "color-mix(in srgb, var(--med) 40%, transparent)", label: "Medium" },
  Low: { color: "var(--low)", bg: "var(--ok-soft)", border: "color-mix(in srgb, var(--low) 40%, transparent)", label: "Low" },
};
export function riskColor(level: string) { return RISK_META[level]?.color ?? "var(--muted)"; }

export function RiskBadge({ level }: { level: string }) {
  const m = RISK_META[level] ?? RISK_META.Low;
  return <span className="inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide" style={{ color: m.color, background: m.bg, border: `1px solid ${m.border}` }}><span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: m.color }} />{level}</span>;
}
export function StatusBadge({ status }: { status: string }) {
  const hot = status === "Blacklisted" || status === "Previously Actioned";
  return <span className={`inline-flex max-w-full rounded-full border px-2.5 py-1 text-[11px] font-semibold ${hot ? "border-[color-mix(in_srgb,var(--crit)_40%,transparent)] bg-[var(--crit-soft)] text-[var(--crit)]" : "border-[color-mix(in_srgb,var(--cyan)_35%,transparent)] bg-[color-mix(in_srgb,var(--cyan)_10%,transparent)] text-[var(--cyan)]"}`}>{status}</span>;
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
      <svg width={size} height={size} className="-rotate-90"><circle cx={size/2} cy={size/2} r={r} stroke="var(--line)" strokeWidth="7" fill="none"/><circle cx={size/2} cy={size/2} r={r} stroke={c} strokeWidth="7" fill="none" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ - (circ * Math.min(100, score)) / 100} className="transition-[stroke-dashoffset] duration-700" /></svg>
      <div className="absolute inset-0 grid place-items-center text-center"><div><p className="mono text-[22px] font-semibold leading-none" style={{ color: c }}>{score}</p><p className="mt-1 text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--faint)]">/ 100 risk</p></div></div>
    </div>
  );
}
export function HashChip({ value, label = "SHA-256" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button title="Copy hash" onClick={() => { void navigator.clipboard?.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1400); }} className="group inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border border-[var(--line2)] bg-[var(--surface-inset)] px-3 py-1.5 text-left transition hover:border-[var(--cyan)]">
      <span className="shrink-0 text-[10px] font-bold tracking-widest text-[var(--brass)]">{label}</span>
      <span className="mono min-w-0 truncate text-[11px] text-[var(--muted)] group-hover:text-[var(--text)]">{value.slice(0, 18)}…{value.slice(-8)}</span>
      <span className="shrink-0 text-[11px] text-[var(--cyan)]">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
export function EmptyState({ title, text, action }: { title: string; text: string; action?: React.ReactNode }) {
  return <div className="grid place-items-center rounded-xl border border-dashed border-[var(--line2)] bg-[var(--surface-inset)] px-4 py-10 text-center sm:px-6 sm:py-12"><div><p className="text-2xl text-[var(--faint)]">◎</p><p className="mt-3 font-semibold">{title}</p><p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[var(--muted)]">{text}</p>{action && <div className="mt-5">{action}</div>}</div></div>;
}
