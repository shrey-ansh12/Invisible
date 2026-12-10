"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Calendar,
  CalendarCheck,
  CalendarPlus,
  CaretDown,
  Check,
  CheckCircle,
  Handshake,
  MagnifyingGlass,
  MapPin,
  Plus,
  ShieldCheck,
  ShieldWarning,
  Sparkle,
  UserCheck,
  X,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { invisibleApi } from "@/lib/api";
import { DayOption, EventRecommendation, ProfileResponse, TimeSlotOption } from "@/lib/types";

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const DAY_OPTIONS: { id: DayOption; label: string }[] = [
  { id: "mon", label: "Mon" },
  { id: "tue", label: "Tue" },
  { id: "wed", label: "Wed" },
  { id: "thu", label: "Thu" },
  { id: "fri", label: "Fri" },
  { id: "sat", label: "Sat" },
  { id: "sun", label: "Sun" },
  { id: "weekdays", label: "Weekdays" },
  { id: "weekends", label: "Weekends" },
];

const SLOT_OPTIONS: { id: TimeSlotOption; label: string }[] = [
  { id: "morning", label: "Morning" },
  { id: "afternoon", label: "Afternoon" },
  { id: "evening", label: "Evening" },
  { id: "flexible", label: "Flexible" },
];

const PREDEFINED_INTERESTS: string[] = [
  "Sports",
  "Cricket",
  "Football",
  "Badminton",
  "Fitness",
  "Gym",
  "Reading",
  "Book Clubs",
  "Study Buddy",
  "Coding",
  "Programming",
  "Technology",
  "Artificial Intelligence",
  "Music",
  "Dance",
  "Art",
  "Photography",
  "Gaming",
  "Volunteering",
  "Social Activities",
  "Entrepreneurship",
  "Language Learning",
  "Travelling",
  "Mental Wellness",
  "Community Service",
];

function parseInterestsList(raw?: string | null): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

function InterestMultiSelect({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [open]);

  const selectedKeys = new Set(selected.map((s) => s.toLowerCase()));
  const trimmedSearch = search.trim();
  const normalizedSearch = trimmedSearch.toLowerCase();

  const filteredOptions = PREDEFINED_INTERESTS.filter((item) =>
    item.toLowerCase().includes(normalizedSearch)
  );

  const exactPredefinedMatch = PREDEFINED_INTERESTS.some(
    (item) => item.toLowerCase() === normalizedSearch
  );
  const alreadySelected = selectedKeys.has(normalizedSearch);
  const canAddCustom =
    trimmedSearch.length > 0 && !exactPredefinedMatch && !alreadySelected;

  const toggleInterest = (interest: string) => {
    const key = interest.toLowerCase();
    if (selectedKeys.has(key)) {
      onChange(selected.filter((item) => item.toLowerCase() !== key));
    } else {
      onChange([...selected, interest]);
    }
  };

  const addCustomInterest = () => {
    if (!canAddCustom) return;
    onChange([...selected, trimmedSearch]);
    setSearch("");
  };

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor="interest-search-input"
        className="caption-4 mb-1.5 block text-[var(--text-secondary)]"
      >
        Interests
      </label>

      {/* Selected Interest Chips */}
      {selected.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-1.5">
          {selected.map((item) => (
            <span
              key={item}
              className="caption-4 inline-flex items-center gap-1 rounded-full border border-teal-500/30 bg-teal-500/15 px-2.5 py-1 text-teal-400"
            >
              <span>{item}</span>
              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() => toggleInterest(item)}
                className="rounded-full p-0.5 transition-colors hover:bg-teal-500/20"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Searchable Dropdown Trigger */}
      <div className="relative flex items-center">
        <MagnifyingGlass className="pointer-events-none absolute left-3 h-4 w-4 text-[var(--text-secondary)]" />
        <input
          id="interest-search-input"
          type="text"
          value={search}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setSearch(e.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
            } else if (e.key === "Enter" && canAddCustom) {
              e.preventDefault();
              addCustomInterest();
            }
          }}
          placeholder="Search or add interests (e.g. Cricket, Coding, Study Buddy)"
          aria-expanded={open}
          aria-controls="interest-dropdown-listbox"
          role="combobox"
          className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] py-2 pl-9 pr-9 text-[var(--text-primary)]"
        />
        <button
          type="button"
          aria-label="Toggle interests dropdown"
          onClick={() => setOpen((prev) => !prev)}
          className="absolute right-2.5 rounded p-0.5 text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
        >
          <CaretDown
            className={`h-4 w-4 transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {/* Dropdown Listbox */}
      {open && (
        <div
          id="interest-dropdown-listbox"
          role="listbox"
          aria-multiselectable="true"
          className="absolute z-30 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-1.5 shadow-lg"
        >
          {canAddCustom && (
            <button
              type="button"
              onClick={addCustomInterest}
              className="body-6 mb-1 flex w-full items-center gap-2 rounded-lg bg-teal-500/15 px-3 py-2 text-left text-teal-400 transition-colors hover:bg-teal-500/20"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Add &ldquo;{trimmedSearch}&rdquo;</span>
            </button>
          )}

          {filteredOptions.length > 0 ? (
            filteredOptions.map((item) => {
              const isSelected = selectedKeys.has(item.toLowerCase());
              return (
                <button
                  key={item}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => toggleInterest(item)}
                  className={`body-6 flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors ${
                    isSelected
                      ? "bg-teal-500/15 text-teal-400"
                      : "text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                  }`}
                >
                  <span>{item}</span>
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-teal-400" />}
                </button>
              );
            })
          ) : (
            !canAddCustom && (
              <p className="caption-5 px-3 py-2 text-[var(--text-secondary)]">
                No matching interests found.
              </p>
            )
          )}
        </div>
      )}
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (score / 100) * circumference;

  return (
    <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
        <circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          className="text-[var(--bg-elevated)]"
        />
        <motion.circle
          cx="32"
          cy="32"
          r={radius}
          fill="none"
          stroke="var(--accent-teal)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.8, ease: BASE_EASE }}
        />
      </svg>
      <span className="body-4 absolute font-mono text-[var(--text-primary)]">
        {score}
      </span>
    </div>
  );
}

