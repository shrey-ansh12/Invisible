"use client";

import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CheckCircle,
  Compass,
  Handshake,
  LockKey,
  Broadcast,
  ShieldCheck,
  Sparkle,
  UsersThree,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { TypewriterText } from "@/components/ui/TypewriterText";

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function DashboardOverview() {
  const {
    user,
    profile,
    perspective,
    setPerspective,
    setActiveTab,
    memberships,
    matches,
    checkins,
    supportRequests,
    connectionGaps,
    opportunityRadar,
    impactSummary,
    participations,
    consents,
  } = useApp();

  const matchingGranted =
    consents?.consents.find((c) => c.category === "interest_matching")
      ?.granted ?? false;
  const insightsGranted =
    consents?.consents.find((c) => c.category === "aggregated_insights")
      ?.granted ?? false;
  const pendingAttendance = participations.filter((p) => !p.user_confirmed).length;
  const topMatch = matches?.recommendations?.[0];
  const topGap = connectionGaps?.gaps.find((g) => g.unmet_gap);

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: BASE_EASE }}
        className="surface-card rounded-2xl p-6 sm:p-8"
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <p className="caption-3 inline-flex items-center gap-2 rounded-lg bg-[var(--bg-elevated)] px-3 py-1 text-teal-400">
              <Compass className="h-4 w-4" weight="duotone" />
              <span>
                {perspective === "organizer"
                  ? "Organizer and NGO Intelligence"
                  : "Individual Sanctuary Workspace"}
              </span>
            </p>
            <h1 className="heading-4 mt-3 text-[var(--text-primary)]">
              <TypewriterText
                phrases={[
                  `Welcome back, ${profile?.display_name || user?.username}`,
                ]}
                loop={false}
                typingSpeedMs={36}
                hideCursorOnDone={true}
              />
            </h1>
            <p className="caption-2 mt-2 min-h-5 text-teal-400">
              <TypewriterText
                phrases={
                  perspective === "organizer"
                    ? [
                        `Scanning K anonymous demand across cities (k >= ${
                          connectionGaps?.min_cohort_threshold ?? 5
                        })`,
                        "Small cohorts remain suppressed automatically",
                        "Tracking participant confirmed real connection",
                      ]
                    : [
                        `Exploring local circles in ${profile?.city || "your city"}`,
                        "Check ins remain private by default",
                        "Every community suggestion explains why it matched",
                      ]
                }
                typingSpeedMs={34}
                deletingSpeedMs={18}
                pauseMs={2200}
              />
            </p>
            <p className="body-6 mt-2 max-w-[680px] text-[var(--text-secondary)]">
              {perspective === "organizer"
                ? `Monitoring K anonymous community demand (k >= ${
                    connectionGaps?.min_cohort_threshold ?? 5
                  }) across cities to launch support groups without exposing any individual.`
                : `Active city: ${
                    profile?.city || "Not set"
                  }. Check ins stay private by default, and every community recommendation explains why it appeared.`}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() =>
                setActiveTab(perspective === "organizer" ? "radar" : "matching")
              }
              className="button-md inline-flex items-center gap-2 rounded-lg bg-teal-500 px-3 py-2 text-black transition-transform duration-300 hover:bg-teal-400 active:scale-[0.98]"
            >
              {perspective === "organizer" ? (
                <>
                  <Broadcast className="h-4 w-4" />
                  <span>Open opportunity radar</span>
                </>
              ) : (
                <>
                  <Sparkle className="h-4 w-4" />
                  <span>Explore smart matches</span>
                </>
              )}
              <ArrowUpRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                setPerspective(
                  perspective === "individual" ? "organizer" : "individual"
                )
              }
              className="surface-elevated button-md inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[var(--text-primary)] transition-transform duration-300 hover:bg-[var(--bg-muted)] active:scale-[0.98]"
            >
              <span>
                Switch to{" "}
                {perspective === "individual"
                  ? "Organizer view"
                  : "Individual view"}
              </span>
            </button>
          </div>
        </div>
      </motion.section>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: "Active communities joined",
            value: memberships.length,
            hint: "History preserved on leave",
            icon: UsersThree,
            tone: "text-teal-400",
            action: () => setActiveTab("hub"),
          },
          {
            label: "Saved check ins",
            value: checkins.length,
            hint: `${supportRequests.length} support requests`,
            icon: LockKey,
            tone: "text-indigo-400",
            action: () => setActiveTab("checkin"),
          },
          {
            label: "Unmet connection gaps",
            value:
              connectionGaps?.gaps.filter((g) => g.unmet_gap).length ?? 0,
            hint: `${
              connectionGaps?.suppressed_cohorts_count ?? 0
            } small cohorts suppressed`,
            icon: Broadcast,
            tone: "text-amber-400",
            action: () => setActiveTab("radar"),
          },
          {
            label: "Confirmed real impact",
            value:
              impactSummary?.participation.confirmed_participations ?? 0,
            hint:
              pendingAttendance > 0
                ? `${pendingAttendance} awaiting confirmation`
                : "Dual verified attendance",
            icon: Handshake,
            tone: "text-emerald-400",
            action: () => setActiveTab("impact"),
          },
        ].map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.button
              key={card.label}
              type="button"
              onClick={card.action}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.05, ease: BASE_EASE }}
              className="surface-card group flex flex-col justify-between rounded-2xl p-6 text-left transition-transform duration-300 hover:-translate-y-0.5 active:scale-[0.98]"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`surface-elevated flex h-10 w-10 items-center justify-center rounded-lg ${card.tone}`}
                >
                  <Icon className="h-5 w-5" weight="duotone" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-[var(--text-secondary)] transition-colors duration-300 group-hover:text-teal-400" />
              </div>
              <div className="mt-4">
                <p className="heading-4 font-mono text-[var(--text-primary)]">
                  {card.value}
                </p>
                <p className="title-4 mt-1 text-[var(--text-primary)]">
                  {card.label}
                </p>
                <p className="caption-5 mt-1 text-[var(--text-secondary)]">
                  {card.hint}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Dual Spotlight Cards */}
      <div className="grid gap-6 lg:grid-cols-2">
        <article className="surface-card rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <span className="caption-3 inline-flex items-center gap-1.5 text-indigo-400">
              <Sparkle className="h-4 w-4" weight="duotone" />
              <span>Explainable match spotlight</span>
            </span>
            <span
              className={`caption-4 rounded-lg bg-[var(--bg-elevated)] px-2 py-1 ${
                matchingGranted ? "text-emerald-400" : "text-amber-400"
              }`}
            >
              {matchingGranted ? "Consent active" : "Consent off"}
            </span>
          </div>

          {topMatch ? (
            <div className="mt-4">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="title-2 text-[var(--text-primary)]">
                  {topMatch.name}
                </h3>
                <span className="caption-3 rounded-lg bg-[var(--bg-elevated)] px-3 py-1 font-mono text-teal-400">
                  {topMatch.relevance_score} match
                </span>
              </div>
              <p className="body-6 mt-2 text-[var(--text-secondary)]">
                {topMatch.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {topMatch.match_reasons.map((r) => (
                  <span
                    key={r}
                    className="caption-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-[var(--text-primary)]"
                  >
                    <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
                    {r}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="body-6 mt-4 text-[var(--text-secondary)]">
              Enable optional interest matching in the Privacy Vault to inspect
              transparent community recommendations.
            </p>
          )}

          <button
            type="button"
            onClick={() => setActiveTab("matching")}
            className="button-sm mt-5 inline-flex items-center gap-1.5 text-teal-400 hover:underline"
          >
            <span>Manage profile and view matches</span>
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </article>

        <article className="surface-card rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <span className="caption-3 inline-flex items-center gap-1.5 text-emerald-400">
              <Broadcast className="h-4 w-4" weight="duotone" />
              <span>Community inclusion radar</span>
            </span>
            <span className="caption-4 inline-flex items-center gap-1 rounded-lg bg-[var(--bg-elevated)] px-2 py-1 text-indigo-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              {insightsGranted ? "Insights on" : "Insights off"}
            </span>
          </div>

          {topGap ? (
            <div className="mt-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="title-2 text-[var(--text-primary)]">
                  {topGap.city} · {topGap.category}
                </h3>
                <span className="caption-3 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 uppercase text-amber-400">
                  {topGap.demand_level.replace("_", " ")}
                </span>
              </div>
              <p className="body-6 mt-2 text-[var(--text-secondary)]">
                Aggregated demand band:{" "}
                <strong className="text-[var(--text-primary)]">
                  {topGap.demand_band}
                </strong>{" "}
                with {topGap.active_communities_available} active communities
                available.
              </p>
              {opportunityRadar?.opportunities?.[0] && (
                <div className="surface-elevated caption-4 mt-4 rounded-xl p-3 text-emerald-400">
                  Suggested launch:{" "}
                  <strong>
                    {opportunityRadar.opportunities[0].suggested_community_name}
                  </strong>
                </div>
              )}
            </div>
          ) : (
            <p className="body-6 mt-4 text-[var(--text-secondary)]">
              No unmet connection gaps detected above the k anonymity threshold.
            </p>
          )}

          <button
            type="button"
            onClick={() => setActiveTab("radar")}
            className="button-sm mt-5 inline-flex items-center gap-1.5 text-emerald-400 hover:underline"
          >
            <span>Open Community Inclusion Map</span>
            <ArrowUpRight className="h-4 w-4" />
          </button>
        </article>
      </div>
    </div>
  );
}
