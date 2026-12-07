"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Broadcast,
  ChartBar,
  Compass,
  LockKey,
  MapPin,
  ShieldCheck,
  SidebarSimple,
  Sparkle,
  SquaresFour,
  UserCheck,
  X,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { WorkspaceTab } from "@/lib/types";
import { CheckInAndSupport } from "./CheckInAndSupport";
import { CommunityInclusionMap } from "./CommunityInclusionMap";
import { DashboardOverview } from "./DashboardOverview";
import { ExplainableMatching } from "./ExplainableMatching";
import { ImpactTracker } from "./ImpactTracker";
import { PrivacyVault } from "./PrivacyVault";
import { SupportHubAndCommunities } from "./SupportHubAndCommunities";

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function WorkspaceSkeleton() {
  return (
    <div aria-busy="true" className="space-y-6">
      <div className="surface-card h-32 animate-pulse rounded-2xl" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="surface-card h-36 animate-pulse rounded-2xl"
          />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="surface-card h-56 animate-pulse rounded-2xl" />
        <div className="surface-card h-56 animate-pulse rounded-2xl" />
      </div>
    </div>
  );
}

export function WorkspaceShell() {
  const {
    activeTab,
    setActiveTab,
    dict,
    loading,
    profile,
    perspective,
    setPerspective,
    memberships,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const tabs: {
    id: WorkspaceTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "overview", label: dict.nav.overview, icon: SquaresFour },
    { id: "matching", label: dict.nav.matching, icon: Sparkle },
    { id: "checkin", label: dict.nav.checkin, icon: LockKey },
    { id: "radar", label: dict.nav.radar, icon: Broadcast },
    { id: "hub", label: dict.nav.hub, icon: BookOpen },
    { id: "impact", label: dict.nav.impact, icon: ChartBar },
    { id: "privacy", label: dict.nav.privacy, icon: ShieldCheck },
  ];

  const handleSelectTab = (tabId: WorkspaceTab) => {
    setActiveTab(tabId);
    setMobileSidebarOpen(false);
  };

  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-8 px-4 pb-16 pt-8 sm:px-6 lg:flex-row lg:px-8"
    >
      {/* Mobile Sidebar Trigger */}
      <div className="flex items-center justify-between lg:hidden">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          className="surface-card button-sm inline-flex items-center gap-2 rounded-xl px-3 py-2 text-[var(--text-primary)]"
        >
          <SidebarSimple className="h-4 w-4 text-teal-400" weight="duotone" />
          <span>Menu · {tabs.find((t) => t.id === activeTab)?.label}</span>
        </button>
        <span className="caption-4 text-[var(--text-secondary)]">
          {memberships.length} joined
        </span>
      </div>

      {/* Desktop Collapsible Side Dashboard */}
      <aside
        aria-label="Workspace sidebar"
        className={`hidden shrink-0 lg:block ${collapsed ? "w-20" : "w-64"}`}
      >
        <div className="surface-card sticky top-24 flex flex-col justify-between gap-6 rounded-2xl p-3">
          <div>
            {/* Sidebar Header & Collapse Button */}
            <div
              className={`flex items-center ${
                collapsed ? "justify-center" : "justify-between px-2"
              } pb-3`}
            >
              {!collapsed && (
                <span className="caption-3 uppercase tracking-wider text-[var(--text-secondary)]">
                  Workspace
                </span>
              )}
              <button
                type="button"
                onClick={() => setCollapsed((v) => !v)}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                className="surface-elevated flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors duration-300 hover:text-teal-400"
              >
                <SidebarSimple className="h-4 w-4" weight="duotone" />
              </button>
            </div>

            {/* Vertical Nav Items */}
            <nav aria-label="Workspace modules" className="space-y-2">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleSelectTab(tab.id)}
                    title={collapsed ? tab.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={`button-sm relative z-10 flex w-full items-center ${
                      collapsed ? "justify-center px-2" : "gap-3 px-3"
                    } rounded-xl py-2.5 transition-colors duration-300 ${
                      active
                        ? "text-black"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="sidebar-active-pill"
                        transition={{ duration: 0.45, ease: BASE_EASE }}
                        className="absolute inset-0 -z-10 rounded-xl bg-teal-400"
                      />
                    )}
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{tab.label}</span>}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer: Mode & City */}
          <div className="surface-elevated rounded-xl p-3">
            {collapsed ? (
              <button
                type="button"
                onClick={() =>
                  setPerspective(
                    perspective === "individual" ? "organizer" : "individual"
                  )
                }
                title={`Switch mode (current: ${perspective})`}
                className="flex w-full items-center justify-center text-teal-400"
              >
                {perspective === "organizer" ? (
                  <Compass className="h-5 w-5" weight="duotone" />
                ) : (
                  <UserCheck className="h-5 w-5" weight="duotone" />
                )}
              </button>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="caption-4 text-[var(--text-secondary)]">
                    Mode
                  </span>
                  <span className="caption-3 text-teal-400 capitalize">
                    {perspective}
                  </span>
                </div>
                {profile?.city && (
                  <div className="caption-4 flex items-center gap-1.5 text-[var(--text-secondary)]">
                    <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                    <span>{profile.city}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      <AnimatePresence>
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSidebarOpen(false)}
              className="fixed inset-0 bg-black/75"
            />
            <motion.aside
              initial={{ x: -280, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -280, opacity: 0 }}
              transition={{ duration: 0.4, ease: BASE_EASE }}
              className="surface-card relative z-10 flex h-full w-64 flex-col justify-between p-4"
            >
              <div>
                <div className="flex items-center justify-between pb-4">
                  <span className="title-4 text-[var(--text-primary)]">
                    Workspace
                  </span>
                  <button
                    type="button"
                    aria-label="Close sidebar"
                    onClick={() => setMobileSidebarOpen(false)}
                    className="rounded-lg p-1 text-[var(--text-secondary)]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <nav className="space-y-2">
                  {tabs.map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleSelectTab(tab.id)}
                        className={`button-sm flex w-full items-center gap-3 rounded-xl px-3 py-2.5 ${
                          active
                            ? "bg-teal-400 text-black"
                            : "text-[var(--text-secondary)]"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area (Generously Spaced) */}
      <div className="min-w-0 flex-1 space-y-8">
        {loading ? (
          <WorkspaceSkeleton />
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: BASE_EASE }}
            >
              {activeTab === "overview" && <DashboardOverview />}
              {activeTab === "matching" && <ExplainableMatching />}
              {activeTab === "checkin" && <CheckInAndSupport />}
              {activeTab === "radar" && <CommunityInclusionMap />}
              {activeTab === "hub" && <SupportHubAndCommunities />}
              {activeTab === "impact" && <ImpactTracker />}
              {activeTab === "privacy" && <PrivacyVault />}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </main>
  );
}
