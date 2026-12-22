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
  | "audit";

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
  const { conversations, correlations, profiles, auditLog, activeOfficer } = useAppState();
  const activeConvs = conversations.filter((c) => c.status === "Active").length;
  const pendingCorrs = correlations.filter((c) => c.verification === "Pending").length;

  const navItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    group: string;
  }[] = [
    { id: "overview", label: "Command Desk", icon: Activity, group: "Operations" },
    { id: "conversations", label: "Live Honeypot Chats", icon: MessageSquare, badge: activeConvs, group: "Operations" },
    { id: "ecommerce", label: "E-Commerce Agent", icon: Globe, group: "Operations" },
    { id: "correlation", label: "Correlation Graph", icon: Network, badge: pendingCorrs > 0 ? `${pendingCorrs} new` : undefined, group: "Intelligence" },
    { id: "profiles", label: "Suspect Dossiers", icon: FileSearch, badge: profiles.length, group: "Intelligence" },
    { id: "cases", label: "Cases & Connectors", icon: Briefcase, group: "Governance" },
    { id: "audit", label: "Audit Chain", icon: ScrollText, badge: auditLog.length, group: "Governance" },
  ];

  const groups = ["Operations", "Intelligence", "Governance"];

  return (
    <>
      {mobileOpen && (
        <button aria-label="Close menu" className="fixed inset-0 z-40 bg-[var(--overlay)] lg:hidden" onClick={onCloseMobile} />
      )}
      <aside className={`sidebar ${collapsed ? "collapsed" : ""} ${mobileOpen ? "mobile-open" : ""} min-h-[calc(100vh-33px)] lg:sticky lg:top-[33px] lg:h-[calc(100vh-33px)]`}>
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
          <button type="button" className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] lg:hidden" onClick={onCloseMobile} aria-label="Close navigation">
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-4 overflow-y-auto px-2 py-3">
          {groups.map((group) => (
            <div key={group}>
              <p className="nav-group-label px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">{group}</p>
              <div className="space-y-0.5">
                {navItems.filter((item) => item.group === group).map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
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
                      {item.badge !== undefined && (
                        <span className="nav-badge rounded-full bg-[var(--surface-hover)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                          {item.badge}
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
          <div className="flex items-center justify-between gap-2">
            <ThemeToggle compact={collapsed} />
            <span className="footer-copy rounded-full border border-[var(--border)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]">Demo mode</span>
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
  const toggleCollapsed = () => {
    setCollapsed((v) => {
      const next = !v;
      try { localStorage.setItem("kaval-nav-collapsed", next ? "1" : "0"); } catch { /* ignore */ }
      return next;
    });
  };
  return { collapsed, mobileOpen, setMobileOpen, toggleCollapsed };
}
