"use client";

import { useState } from "react";
import { AppStateProvider } from "@/lib/store";
import { TopBanner } from "@/components/TopBanner";
import { MobileWorkspaceNav, NavTab, Sidebar, useSidebarState } from "@/components/Sidebar";
import { OverviewView } from "@/components/OverviewView";
import { ConversationsView } from "@/components/ConversationsView";
import { EcommerceView } from "@/components/EcommerceView";
import { CorrelationView } from "@/components/CorrelationView";
import { ProfilesView } from "@/components/ProfilesView";
import { CasesConnectorsView } from "@/components/CasesConnectorsView";
import { AuditLogView } from "@/components/AuditLogView";

function CommandCenterShell() {
  const [activeTab, setActiveTab] = useState<NavTab>("overview");
  const { collapsed, mobileOpen, setMobileOpen, toggleCollapsed } = useSidebarState();

  return (
    <div className="flex min-h-screen min-w-0 flex-col bg-[var(--bg)]">
      <TopBanner onOpenNav={() => setMobileOpen(true)} />
      <MobileWorkspaceNav activeTab={activeTab} onSelectTab={setActiveTab} />
      <div className="flex min-w-0 flex-1">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />
        <main className="app-main view-enter mx-auto w-full min-w-0 max-w-[1440px] flex-1 overflow-x-hidden">
          {activeTab === "overview" && <OverviewView onSelectTab={setActiveTab} />}
          {activeTab === "conversations" && <ConversationsView />}
          {activeTab === "ecommerce" && <EcommerceView />}
          {activeTab === "correlation" && <CorrelationView />}
          {activeTab === "profiles" && <ProfilesView />}
          {activeTab === "cases" && <CasesConnectorsView onSelectTab={setActiveTab} />}
          {activeTab === "audit" && <AuditLogView />}
        </main>
      </div>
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