function MatchingProfileForm({
  profile,
  onSaved,
  notify,
}: {
  profile: ProfileResponse | null;
  onSaved: () => Promise<void>;
  notify: (title: string, tone?: "teal" | "emerald" | "amber" | "coral") => void;
}) {
  const [displayName, setDisplayName] = useState(profile?.display_name || "");
  const [city, setCity] = useState(profile?.city || "");
  const [selectedInterests, setSelectedInterests] = useState<string[]>(() =>
    parseInterestsList(profile?.interests)
  );
  const [days, setDays] = useState<DayOption[]>(profile?.availability?.days || []);
  const [slots, setSlots] = useState<TimeSlotOption[]>(
    profile?.availability?.time_slots || []
  );
  const [saving, setSaving] = useState(false);

  const toggleDay = (d: DayOption) => {
    setDays((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );
  };

  const toggleSlot = (s: TimeSlotOption) => {
    setSlots((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await invisibleApi.updateProfile({
        display_name: displayName || null,
        city: city || null,
        interests:
          selectedInterests.length > 0 ? selectedInterests.join(", ") : null,
        availability: { days, time_slots: slots },
      });
      await onSaved();
      notify("Profile and availability saved. Matches recalculated.", "teal");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to save profile.",
        "coral"
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSaveProfile}
      className="surface-card rounded-2xl p-6 lg:col-span-5"
    >
      <div className="caption-3 flex items-center gap-2 text-teal-400">
        <CalendarCheck className="h-4 w-4" weight="duotone" />
        <span>Explicit matching inputs</span>
      </div>
      <h2 className="heading-6 mt-2 text-[var(--text-primary)]">
        Interests and availability
      </h2>
      <p className="caption-5 mt-1 text-[var(--text-secondary)]">
        Zero hidden tracking. Enter natural needs or topics—recommendations
        translate everyday phrasing deterministically and explain every match.
      </p>

      <div className="mt-6 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="caption-4 mb-1 block text-[var(--text-secondary)]">
              Display name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Aarav"
              className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="caption-4 mb-1 block text-[var(--text-secondary)]">
              City
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Munich"
              className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
            />
          </div>
        </div>

        <InterestMultiSelect
          selected={selectedInterests}
          onChange={setSelectedInterests}
        />

        <div>
          <span className="caption-4 mb-2 block text-[var(--text-secondary)]">
            Preferred days
          </span>
          <div className="flex flex-wrap gap-2">
            {DAY_OPTIONS.map((d) => {
              const active = days.includes(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => toggleDay(d.id)}
                  className={`button-xsm rounded-lg px-2.5 py-1.5 transition-colors duration-300 ${
                    active
                      ? "bg-teal-500 text-black"
                      : "surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <span className="caption-4 mb-2 block text-[var(--text-secondary)]">
            Preferred time slots
          </span>
          <div className="flex flex-wrap gap-2">
            {SLOT_OPTIONS.map((s) => {
              const active = slots.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleSlot(s.id)}
                  className={`button-xsm rounded-lg px-3 py-1.5 transition-colors duration-300 ${
                    active
                      ? "bg-indigo-500 text-white"
                      : "surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="button-md w-full rounded-lg bg-teal-500 px-3 py-2 text-black transition-transform duration-300 hover:bg-teal-400 active:scale-[0.98] disabled:opacity-50"
        >
          {saving ? "Recalculating matches..." : "Save and refresh matches"}
        </button>
      </div>
    </form>
  );
}

export function ExplainableMatching() {
  const {
    profile,
    matches,
    memberships,
    setActiveTab,
    refreshAll,
    notify,
    openCalendar,
  } = useApp();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [busyEventId, setBusyEventId] = useState<number | null>(null);

  const activeCommunityIds = new Set(memberships.map((m) => m.community_id));

  const handleEnableConsent = async () => {
    try {
      await invisibleApi.updateConsents({ interest_matching: true });
      await refreshAll();
      notify("Interest matching consent enabled.", "emerald");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to update consent.",
        "coral"
      );
    }
  };

  const handleJoinOrLeave = async (communityId: number, joined: boolean) => {
    setBusyId(communityId);
    try {
      if (joined) {
        await invisibleApi.leaveCommunity(communityId);
        notify("Left community. Membership history preserved.", "amber");
      } else {
        await invisibleApi.joinCommunity(communityId);
        notify("Joined community.", "emerald");
      }
      await refreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Action failed.", "coral");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleRecommendedEvent = async (ev: EventRecommendation) => {
    setBusyEventId(ev.event_id);
    try {
      if (ev.is_joined) {
        await invisibleApi.leaveCharityEvent(ev.event_id);
        notify("Updated volunteering commitment.", "amber");
      } else {
        await invisibleApi.joinCharityEvent(ev.event_id);
        notify("Joined volunteering event! Download the calendar file when ready.", "emerald");
      }
      await refreshAll();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Could not update event participation.",
        "coral"
      );
    } finally {
      setBusyEventId(null);
    }
  };

  const handleOpenRecommendedCalendar = (ev: EventRecommendation) => {
    openCalendar({
      id: ev.event_id,
      title: ev.title,
      description: ev.description,
      event_date: ev.event_date,
      event_time: ev.event_time,
      location: ev.location,
      cause: ev.cause,
      event_type: ev.event_type,
      partner_ngo_name: ev.partner_ngo_name,
    });
  };

  const profileFormKey = `${profile?.id ?? "none"}-${profile?.interests ?? ""}-${profile?.city ?? ""}`;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <MatchingProfileForm
        key={profileFormKey}
        profile={profile}
        onSaved={refreshAll}
        notify={notify}
      />

      {/* Right: Consent-Gated Explainable Recommendations */}
      <div className="space-y-4 lg:col-span-7">
        <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-6">
          <div>
            <div className="caption-3 flex items-center gap-2 text-indigo-400">
              <Sparkle className="h-4 w-4" weight="duotone" />
              <span>Explainable 0–100 matching (no black box)</span>
            </div>
            <p className="caption-5 mt-1 text-[var(--text-secondary)]">
              {matches?.message}
            </p>
          </div>
          <span
            className={`caption-3 inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 ${
              matches?.matching_enabled ? "text-emerald-400" : "text-amber-400"
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            {matches?.matching_enabled ? "Consent granted" : "Consent paused"}
          </span>
        </div>

        {!matches?.matching_enabled ? (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: BASE_EASE }}
            className="surface-card rounded-2xl border-amber-500/40 p-8 text-center"
          >
            <div className="surface-elevated mx-auto flex h-12 w-12 items-center justify-center rounded-xl text-amber-400">
              <ShieldWarning className="h-6 w-6" weight="duotone" />
            </div>
            <h3 className="title-1 mt-4 text-[var(--text-primary)]">
              Matching is paused by your privacy preference
            </h3>
            <p className="body-6 mx-auto mt-2 max-w-md text-[var(--text-secondary)]">
              INVISIBLE never runs background matching without explicit opt in.
              Grant optional interest matching consent when ready.
            </p>
            <button
              type="button"
              onClick={handleEnableConsent}
              className="button-md mt-6 inline-flex items-center gap-2 rounded-lg bg-teal-500 px-3 py-2 text-black"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Enable explainable matching</span>
            </button>
          </motion.div>
        ) : matches.recommendations.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center">
            <h3 className="title-2 text-[var(--text-primary)]">
              No community matches yet
            </h3>
            <p className="body-6 mt-2 text-[var(--text-secondary)]">
              Add interests or a city on the left to compute deterministic
              recommendations.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {matches.recommendations.map((rec, idx) => {
              const isJoined = activeCommunityIds.has(rec.community_id);
              return (
                <motion.article
                  key={rec.community_id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: idx * 0.05, ease: BASE_EASE }}
                  className="surface-card rounded-2xl p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-4">
                      <ScoreRing score={rec.relevance_score} />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="title-3 text-[var(--text-primary)]">
                            {rec.name}
                          </h3>
                          {rec.category && (
                            <span className="caption-4 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-0.5 text-indigo-400">
                              {rec.category}
                            </span>
                          )}
                        </div>
                        {rec.city && (
                          <p className="caption-5 mt-1 flex items-center gap-1 text-[var(--text-secondary)]">
                            <MapPin className="h-3.5 w-3.5 text-teal-400" />
                            <span>{rec.city}</span>
                          </p>
                        )}
                        <p className="body-6 mt-2 text-[var(--text-secondary)]">
                          {rec.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === rec.community_id}
                      onClick={() =>
                        handleJoinOrLeave(rec.community_id, isJoined)
                      }
                      className={`button-sm shrink-0 rounded-lg px-3 py-2 transition-colors duration-300 active:scale-[0.98] ${
                        isJoined
                          ? "surface-elevated text-emerald-400 hover:text-rose-400"
                          : "bg-teal-500 text-black hover:bg-teal-400"
                      }`}
                    >
                      {busyId === rec.community_id ? (
                        "Updating..."
                      ) : isJoined ? (
                        <span className="inline-flex items-center gap-1.5">
                          <UserCheck className="h-4 w-4" />
                          Joined (leave)
                        </span>
                      ) : (
                        "Join community"
                      )}
                    </button>
                  </div>

                  {/* Why this matched */}
                  <div className="surface-elevated mt-4 rounded-xl p-3">
                    <span className="caption-4 text-[var(--text-secondary)]">
                      Why this matched:
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {rec.match_reasons.map((reason) => (
                        <span
                          key={reason}
                          className="caption-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-muted)] px-2.5 py-1 text-[var(--text-primary)]"
                        >
                          <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
                          {reason}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        {/* Upcoming Charity & Volunteering Events Matched to Your Interests */}
        {matches?.matching_enabled &&
          (matches.recommended_events?.length ?? 0) > 0 && (
            <div className="space-y-4 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="caption-3 flex items-center gap-2 text-emerald-400">
                  <Handshake className="h-4 w-4" weight="duotone" />
                  <span>
                    Upcoming charity &amp; volunteering opportunities (
                    {matches.recommended_events?.length})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab("charity")}
                  className="caption-4 text-teal-400 hover:underline"
                >
                  Browse all events &rarr;
                </button>
              </div>

              {matches.recommended_events?.map((ev, idx) => (
                <motion.article
                  key={ev.event_id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: idx * 0.04,
                    ease: BASE_EASE,
                  }}
                  className="surface-card rounded-2xl p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-4">
                      <ScoreRing score={ev.relevance_score} />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="title-3 text-[var(--text-primary)]">
                            {ev.title}
                          </h3>
                          <span className="caption-4 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-0.5 text-emerald-400">
                            {ev.event_type}
                          </span>
                        </div>
                        <p className="caption-5 mt-1 flex flex-wrap items-center gap-3 text-[var(--text-secondary)]">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-teal-400" />
                            {ev.event_date} · {ev.event_time}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                            {ev.location}
                          </span>
                        </p>
                        {ev.description && (
                          <p className="body-6 mt-2 text-[var(--text-secondary)]">
                            {ev.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                      <button
                        type="button"
                        disabled={busyEventId === ev.event_id}
                        onClick={() => handleToggleRecommendedEvent(ev)}
                        className={`button-sm rounded-lg px-3 py-2 transition-colors duration-300 ${
                          ev.is_joined
                            ? "surface-elevated text-emerald-400"
                            : "bg-teal-500 text-black hover:bg-teal-400"
                        }`}
                      >
                        {busyEventId === ev.event_id
                          ? "Updating..."
                          : ev.is_joined
                          ? "Joined (leave)"
                          : "Join / Volunteer"}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenRecommendedCalendar(ev)}
                        className="button-xsm surface-elevated inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[var(--text-secondary)] hover:text-teal-400"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        <span>Calendar</span>
                      </button>
                    </div>
                  </div>

                  <div className="surface-elevated mt-4 rounded-xl p-3">
                    <span className="caption-4 text-[var(--text-secondary)]">
                      Why this event fits:
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {ev.match_reasons.map((reason) => (
                        <span
                          key={reason}
                          className="caption-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-muted)] px-2.5 py-1 text-[var(--text-primary)]"
                        >
                          <CheckCircle className="h-3.5 w-3.5 text-emerald-400" />
                          {reason}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
      </div>
    </div>
  );
}
