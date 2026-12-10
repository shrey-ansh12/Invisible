"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Broadcast,
  Buildings,
  Crosshair,
  ListChecks,
  MagnifyingGlass,
  MapPin,
  MapTrifold,
  PlusCircle,
  PushPin,
  ShieldCheck,
  SidebarSimple,
  Sparkle,
  UserCheck,
  Warning,
  X,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { invisibleApi } from "@/lib/api";
import {
  generateCityInclusionData,
  searchNominatimPlaces,
  searchWorldCities,
  WorldCity,
} from "@/lib/city-coords";
import { EXTERNAL_NCR_PRIORITY1_LISTINGS } from "@/lib/external-pilot-data";
import { LANGUAGE_LIST } from "@/lib/i18n";
import {
  BasemapStyle,
  CommunityOpportunityItem,
  CommunityResponse,
  DemandLevel,
  ResourceResponse,
} from "@/lib/types";

const InclusionMapCanvas = dynamic(() => import("./InclusionMapCanvas"), {
  ssr: false,
  loading: () => (
    <div className="surface-elevated h-[500px] w-full animate-pulse rounded-xl" />
  ),
});

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const DEMAND_BADGES: Record<DemandLevel, string> = {
  moderate: "text-teal-400 border-teal-500/40",
  high: "text-amber-400 border-amber-500/40",
  very_high: "text-rose-400 border-rose-500/40",
};

const CATEGORY_KEYS = [
  "international_students",
  "senior_digital",
  "study_buddies",
  "remote_workers",
  "peer_support",
  "language_exchange",
  "accessible_online",
] as const;

type FormatFilter = "all" | "in_person" | "online_hybrid";
type SortFilter = "relevance" | "gap" | "active";

