"use client";

import {
  Activity,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  FileSearch,
  Globe,
  MessageSquare,
  Network,
  ScrollText,
  Shield,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAppState } from "@/lib/store";
import ThemeToggle from "@/components/ThemeToggle";

export type NavTab =
  | "overview"
  | "conversations"
  | "ecommerce"
  | "correlation"
  | "profiles"
  | "cases"
  | "audit"
  | "help";

export const NAV_ITEMS: {
  id: NavTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  group: string;
}[] = [
  { id: "overview", label: "Command Desk", shortLabel: "Desk", icon: Activity, group: "Operations" },
  { id: "conversations", label: "Live Honeypot Chats", shortLabel: "Live Chats", icon: MessageSquare, group: "Operations" },
  { id: "ecommerce", label: "E-Commerce Agent", shortLabel: "E-Commerce", icon: Globe, group: "Operations" },
  { id: "correlation", label: "Correlation Graph", shortLabel: "Correlation", icon: Network, group: "Intelligence" },
  { id: "profiles", label: "Suspect Dossiers", shortLabel: "Dossiers", icon: FileSearch, group: "Intelligence" },
  { id: "cases", label: "Cases & Connectors", shortLabel: "Cases", icon: Briefcase, group: "Governance" },
  { id: "audit", label: "Audit Chain", shortLabel: "Audit", icon: ScrollText, group: "Governance" },
];

function useNavBadges() {
  const { conversations, correlations, profiles, auditLog } = useAppState();
  const activeConvs = conversations.filter((c) => c.status === "Active").length;
  const pendingCorrs = correlations.filter((c) => c.verification === "Pending").length;
  return {
    overview: undefined as string | number | undefined,
    conversations: activeConvs,
    ecommerce: undefined,
    correlation: pendingCorrs > 0 ? `${pendingCorrs} new` : undefined,
    profiles: profiles.length,
    cases: undefined,
    audit: auditLog.length,
    help: undefined,
  } satisfies Record<NavTab, string | number | undefined>;
}

export function MobileWorkspaceNav({
  activeTab,
  onSelectTab,
}: {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}) {
  const badges = useNavBadges();

  return (
    <div className="lg:hidden">
      <div className="mobile-brand-bar">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent)]">
          <Shield className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">TN Police · CCW</p>
          <h1 className="truncate text-sm font-semibold tracking-tight text-[var(--text-primary)]">Kaval AI Honeypot</h1>
        </div>
      </div>
      <nav className="mobile-tab-strip" aria-label="Workspace">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const badge = badges[item.id];
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-tab ${active ? "active" : ""}`}
              aria-current={active ? "page" : undefined}
              onClick={() => onSelectTab(item.id)}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              {item.shortLabel}
              {badge !== undefined && (
                <span className="rounded-full bg-[var(--surface-hover)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export function Sidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapsed,
  mobileOpen,
  onCloseMobile,
}: {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const { activeOfficer } = useAppState();
  const badges = useNavBadges();
  const groups = ["Operations", "Intelligence", "Governance"];
  const [isDesktopNav, setIsDesktopNav] = useState(true);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const sync = () => setIsDesktopNav(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-50 bg-[var(--overlay)] lg:hidden"
          onClick={onCloseMobile}
        />
      )}
      <aside
        className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""} min-h-[calc(100vh-33px)] lg:sticky lg:top-[33px] lg:h-[calc(100vh-33px)]`}
        aria-hidden={undefined}
      >
        <div className="sidebar-head flex items-center gap-3 border-b border-[var(--border)] px-3 py-3.5">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent)]">
            <Shield className="h-4 w-4" />
          </div>
          <div className="brand-copy min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--accent)]">TN Police · CCW</p>
            <h1 className="truncate text-sm font-semibold tracking-tight text-[var(--text-primary)]">Kaval AI Honeypot</h1>
          </div>
          <button type="button" className="hidden rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] lg:inline-flex" onClick={onToggleCollapsed} aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}>
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
          <button type="button" className="icon-hit rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] lg:hidden" onClick={onCloseMobile} aria-label="Close navigation">
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto px-2 py-3">
          {groups.map((group) => (
            <div key={group}>
              <p className="nav-group-label px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">{group}</p>
              <div className="space-y-0.5">
                {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const badge = badges[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-tip={item.label}
                      onClick={() => { onSelectTab(item.id); onCloseMobile(); }}
                      className={`nav-item ${active ? "active" : ""}`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="nav-label truncate text-[13px] font-semibold">{item.label}</span>
                      </span>
                      {badge !== undefined && (
                        <span className="nav-badge rounded-full bg-[var(--surface-hover)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-3 border-t border-[var(--border)] p-3">
          <div className="footer-copy">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">Investigator</p>
            <p className="mt-1 text-xs font-medium text-[var(--text-primary)]">{activeOfficer}</p>
            <p className="mt-1 text-[11px] text-[var(--ok)]">Human-in-the-loop gate enforced</p>
          </div>
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <ThemeToggle compact={collapsed && isDesktopNav} />
            <span className="footer-copy w-fit rounded-full border border-[var(--border)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]">Demo mode</span>
          </div>
        </div>
      </aside>
    </>
  );
}

export function useSidebarState() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    try { setCollapsed(localStorage.getItem("kaval-nav-collapsed") === "1"); } catch { /* ignore */ }
  }, []);
  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth >= 1024) setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [mobileOpen]);
  const toggleCollapsed = () => {
    setCollapsed((v) => {
      const next = !v;
      try { localStorage.setItem("kaval-nav-collapsed", next ? "1" : "0"); } catch { /* ignore */ }
      return next;
    });
  };
  return { collapsed, mobileOpen, setMobileOpen, toggleCollapsed };
}
