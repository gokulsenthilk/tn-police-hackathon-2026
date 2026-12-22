"use client";

import {
  Activity,
  Bot,
  Briefcase,
  FileSearch,
  Globe,
  MessageSquare,
  Network,
  Shield,
  ScrollText,
} from "lucide-react";
import { useAppState } from "@/lib/store";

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
}: {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}) {
  const { conversations, correlations, profiles, auditLog, activeOfficer } = useAppState();
  const activeConvs = conversations.filter((c) => c.status === "Active").length;
  const pendingCorrs = correlations.filter((c) => c.verification === "Pending").length;

  const navItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
  }[] = [
    { id: "overview", label: "Command Desk", icon: Activity },
    {
      id: "conversations",
      label: "Live Honeypot Chats",
      icon: MessageSquare,
      badge: activeConvs,
    },
    { id: "ecommerce", label: "E-Commerce Agent 2", icon: Globe },
    {
      id: "correlation",
      label: "Correlation Graph",
      icon: Network,
      badge: pendingCorrs > 0 ? `${pendingCorrs} new` : undefined,
    },
    {
      id: "profiles",
      label: "Suspect Dossiers",
      icon: FileSearch,
      badge: profiles.length,
    },
    { id: "cases", label: "Cases & Connectors", icon: Briefcase },
    {
      id: "audit",
      label: "Audit Chain",
      icon: ScrollText,
      badge: auditLog.length,
    },
  ];

  return (
    <aside className="w-64 shrink-0 border-r border-slate-800/90 bg-[#070d1b] flex flex-col justify-between min-h-[calc(100vh-41px)]">
      <div>
        <div className="p-5 border-b border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500/25 to-amber-700/10 border border-amber-500/50 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white">
                Kaval AI Honeypot
              </div>
              <div className="text-[11px] text-amber-400/90 font-medium">
                TN Police · Cyber Crime Wing
              </div>
            </div>
          </div>
          <div className="mt-3 rounded-md bg-slate-900/90 border border-slate-800 px-2.5 py-1.5 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Track 3 · 4-Agent Mesh</span>
            <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
              <Bot className="w-3 h-3" /> Online
            </span>
          </div>
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-amber-500/15 text-amber-200 border border-amber-500/40"
                    : "text-slate-300 hover:bg-slate-900 hover:text-white border border-transparent"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 ${active ? "text-amber-400" : "text-slate-400"}`}
                  />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      active
                        ? "bg-amber-500/25 text-amber-200"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-800/80 space-y-2">
        <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
          Logged-in Investigator
        </div>
        <div className="text-xs font-medium text-slate-200">{activeOfficer}</div>
        <div className="text-[11px] text-emerald-400/90">
          Human-in-the-Loop Gate: Enforced
        </div>
      </div>
    </aside>
  );
}