export function CommunityInclusionMap() {
  const {
    isLight,
    sessionMode,
    dict,
    connectionGaps,
    opportunityRadar,
    communities,
    resources,
    memberships,
    refreshAll,
    notify,
  } = useApp();

  const mt = dict.map;

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [viewMode, setViewMode] = useState<"map" | "table">("map");
  const [basemapStyle, setBasemapStyle] = useState<BasemapStyle>("esri");
  const [layerFilter, setLayerFilter] = useState<
    "all" | "gaps" | "joined" | "external"
  >("all");

  // Filters
  const [searchText, setSearchText] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [extKindFilter, setExtKindFilter] = useState("ALL");
  const [languageFilter, setLanguageFilter] = useState("all");
  const [formatFilter, setFormatFilter] = useState<FormatFilter>("all");
  const [sortFilter, setSortFilter] = useState<SortFilter>("relevance");
  const [onlyHighGap, setOnlyHighGap] = useState(false);
  const [accFilters, setAccFilters] = useState<string[]>([]);

  // Worldwide City Search + Drop Pin
  const [cityQuery, setCityQuery] = useState("");
  const [suggestions, setSuggestions] = useState<WorldCity[]>([]);
  const [activeWorldCity, setActiveWorldCity] = useState<WorldCity | null>(
    null
  );
  const [focusCoords, setFocusCoords] = useState<[number, number] | null>(null);
  const [dropPinMode, setDropPinMode] = useState(false);
  const [droppedPin, setDroppedPin] = useState<[number, number] | null>(null);
  const [recenterNonce, setRecenterNonce] = useState(0);
  const [cityFilter, setCityFilter] = useState<string>("ALL");

  // Modal Launch State
  const [modalOpp, setModalOpp] = useState<CommunityOpportunityItem | null>(
    null
  );
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newCity, setNewCity] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);

  const cityGenerated = useMemo(
    () => (activeWorldCity ? generateCityInclusionData(activeWorldCity) : null),
    [activeWorldCity]
  );

  const baseGaps = useMemo(
    () => cityGenerated?.gaps ?? connectionGaps?.gaps ?? [],
    [cityGenerated, connectionGaps]
  );

  const baseCommunities = useMemo(
    () => cityGenerated?.communities ?? communities,
    [cityGenerated, communities]
  );

  const baseOpportunities = useMemo(
    () => cityGenerated?.opportunities ?? opportunityRadar?.opportunities ?? [],
    [cityGenerated, opportunityRadar]
  );

  useEffect(() => {
    const q = cityQuery.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const local = searchWorldCities(q);
    setSuggestions(local);
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void searchNominatimPlaces(q).then((remote) => {
        if (cancelled || remote.length === 0) return;
        setSuggestions((prev) => {
          const seen = new Set(prev.map((c) => c.name.toLowerCase()));
          return [
            ...prev,
            ...remote.filter((c) => !seen.has(c.name.toLowerCase())),
          ].slice(0, 8);
        });
      });
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [cityQuery]);

  const handleSelectWorldCity = (city: WorldCity) => {
    setActiveWorldCity(city);
    setCityFilter("ALL");
    setFocusCoords(city.coords);
    setCityQuery("");
    setSuggestions([]);
    notify(`${city.name}${city.country ? `, ${city.country}` : ""}`, "teal");
  };

  const handleResetToBackendCities = () => {
    setActiveWorldCity(null);
    setCityFilter("ALL");
    setFocusCoords(null);
    setRecenterNonce((n) => n + 1);
  };

  const handleCitySearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = cityQuery.trim();
    if (!q) return;
    const localMatch = searchWorldCities(q)[0];
    if (localMatch) {
      handleSelectWorldCity(localMatch);
      return;
    }
    const remote = await searchNominatimPlaces(q);
    if (remote[0]) {
      handleSelectWorldCity(remote[0]);
    } else {
      notify(mt.noMatches, "amber");
    }
  };

  const toggleAcc = (key: string) => {
    setAccFilters((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const resetAllFilters = () => {
    setSearchText("");
    setCategoryFilter("all");
    setExtKindFilter("ALL");
    setLanguageFilter("all");
    setFormatFilter("all");
    setSortFilter("relevance");
    setOnlyHighGap(false);
    setAccFilters([]);
    setCityFilter("ALL");
  };

  const formatCategory = (cat: string | null) => {
    if (!cat) return "";
    const mapDict = mt.categories as Record<string, string>;
    return mapDict[cat] || cat.replace(/_/g, " ");
  };

  const filteredGaps = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const list = baseGaps.filter((g) => {
      if (cityFilter !== "ALL" && g.city !== cityFilter) return false;
      if (categoryFilter !== "all" && g.category !== categoryFilter) {
        return false;
      }
      if (onlyHighGap && !g.unmet_gap) return false;
      if (q) {
        const hay = `${g.city} ${g.category} ${formatCategory(
          g.category
        )}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (sortFilter === "gap") {
      return [...list].sort(
        (a, b) => Number(b.unmet_gap) - Number(a.unmet_gap)
      );
    }
    if (sortFilter === "active") {
      return [...list].sort(
        (a, b) => b.active_communities_available - a.active_communities_available
      );
    }
    return list;
  }, [baseGaps, cityFilter, categoryFilter, onlyHighGap, searchText, sortFilter, mt]);

  const filteredCommunities = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const langLower =
      languageFilter === "all" ? "" : languageFilter.toLowerCase();
    const accKeywords: Record<string, string[]> = {
      anonymous: ["anonymous", "low-pressure", "anonym"],
      wheelchair: ["wheelchair", "step-free", "accessible"],
      senior: ["senior", "older", "tablet"],
      quiet: ["quiet", "calm", "silent", "sensory"],
      screen_reader: ["screen-reader", "text-first", "captions"],
    };

    return baseCommunities.filter((c: CommunityResponse) => {
      if (cityFilter !== "ALL" && c.city !== cityFilter) return false;
      if (categoryFilter !== "all" && c.category !== categoryFilter) {
        return false;
      }
      const text = `${c.name} ${c.description ?? ""} ${c.city ?? ""} ${
        c.category ?? ""
      }`.toLowerCase();
      if (q && !text.includes(q)) return false;
      if (langLower && !text.includes(langLower)) {
        // allow local generated communities for chosen city language or multilingual ones
        if (activeWorldCity && activeWorldCity.primaryLang.toLowerCase() === langLower) {
          // match
        } else {
          return false;
        }
      }
      if (formatFilter === "online_hybrid") {
        if (!/online|hybrid|discord|remote/i.test(text)) return false;
      } else if (formatFilter === "in_person") {
        if (/online/i.test(text) && !/hybrid/i.test(text)) return false;
      }
      for (const acc of accFilters) {
        const words = accKeywords[acc] || [];
        if (words.length && !words.some((w) => text.includes(w))) {
          return false;
        }
      }
      return true;
    });
  }, [
    baseCommunities,
    cityFilter,
    categoryFilter,
    searchText,
    languageFilter,
    formatFilter,
    accFilters,
    activeWorldCity,
  ]);

  const baseExternalListings = useMemo<ResourceResponse[]>(() => {
    const liveExternal = resources.filter(
      (r) => r.source_type === "external_public"
    );
    if (sessionMode === "live" && liveExternal.length > 0) {
      return liveExternal;
    }
    return EXTERNAL_NCR_PRIORITY1_LISTINGS;
  }, [resources, sessionMode]);

  const filteredExternalListings = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return baseExternalListings.filter((r) => {
      if (
        activeWorldCity &&
        r.city?.toLowerCase() !== activeWorldCity.name.toLowerCase()
      ) {
        return false;
      }
      if (cityFilter !== "ALL" && r.city !== cityFilter) return false;
      if (extKindFilter !== "ALL" && r.organization_kind !== extKindFilter) {
        return false;
      }
      if (q) {
        const hay = `${r.name} ${r.category || ""} ${r.city || ""} ${
          r.address || ""
        } ${r.volunteer_info || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [baseExternalListings, activeWorldCity, cityFilter, extKindFilter, searchText]);

  const cities = useMemo(
    () =>
      Array.from(
        new Set([
          ...baseGaps.map((g) => g.city),
          ...baseExternalListings.map((e) => e.city).filter((c): c is string => Boolean(c)),
        ])
      ),
    [baseGaps, baseExternalListings]
  );

  const handleToggleJoin = async (communityId: number, joined: boolean) => {
    try {
      if (activeWorldCity) {
        notify(
          joined ? mt.leaveBtn : mt.joinBtn,
          joined ? "amber" : "emerald"
        );
        return;
      }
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

  const accPills = [
    { id: "anonymous", label: mt.accAnonymous },
    { id: "wheelchair", label: mt.accWheelchair },
    { id: "senior", label: mt.accSenior },
    { id: "quiet", label: mt.accQuiet },
    { id: "screen_reader", label: mt.accScreenReader },
  ];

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
                  {mt.bannerTitle}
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
            <p className="caption-5 text-[var(--text-secondary)]">
              {mt.suppressedLabel}
            </p>
          </div>
        </div>
      </motion.section>

      {/* Centerpiece Map + Animated Collapsible Sidebar */}
      <section className="space-y-4">
        {/* Top Control Row */}
        <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-expanded={sidebarOpen}
              className="surface-elevated button-xsm inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[var(--text-primary)] transition-colors duration-300 hover:text-teal-400"
            >
              <SidebarSimple className="h-4 w-4 text-teal-400" />
              <span>{sidebarOpen ? mt.hideSidebar : mt.showSidebar}</span>
            </button>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: mt.layerAll },
                  { id: "gaps", label: mt.layerGaps },
                  {
                    id: "joined",
                    label: `${mt.layerJoined} (${memberships.length})`,
                  },
                  {
                    id: "external",
                    label: `External (${filteredExternalListings.length})`,
                  },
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

          <div className="flex flex-wrap items-center gap-2">
            {/* Map Style Picker */}
            <label
              htmlFor="inclusion-basemap-select"
              className="caption-3 text-amber-500"
            >
              {mt.mapStyle}:
            </label>
            <select
              id="inclusion-basemap-select"
              value={basemapStyle}
              onChange={(e) => setBasemapStyle(e.target.value as BasemapStyle)}
              className="surface-elevated caption-4 rounded-lg px-2.5 py-1.5 text-[var(--text-primary)]"
            >
              <option value="esri">{mt.styleEsri}</option>
              <option value="light">{mt.styleLight}</option>
              <option value="dark">{mt.styleDark}</option>
              <option value="satellite">{mt.styleSatellite}</option>
              <option value="osm">{mt.styleOsm}</option>
            </select>

            <button
              type="button"
              onClick={() => setDropPinMode((v) => !v)}
              aria-pressed={dropPinMode}
              className={`button-xsm inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition-colors duration-300 ${
                dropPinMode
                  ? "bg-rose-500 text-black"
                  : "surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <PushPin className="h-3.5 w-3.5" />
              <span>{dropPinMode ? mt.dropPinActive : mt.dropPin}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFocusCoords(null);
                setRecenterNonce((n) => n + 1);
              }}
              className="surface-elevated button-xsm inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>{mt.recenter}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setViewMode((v) => (v === "map" ? "table" : "map"))
              }
              className="surface-elevated button-xsm inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-teal-400"
            >
              {viewMode === "map" ? (
                <>
                  <ListChecks className="h-3.5 w-3.5" />
                  <span>{mt.tableView}</span>
                </>
              ) : (
                <>
                  <MapTrifold className="h-3.5 w-3.5" />
                  <span>{mt.mapView}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Workspace Split: Animated Filters Sidebar + Centerpiece Map */}
        <div className="flex flex-col gap-6 lg:flex-row">
          <AnimatePresence initial={false}>
            {sidebarOpen && (
              <motion.aside
                key="map-filters-sidebar"
                initial={{ opacity: 0, width: 0, y: -6 }}
                animate={{ opacity: 1, width: "100%", y: 0 }}
                exit={{ opacity: 0, width: 0, y: -6 }}
                transition={{ duration: 0.32, ease: BASE_EASE }}
                className="surface-card shrink-0 space-y-4 overflow-hidden rounded-2xl p-5 lg:max-w-[300px]"
              >
                <div className="flex items-center justify-between">
                  <h3 className="title-4 uppercase tracking-wider text-amber-500">
                    {mt.filtersHeading}
                  </h3>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="caption-4 text-teal-400 hover:underline"
                  >
                    {mt.resetBtn}
                  </button>
                </div>

                {/* Keyword Search */}
                <div>
                  <input
                    type="search"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder={mt.searchPlaceholder}
                    aria-label={mt.searchPlaceholder}
                    className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                  />
                </div>

                {/* Support Need */}
                <div>
                  <label
                    htmlFor="map-support-need"
                    className="caption-3 mb-1 block text-amber-500"
                  >
                    {mt.supportNeed}
                  </label>
                  <select
                    id="map-support-need"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-[var(--text-primary)]"
                  >
                    <option value="all">{mt.allNeeds}</option>
                    {CATEGORY_KEYS.map((key) => (
                      <option key={key} value={key}>
                        {formatCategory(key)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Language Filter (Native Display) */}
                <div>
                  <label
                    htmlFor="map-language-filter"
                    className="caption-3 mb-1 block text-amber-500"
                  >
                    {mt.language}
                  </label>
                  <select
                    id="map-language-filter"
                    value={languageFilter}
                    onChange={(e) => setLanguageFilter(e.target.value)}
                    className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-[var(--text-primary)]"
                  >
                    <option value="all">{mt.anyLanguage}</option>
                    {LANGUAGE_LIST.map((item) => (
                      <option key={item.code} value={item.englishName}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Format */}
                <div>
                  <label
                    htmlFor="map-format-filter"
                    className="caption-3 mb-1 block text-amber-500"
                  >
                    {mt.format}
                  </label>
                  <select
                    id="map-format-filter"
                    value={formatFilter}
                    onChange={(e) =>
                      setFormatFilter(e.target.value as FormatFilter)
                    }
                    className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-[var(--text-primary)]"
                  >
                    <option value="all">{mt.fmtAll}</option>
                    <option value="in_person">{mt.fmtInPerson}</option>
                    <option value="online_hybrid">{mt.fmtOnline}</option>
                  </select>
                </div>

                {/* Organization Kind Filter (for External Directory) */}
                <div>
                  <label
                    htmlFor="map-ext-kind-filter"
                    className="caption-3 mb-1 block text-amber-500"
                  >
                    External organization type
                  </label>
                  <select
                    id="map-ext-kind-filter"
                    value={extKindFilter}
                    onChange={(e) => setExtKindFilter(e.target.value)}
                    className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-[var(--text-primary)]"
                  >
                    <option value="ALL">All external types</option>
                    <option value="ngo">NGO</option>
                    <option value="volunteering">Volunteering</option>
                    <option value="sports_club">Sports &amp; Fitness</option>
                    <option value="library">Library &amp; Reading</option>
                    <option value="senior_support">Senior Support</option>
                    <option value="civic_hub">Civic Hub</option>
                    <option value="community_directory">
                      Community Directory
                    </option>
                  </select>
                </div>

                {/* Sort By */}
                <div>
                  <label
                    htmlFor="map-sort-filter"
                    className="caption-3 mb-1 block text-amber-500"
                  >
                    {mt.sortBy}
                  </label>
                  <select
                    id="map-sort-filter"
                    value={sortFilter}
                    onChange={(e) =>
                      setSortFilter(e.target.value as SortFilter)
                    }
                    className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2 text-[var(--text-primary)]"
                  >
                    <option value="relevance">{mt.sortRelevance}</option>
                    <option value="gap">{mt.sortGap}</option>
                    <option value="active">{mt.sortActive}</option>
                  </select>
                </div>

                {/* Accessibility & High-Gap Pills */}
                <div className="space-y-2 pt-1">
                  <p className="caption-3 text-amber-500">{mt.accessibility}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {accPills.map((pill) => {
                      const on = accFilters.includes(pill.id);
                      return (
                        <button
                          key={pill.id}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggleAcc(pill.id)}
                          className={`caption-4 rounded-lg border px-2.5 py-1 transition-colors duration-200 ${
                            on
                              ? "border-teal-400 bg-teal-500/20 text-teal-300"
                              : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                          }`}
                        >
                          {pill.label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      aria-pressed={onlyHighGap}
                      onClick={() => setOnlyHighGap((v) => !v)}
                      className={`caption-4 rounded-lg border px-2.5 py-1 transition-colors duration-200 ${
                        onlyHighGap
                          ? "border-amber-400 bg-amber-500/20 text-amber-300"
                          : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                      }`}
                    >
                      {mt.highGapOnly}
                    </button>
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          {/* Right Main Area: Worldwide Search + Quick Jumps + Live Map / Table */}
          <div className="surface-card min-w-0 flex-1 space-y-4 rounded-2xl p-5">
            {/* Worldwide Google-Maps-Style City Search */}
            <form
              onSubmit={handleCitySearchSubmit}
              className="relative flex flex-wrap items-center gap-2"
              role="search"
            >
              <div className="relative flex min-w-[220px] flex-1 items-center">
                <MagnifyingGlass className="pointer-events-none absolute left-3 h-4 w-4 text-teal-400" />
                <input
                  type="search"
                  value={cityQuery}
                  onChange={(e) => setCityQuery(e.target.value)}
                  placeholder={mt.citySearchPlaceholder}
                  aria-label={mt.citySearchPlaceholder}
                  autoComplete="off"
                  className="body-6 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pl-9 pr-3 text-[var(--text-primary)]"
                />
              </div>
              <button
                type="submit"
                className="button-sm rounded-xl bg-teal-500 px-4 py-2 text-black transition-colors hover:bg-teal-400"
              >
                {mt.locateBtn}
              </button>

              {suggestions.length > 0 && (
                <ul
                  role="listbox"
                  aria-label="City suggestions"
                  className="surface-card absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-auto rounded-xl p-1 shadow-2xl"
                >
                  {suggestions.map((c) => (
                    <li key={c.key} role="option" aria-selected={false}>
                      <button
                        type="button"
                        onClick={() => handleSelectWorldCity(c)}
                        className="body-6 flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                      >
                        <span>
                          <strong>{c.name}</strong>
                          {c.country ? `, ${c.country}` : ""}
                        </span>
                        <span className="caption-5 text-[var(--text-secondary)]">
                          {c.region}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </form>

            {/* Quick-Jump City Pills */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setCityFilter("ALL");
                  if (activeWorldCity) {
                    setFocusCoords(activeWorldCity.coords);
                  } else {
                    setFocusCoords(null);
                    setRecenterNonce((n) => n + 1);
                  }
                }}
                className={`button-xsm rounded-lg px-3 py-1.5 transition-colors duration-300 ${
                  cityFilter === "ALL"
                    ? "bg-teal-500 text-black"
                    : "surface-elevated text-[var(--text-secondary)]"
                }`}
              >
                {activeWorldCity ? activeWorldCity.name : mt.allCities}
              </button>

              {activeWorldCity && (
                <button
                  type="button"
                  onClick={handleResetToBackendCities}
                  className="surface-elevated button-xsm rounded-lg px-3 py-1.5 text-amber-400 hover:text-amber-300"
                >
                  ↩ {mt.returnAllCities}
                </button>
              )}

              {!activeWorldCity &&
                cities.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setCityFilter(c);
                      const matched = searchWorldCities(c)[0];
                      if (matched) setFocusCoords(matched.coords);
                    }}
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

            {viewMode === "map" ? (
              <InclusionMapCanvas
                isLight={isLight}
                basemapStyle={basemapStyle}
                gaps={filteredGaps}
                communities={filteredCommunities}
                externalListings={filteredExternalListings}
                memberships={memberships}
                layerFilter={layerFilter}
                focusCoords={focusCoords}
                dropPinMode={dropPinMode}
                droppedPin={droppedPin}
                onDropPin={(coords) => {
                  setDroppedPin(coords);
                  setDropPinMode(false);
                  notify(
                    `Signal pin placed at ${coords[0].toFixed(
                      3
                    )}, ${coords[1].toFixed(3)}`,
                    "teal"
                  );
                }}
                recenterNonce={recenterNonce}
                joinLabel={mt.joinBtn}
                leaveLabel={mt.leaveBtn}
                onToggleJoin={handleToggleJoin}
              />
            ) : (
              <div className="space-y-6">
                <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
                  <table className="w-full text-left text-sm">
                    <thead className="surface-elevated text-xs uppercase text-[var(--text-secondary)]">
                      <tr>
                        <th className="px-4 py-3">{mt.thCity}</th>
                        <th className="px-4 py-3">{mt.thCategory}</th>
                        <th className="px-4 py-3">{mt.thDemand}</th>
                        <th className="px-4 py-3">{mt.thActive}</th>
                        <th className="px-4 py-3">{mt.thStatus}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {filteredGaps.map((g) => (
                        <tr key={`${g.city}-${g.category}`}>
                          <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                            {g.city}
                          </td>
                          <td className="px-4 py-3 text-[var(--text-secondary)]">
                            {formatCategory(g.category)}
                          </td>
                          <td className="px-4 py-3 font-mono text-[var(--text-primary)]">
                            {g.demand_band}
                          </td>
                          <td className="px-4 py-3 font-mono text-[var(--text-primary)]">
                            {g.active_communities_available}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`caption-3 ${
                                g.unmet_gap
                                  ? "text-amber-400"
                                  : "text-emerald-400"
                              }`}
                            >
                              {g.unmet_gap ? mt.statusUnmet : mt.statusCovered}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {filteredGaps.length === 0 && (
                        <tr>
                          <td
                            colSpan={5}
                            className="px-4 py-6 text-center text-[var(--text-secondary)]"
                          >
                            {mt.noMatches}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* External Public Directory Table */}
                {filteredExternalListings.length > 0 && (
                  <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
                    <div className="surface-elevated flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
                      <span className="caption-3 text-blue-400">
                        External Public Organizations (
                        {filteredExternalListings.length})
                      </span>
                      <span className="caption-5 text-[var(--text-secondary)]">
                        City-level markers are approximate unless exact
                        coordinates exist.
                      </span>
                    </div>
                    <table className="w-full text-left text-sm">
                      <thead className="surface-elevated text-xs uppercase text-[var(--text-secondary)]">
                        <tr>
                          <th className="px-4 py-3">Organization</th>
                          <th className="px-4 py-3">{mt.thCity}</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3">Verified Address</th>
                          <th className="px-4 py-3">Official Link</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]">
                        {filteredExternalListings.map((ext) => {
                          const targetUrl = ext.website || ext.source_url;
                          const label =
                            ext.organization_kind === "community_directory" ||
                            Boolean(ext.website?.includes("meetup.com"))
                              ? "Visit Source"
                              : "Visit Official Website";
                          return (
                            <tr key={ext.external_slug || ext.id}>
                              <td className="px-4 py-3 font-medium text-[var(--text-primary)]">
                                {ext.name}
                              </td>
                              <td className="px-4 py-3 text-[var(--text-secondary)]">
                                {ext.city || "—"}
                              </td>
                              <td className="px-4 py-3 capitalize">
                                <span
                                  className={`caption-4 ${
                                    ext.verification_status === "verified"
                                      ? "text-emerald-400"
                                      : "text-amber-400"
                                  }`}
                                >
                                  {ext.verification_status || "unverified"}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-[var(--text-secondary)]">
                                {ext.address ||
                                  "Approximate city-level only (street unavailable)"}
                              </td>
                              <td className="px-4 py-3">
                                {targetUrl ? (
                                  <a
                                    href={targetUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="caption-3 text-teal-400 hover:underline"
                                  >
                                    {label} &rarr;
                                  </a>
                                ) : (
                                  "—"
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Map Legend + Joined Strip */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="flex flex-wrap items-center gap-4">
                <span className="caption-4 inline-flex items-center gap-2 text-[var(--text-secondary)]">
                  <span className="h-3 w-3 rounded-full bg-emerald-500" />
                  {mt.legendJoined}
                </span>
                <span className="caption-4 inline-flex items-center gap-2 text-[var(--text-secondary)]">
                  <span className="h-3 w-3 rounded-full bg-teal-400" />
                  {mt.legendOpen}
                </span>
                <span className="caption-4 inline-flex items-center gap-2 text-[var(--text-secondary)]">
                  <span className="h-3 w-3 rounded-full bg-amber-400" />
                  {mt.legendHighGap}
                </span>
                <span className="caption-4 inline-flex items-center gap-2 text-[var(--text-secondary)]">
                  <span className="h-3 w-3 rounded-full bg-rose-500" />
                  {mt.legendVeryHighGap}
                </span>
                <span className="caption-4 inline-flex items-center gap-2 text-[var(--text-secondary)]">
                  <span className="h-3 w-3 rounded-full bg-blue-500" />
                  External Public Organization (approx. if no exact coords)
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
          </div>
        </div>
      </section>

      {/* Inclusion Map Gap Cards */}
      <section className="space-y-4">
        <h3 className="title-4 uppercase tracking-wider text-amber-500">
          {mt.gapsHeading}
        </h3>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredGaps.map((gap, i) => (
            <motion.article
              key={`${gap.city}-${gap.category}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.04, ease: BASE_EASE }}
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
                {formatCategory(gap.category)}
              </h4>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span
                  className={`caption-3 rounded-lg border bg-[var(--bg-elevated)] px-2.5 py-1 uppercase ${
                    DEMAND_BADGES[gap.demand_level]
                  }`}
                >
                  {gap.demand_level.replace("_", " ")}
                </span>
                <span className="caption-3 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 font-mono text-[var(--text-primary)]">
                  {gap.demand_band}
                </span>
              </div>

              <div className="surface-elevated mt-4 flex items-center justify-between rounded-xl px-3 py-2">
                <span className="caption-4 inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <Buildings className="h-4 w-4" />
                  {mt.thActive}:{" "}
                  <strong className="text-[var(--text-primary)]">
                    {gap.active_communities_available}
                  </strong>
                </span>
                {gap.unmet_gap ? (
                  <span className="caption-3 inline-flex items-center gap-1 text-amber-400">
                    <Warning className="h-4 w-4" /> {mt.statusUnmet}
                  </span>
                ) : (
                  <span className="caption-3 text-emerald-400">
                    {mt.statusCovered}
                  </span>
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
            {mt.radarHeading}
          </h3>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {baseOpportunities.map((opp, idx) => (
            <motion.article
              key={`${opp.city}-${opp.suggested_community_name}`}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: idx * 0.05, ease: BASE_EASE }}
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
                    {mt.thDemand}: <strong>{opp.demand_band}</strong>
                  </span>
                  <span className="caption-4 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-[var(--text-primary)]">
                    {mt.thActive}: <strong>{opp.active_communities_count}</strong>
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openLaunchModal(opp)}
                className="button-md mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-3 py-2 text-black transition-transform duration-300 hover:bg-emerald-400 active:scale-[0.98]"
              >
                <PlusCircle className="h-4 w-4" weight="bold" />
                <span>{mt.launchBtn}</span>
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
                <span>{mt.launchBtn}</span>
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
                    {mt.thCategory}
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
                    {mt.thCity}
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
                  {creating ? "Creating..." : mt.launchBtn}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
