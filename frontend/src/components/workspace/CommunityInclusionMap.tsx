"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  Broadcast,
  Buildings,
  MapPin,
  PlusCircle,
  ShieldCheck,
  Sparkle,
  UserCheck,
  Warning,
  X,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { invisibleApi } from "@/lib/api";
import { CommunityOpportunityItem, DemandLevel } from "@/lib/types";

const RealInclusionLeafletMap = dynamic(
  () => import("./RealInclusionLeafletMap"),
  {
    ssr: false,
    loading: () => (
      <div className="surface-elevated h-[440px] w-full animate-pulse rounded-xl" />
    ),
  }
);

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const DEMAND_BADGES: Record<DemandLevel, string> = {
  moderate: "text-teal-400 border-teal-500/40",
  high: "text-amber-400 border-amber-500/40",
  very_high: "text-rose-400 border-rose-500/40",
};

export function CommunityInclusionMap() {
  const {
    isLight,
    connectionGaps,
    opportunityRadar,
    communities,
    memberships,
    refreshAll,
    notify,
  } = useApp();

  const [cityFilter, setCityFilter] = useState<string>("ALL");
  const [layerFilter, setLayerFilter] = useState<"all" | "gaps" | "joined">(
    "all"
  );
  const [modalOpp, setModalOpp] = useState<CommunityOpportunityItem | null>(
    null
  );
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);

  const cities = Array.from(
    new Set((connectionGaps?.gaps || []).map((g) => g.city))
  );

  const filteredGaps = (connectionGaps?.gaps || []).filter(
    (g) => cityFilter === "ALL" || g.city === cityFilter
  );

  const handleToggleJoin = async (communityId: number, joined: boolean) => {
    try {
      if (joined) {
        await invisibleApi.leaveCommunity(communityId);
        notify("Left community. Membership history preserved.", "amber");
      } else {
        await invisibleApi.joinCommunity(communityId);
        notify("Joined community from Inclusion Map.", "emerald");
      }
      await refreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Action failed.", "coral");
    }
  };

  const openLaunchModal = (opp: CommunityOpportunityItem) => {
    setModalOpp(opp);
    setNewName(opp.suggested_community_name);
    setNewCategory(opp.category);
    setNewCity(opp.city);
    setNewDesc(opp.action_recommendation);
  };

  const handleLaunchCommunity = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await invisibleApi.createCommunity({
        name: newName.trim(),
        category: newCategory.trim() || null,
        city: newCity.trim() || null,
        description: newDesc.trim() || null,
        availability: {
          days: ["tue", "thu"],
          time_slots: ["evening"],
        },
      });
      setModalOpp(null);
      await refreshAll();
      notify(`Community '${newName}' launched in ${newCity}.`, "emerald");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to create community.",
        "coral"
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* K-Anonymity Privacy Shield Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: BASE_EASE }}
        className="surface-card rounded-2xl border-indigo-500/40 p-6"
      >
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-start gap-4">
            <div className="surface-elevated flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-indigo-400">
              <ShieldCheck className="h-6 w-6" weight="duotone" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="title-1 text-[var(--text-primary)]">
                  Community Inclusion Map (K anonymous intelligence)
                </h2>
                <span className="caption-3 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono text-indigo-400">
                  k &gt;= {connectionGaps?.min_cohort_threshold ?? 5}
                </span>
              </div>
              <p className="body-6 mt-1 text-[var(--text-secondary)]">
                {connectionGaps?.privacy_notice}
              </p>
            </div>
          </div>

          <div className="surface-elevated shrink-0 rounded-xl px-4 py-3 text-center">
            <p className="heading-5 font-mono text-teal-400">
              {connectionGaps?.suppressed_cohorts_count ?? 0}
            </p>
            <p className="caption-4 text-[var(--text-secondary)]">
              Small cohorts suppressed
            </p>
          </div>
        </div>
      </motion.section>

      {/* Real-Life Geographic Map + Joined Communities Layer */}
      <section className="surface-card space-y-4 rounded-2xl p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h3 className="title-2 text-[var(--text-primary)]">
              Live city inclusion and joined communities map
            </h3>
            <p className="caption-5 mt-1 text-[var(--text-secondary)]">
              City scale markers only. Inspect unmet demand bands alongside the
              communities you have joined.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: "All layers" },
                { id: "gaps", label: "Unmet gaps" },
                { id: "joined", label: `Joined (${memberships.length})` },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setLayerFilter(btn.id)}
                className={`button-xsm rounded-lg px-3 py-1.5 transition-colors duration-300 ${
                  layerFilter === btn.id
                    ? "bg-teal-500 text-black"
                    : "surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <RealInclusionLeafletMap
          isLight={isLight}
          gaps={filteredGaps}
          communities={communities}
          memberships={memberships}
          layerFilter={layerFilter}
          onToggleJoin={handleToggleJoin}
        />

        {/* Map Legend + Joined Communities Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <div className="flex flex-wrap items-center gap-4">
            <span className="caption-4 inline-flex items-center gap-2 text-[var(--text-secondary)]">
              <span className="h-3 w-3 rounded-full bg-emerald-500" />
              Joined community
            </span>
            <span className="caption-4 inline-flex items-center gap-2 text-[var(--text-secondary)]">
              <span className="h-3 w-3 rounded-full bg-teal-400" />
              Open community
            </span>
            <span className="caption-4 inline-flex items-center gap-2 text-[var(--text-secondary)]">
              <span className="h-3 w-3 rounded-full bg-amber-400" />
              High unmet gap
            </span>
            <span className="caption-4 inline-flex items-center gap-2 text-[var(--text-secondary)]">
              <span className="h-3 w-3 rounded-full bg-rose-500" />
              Very high unmet gap
            </span>
          </div>

          {memberships.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {memberships.map((m) => (
                <span
                  key={m.id}
                  className="caption-4 surface-elevated inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-emerald-400"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>
                    {m.community.name} ({m.community.city || "Global"})
                  </span>
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* City Filter + Inclusion Map Gap Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="title-4 uppercase tracking-wider text-[var(--text-secondary)]">
            Aggregated connection gaps by city and category
          </h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCityFilter("ALL")}
              className={`button-xsm rounded-lg px-3 py-1.5 transition-colors duration-300 ${
                cityFilter === "ALL"
                  ? "bg-teal-500 text-black"
                  : "surface-elevated text-[var(--text-secondary)]"
              }`}
            >
              All cities
            </button>
            {cities.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCityFilter(c)}
                className={`button-xsm rounded-lg px-3 py-1.5 transition-colors duration-300 ${
                  cityFilter === c
                    ? "bg-teal-500 text-black"
                    : "surface-elevated text-[var(--text-secondary)]"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredGaps.map((gap, i) => (
            <motion.article
              key={`${gap.city}-${gap.category}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: i * 0.05, ease: BASE_EASE }}
              className="surface-card relative rounded-2xl p-6"
            >
              {gap.unmet_gap && (
                <div className="absolute right-4 top-4 flex h-3 w-3">
                  <span className="animate-radar-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-amber-400" />
                </div>
              )}

              <div className="caption-3 flex items-center gap-1.5 text-teal-400">
                <MapPin className="h-4 w-4" />
                <span>{gap.city}</span>
              </div>

              <h4 className="title-3 mt-2 text-[var(--text-primary)]">
                {gap.category}
              </h4>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span
                  className={`caption-3 rounded-lg border bg-[var(--bg-elevated)] px-2.5 py-1 uppercase ${
                    DEMAND_BADGES[gap.demand_level]
                  }`}
                >
                  {gap.demand_level.replace("_", " ")} demand
                </span>
                <span className="caption-3 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[var(--text-primary)]">
                  {gap.demand_band}
                </span>
              </div>

              <div className="surface-elevated mt-4 flex items-center justify-between rounded-xl px-3 py-2">
                <span className="caption-4 inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <Buildings className="h-4 w-4" />
                  Active groups:{" "}
                  <strong className="text-[var(--text-primary)]">
                    {gap.active_communities_available}
                  </strong>
                </span>
                {gap.unmet_gap ? (
                  <span className="caption-3 inline-flex items-center gap-1 text-amber-400">
                    <Warning className="h-4 w-4" /> Unmet gap
                  </span>
                ) : (
                  <span className="caption-3 text-emerald-400">Covered</span>
                )}
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {/* Community Opportunity Radar */}
      <section className="space-y-4 pt-2">
        <div className="flex items-center gap-2">
          <Broadcast className="h-4 w-4 text-emerald-400" weight="duotone" />
          <h3 className="title-4 uppercase tracking-wider text-emerald-400">
            Community opportunity radar
          </h3>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {(opportunityRadar?.opportunities || []).map((opp, idx) => (
            <motion.article
              key={`${opp.city}-${opp.suggested_community_name}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: idx * 0.06, ease: BASE_EASE }}
              className="surface-card flex flex-col justify-between rounded-2xl border-emerald-500/30 p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="caption-3 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-0.5 uppercase text-emerald-400">
                    {opp.opportunity_type.replace("_", " ")}
                  </span>
                  <span className="caption-4 font-mono text-[var(--text-secondary)]">
                    {opp.city}
                  </span>
                </div>

                <h4 className="title-3 mt-3 text-[var(--text-primary)]">
                  {opp.suggested_community_name}
                </h4>

                <p className="body-6 mt-2 text-[var(--text-secondary)]">
                  {opp.action_recommendation}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="caption-4 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-[var(--text-primary)]">
                    Band: <strong>{opp.demand_band}</strong>
                  </span>
                  <span className="caption-4 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-[var(--text-primary)]">
                    Active: <strong>{opp.active_communities_count}</strong>
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openLaunchModal(opp)}
                className="button-md mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-3 py-2 text-black transition-transform duration-300 hover:bg-emerald-400 active:scale-[0.98]"
              >
                <PlusCircle className="h-4 w-4" weight="bold" />
                <span>Launch suggested community</span>
              </button>
            </motion.article>
          ))}
        </div>
      </section>

      {/* Pre-filled Launch Community Modal */}
      {modalOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, ease: BASE_EASE }}
            className="surface-card w-full max-w-lg rounded-2xl p-6"
          >
            <div className="flex items-center justify-between">
              <div className="caption-3 flex items-center gap-2 text-emerald-400">
                <Sparkle className="h-4 w-4" weight="duotone" />
                <span>Launch community from radar</span>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalOpp(null)}
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleLaunchCommunity} className="mt-4 space-y-4">
              <div>
                <label className="caption-4 mb-1 block text-[var(--text-secondary)]">
                  Community name
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="caption-4 mb-1 block text-[var(--text-secondary)]">
                    Category
                  </label>
                  <input
                    type="text"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="caption-4 mb-1 block text-[var(--text-secondary)]">
                    City
                  </label>
                  <input
                    type="text"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="caption-4 mb-1 block text-[var(--text-secondary)]">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpp(null)}
                  className="surface-elevated button-sm rounded-lg px-3 py-2 text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="button-md rounded-lg bg-emerald-500 px-3 py-2 text-black disabled:opacity-50"
                >
                  {creating ? "Creating..." : "Create active community"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
