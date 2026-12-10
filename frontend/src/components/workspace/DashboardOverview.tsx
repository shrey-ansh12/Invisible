"use client";

import { useState } from "react";
import {
  ArrowRight,
  Calendar,
  CalendarPlus,
  Check,
  CheckCircle,
  LockKey,
  MapPin,
  Plus,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { TypewriterText } from "@/components/ui/TypewriterText";
import { invisibleApi } from "@/lib/api";
import { downloadEventIcs } from "@/lib/calendar";

export function DashboardOverview() {
  const {
    user,
    profile,
    perspective,
    setActiveTab,
    memberships,
    matches,
    checkins,
    supportRequests,
    connectionGaps,
    opportunityRadar,
    impactSummary,
    participations,
    charityEvents,
    consents,
    refreshAll,
    notify,
  } = useApp();

  const [busyId, setBusyId] = useState<number | null>(null);
  const [launchingOpp, setLaunchingOpp] = useState<string | null>(null);
  const [quickNeed, setQuickNeed] = useState("");
  const [submittingNeed, setSubmittingNeed] = useState(false);

  const matchingGranted =
    consents?.consents.find((c) => c.category === "interest_matching")
      ?.granted ?? false;
  const activeCommunityIds = new Set(memberships.map((m) => m.community_id));
  const pendingAttendance = participations.filter((p) => !p.user_confirmed);
  const pendingFulfillments = supportRequests.filter(
    (r) =>
      r.status === "fulfilled_pending_confirmation" ||
      (Boolean(r.fulfillment_note) && !r.user_confirmed_fulfillment)
  );

  const handleJoinToggle = async (communityId: number, joined: boolean) => {
    setBusyId(communityId);
    try {
      if (joined) {
        await invisibleApi.leaveCommunity(communityId);
        notify("Left community.", "amber");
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

  const handleConfirmAttendance = async (id: number) => {
    setBusyId(id);
    try {
      await invisibleApi.confirmParticipation(id);
      await refreshAll();
      notify("Attendance confirmed.", "emerald");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Could not confirm attendance.",
        "coral"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickLaunch = async (
    name: string,
    category: string,
    city: string,
    description: string
  ) => {
    setLaunchingOpp(name);
    try {
      await invisibleApi.createCommunity({
        name,
        category,
        city,
        description,
        availability: { days: ["tue", "thu"], time_slots: ["evening"] },
      });
      await refreshAll();
      notify(`Created '${name}' in ${city}.`, "emerald");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Could not create community.",
        "coral"
      );
    } finally {
      setLaunchingOpp(null);
    }
  };

  // ===========================================================================
  // ORGANIZER CONSOLE VIEW (Operations & K-Anonymous City Intelligence)
  // ===========================================================================
  if (perspective === "organizer") {
    const unmetCount =
      connectionGaps?.gaps.filter((g) => g.unmet_gap).length ?? 0;

    return (
      <div className="space-y-8">
        {/* Clean Operations Header */}
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="caption-4 text-[var(--text-secondary)]">
              Organizer operations · Privacy threshold k &gt;=
              {" "}
              {connectionGaps?.min_cohort_threshold ?? 5}
            </p>
            <h1 className="heading-4 mt-1 text-[var(--text-primary)]">
              <TypewriterText
                phrases={["Community Inclusion Console"]}
                loop={false}
                typingSpeedMs={32}
                hideCursorOnDone={true}
              />
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab("radar")}
            className="button-sm inline-flex w-fit items-center gap-2 rounded-lg bg-emerald-500 px-3 py-2 text-black transition-transform duration-200 hover:bg-emerald-400 active:scale-[0.98]"
          >
            <span>Open inclusion map</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </header>

        {/* Unified Horizontal Metric Bar (no 4 separate floaty icon boxes) */}
        <section
          aria-label="Key organizer metrics"
          className="surface-card grid grid-cols-2 divide-y divide-[var(--border-subtle)] rounded-xl sm:grid-cols-4 sm:divide-x sm:divide-y-0"
        >
          {[
            {
              label: "Active accounts",
              value: impactSummary?.signups.active_registered_users ?? 0,
            },
            {
              label: "Unmet city gaps",
              value: unmetCount,
            },
            {
              label: "Suppressed cohorts",
              value: connectionGaps?.suppressed_cohorts_count ?? 0,
            },
            {
              label: "Confirmed attendances",
              value:
                impactSummary?.participation.confirmed_participations ?? 0,
            },
          ].map((stat) => (
            <div key={stat.label} className="p-5">
              <p className="caption-5 text-[var(--text-secondary)]">
                {stat.label}
              </p>
              <p className="heading-4 mt-1 font-mono tabular-nums text-[var(--text-primary)]">
                {stat.value}
              </p>
            </div>
          ))}
        </section>

        {/* Priority Opportunity Radar Table */}
        <section className="surface-card overflow-hidden rounded-xl">
          <div className="flex items-center justify-between px-6 py-4">
            <div>
              <h2 className="title-3 text-[var(--text-primary)]">
                Priority opportunity radar
              </h2>
              <p className="caption-5 mt-0.5 text-[var(--text-secondary)]">
                Underserved city and category cohorts ready for a new local
                group
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("radar")}
              className="caption-3 text-emerald-400 hover:underline"
            >
              View map
            </button>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
            {(opportunityRadar?.opportunities || []).map((opp) => (
              <div
                key={`${opp.city}-${opp.suggested_community_name}`}
                className="flex flex-col justify-between gap-4 px-6 py-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="body-4 text-[var(--text-primary)]">
                      {opp.suggested_community_name}
                    </span>
                    <span className="caption-5 text-[var(--text-secondary)]">
                      · {opp.city}
                    </span>
                  </div>
                  <p className="caption-5 mt-1 text-[var(--text-secondary)]">
                    {opp.category} · {opp.demand_band} ·{" "}
                    {opp.active_communities_count} active groups
                  </p>
                </div>

                <button
                  type="button"
                  disabled={launchingOpp === opp.suggested_community_name}
                  onClick={() =>
                    handleQuickLaunch(
                      opp.suggested_community_name,
                      opp.category,
                      opp.city,
                      opp.action_recommendation
                    )
                  }
                  className="button-xsm surface-elevated inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[var(--text-primary)] transition-colors duration-200 hover:bg-[var(--bg-muted)]"
                >
                  <Plus className="h-3.5 w-3.5 text-emerald-400" />
                  <span>
                    {launchingOpp === opp.suggested_community_name
                      ? "Creating..."
                      : "Launch group"}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Funnel Conversion Row */}
        {impactSummary && (
          <section className="surface-card rounded-xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="title-3 text-[var(--text-primary)]">
                Connection funnel snapshot
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab("impact")}
                className="caption-3 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Full breakdown
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
              {[
                {
                  step: "Signups",
                  n: impactSummary.signups.active_registered_users,
                },
                {
                  step: "Memberships",
                  n: impactSummary.memberships.active_memberships,
                },
                {
                  step: "Matches",
                  n: impactSummary.matches.unique_user_community_matches,
                },
                {
                  step: "Attended",
                  n: impactSummary.participation.confirmed_participations,
                },
                {
                  step: "Fulfilled",
                  n: impactSummary.fulfilled_requests
                    .confirmed_fulfilled_requests,
                },
              ].map((item) => (
                <div key={item.step} className="surface-elevated rounded-lg p-3">
                  <p className="caption-5 text-[var(--text-secondary)]">
                    {item.step}
                  </p>
                  <p className="title-1 mt-1 font-mono tabular-nums text-[var(--text-primary)]">
                    {item.n}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  // ===========================================================================
  // INDIVIDUAL SANCTUARY VIEW ("Your Next Offline Step" & Calm Exit)
  // ===========================================================================
  const topRecommendations = (matches?.recommendations || []).slice(0, 3);
  const topEventRecommendations = (matches?.recommended_events || []).slice(0, 2);
  const latestCheckin = checkins[0];
  const upcomingJoinedEvents = charityEvents
    .filter((ev) => ev.status === "upcoming" && ev.is_joined)
    .sort((a, b) => a.event_date.localeCompare(b.event_date));
  const nextOfflineEvent = upcomingJoinedEvents[0] || null;
  const confirmedParticipations = participations.filter((p) => p.user_confirmed);

  const handleStartFromNeed = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickNeed.trim();
    if (!cleaned) return;
    setSubmittingNeed(true);
    try {
      const mergedInterests = profile?.interests
        ? `${cleaned}, ${profile.interests}`
        : cleaned;
      await invisibleApi.updateProfile({ interests: mergedInterests });
      await invisibleApi.createCheckin({
        interests: cleaned,
        connection_need: cleaned,
        is_private: true,
      });
      setQuickNeed("");
      await refreshAll();
      notify("Need saved privately. Matches updated from your need.", "teal");
      setActiveTab("matching");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Could not save need.", "coral");
    } finally {
      setSubmittingNeed(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Clean Personal Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="caption-4 text-[var(--text-secondary)]">
            {profile?.city || "City not set"} ·{" "}
            {matchingGranted ? "Matching enabled" : "Matching paused"} ·{" "}
            {memberships.length} joined
          </p>
          <h1 className="heading-4 mt-1 text-[var(--text-primary)]">
            <TypewriterText
              phrases={[
                `Welcome back, ${profile?.display_name || user?.username}`,
              ]}
              loop={false}
              typingSpeedMs={32}
              hideCursorOnDone={true}
            />
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab("checkin")}
          className="button-sm inline-flex w-fit items-center gap-2 rounded-lg bg-teal-500 px-3 py-2 text-black transition-transform duration-200 hover:bg-teal-400 active:scale-[0.98]"
        >
          <span>New private check in</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </header>

      {/* Your Next Offline Step + Calm Exit Experience */}
      <section
        aria-label="Your next offline step"
        className="surface-card rounded-2xl border border-teal-500/30 p-6 sm:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <span className="caption-3 inline-flex items-center gap-1.5 text-teal-400">
              <Calendar className="h-4 w-4" weight="duotone" />
              <span>Your Next Offline Step</span>
            </span>

            {nextOfflineEvent ? (
              <>
                <h2 className="heading-5 mt-1.5 text-[var(--text-primary)]">
                  {nextOfflineEvent.title}
                </h2>
                <p className="caption-4 mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-teal-400" />
                    {nextOfflineEvent.event_date} · {nextOfflineEvent.event_time}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                    {nextOfflineEvent.location}
                  </span>
                </p>
                <p className="body-6 mt-3 text-[var(--text-secondary)]">
                  Calm exit ready: your in-person plan is set
                  {nextOfflineEvent.partner_ngo_name
                    ? ` with ${nextOfflineEvent.partner_ngo_name}`
                    : ""}
                  . Save it to your calendar and step away from the screen until
                  you meet in person.
                </p>
              </>
            ) : (
              <>
                <h2 className="heading-5 mt-1.5 text-[var(--text-primary)]">
                  Ready whenever you want to take one small real-world step
                </h2>
                <p className="body-6 mt-2 text-[var(--text-secondary)]">
                  INVISIBLE is designed so you do not need to stay online. Pick
                  one community below or join an upcoming neighborhood event, put
                  it on your calendar, and close the tab.
                </p>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {nextOfflineEvent ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    downloadEventIcs(nextOfflineEvent);
                    notify("Downloaded calendar file (.ics).", "teal");
                  }}
                  className="button-sm inline-flex items-center gap-2 rounded-lg bg-teal-500 px-3.5 py-2 text-black transition-colors hover:bg-teal-400"
                >
                  <CalendarPlus className="h-4 w-4" />
                  <span>Add to calendar (.ics)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("charity")}
                  className="button-sm surface-elevated rounded-lg px-3 py-2 text-[var(--text-primary)] hover:text-teal-400"
                >
                  View event details
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setActiveTab("charity")}
                  className="button-sm inline-flex items-center gap-2 rounded-lg bg-teal-500 px-3.5 py-2 text-black transition-colors hover:bg-teal-400"
                >
                  <span>Browse upcoming events</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("hub")}
                  className="button-sm surface-elevated rounded-lg px-3 py-2 text-[var(--text-primary)] hover:text-teal-400"
                >
                  Browse communities
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Need-First Bar ("Start from the need, not the group") */}
      <form
        onSubmit={handleStartFromNeed}
        className="surface-card flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center"
      >
        <input
          type="text"
          value={quickNeed}
          onChange={(e) => setQuickNeed(e.target.value)}
          placeholder="Start from your real-world need (for example: just moved, practicing German, weekend walk)..."
          className="body-6 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
        />
        <button
          type="submit"
          disabled={submittingNeed || !quickNeed.trim()}
          className="button-sm shrink-0 rounded-lg bg-teal-500 px-3 py-2 text-black transition-colors duration-200 hover:bg-teal-400 disabled:opacity-40"
        >
          {submittingNeed ? "Matching..." : "Find right community"}
        </button>
      </form>

      {/* Asymmetric Personal Workspace */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left (7 cols): Recommended Circles List */}
        <section className="surface-card overflow-hidden rounded-xl lg:col-span-7">
          <div className="flex items-center justify-between px-6 py-4">
            <div>
              <h2 className="title-3 text-[var(--text-primary)]">
                Recommended circles for you
              </h2>
              <p className="caption-5 mt-0.5 text-[var(--text-secondary)]">
                Ranked from your stated interests and weekly schedule
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab("matching")}
              className="caption-3 text-teal-400 hover:underline"
            >
              Tune preferences
            </button>
          </div>

          {!matches?.matching_enabled ? (
            <div className="border-t border-[var(--border-subtle)] px-6 py-8">
              <p className="body-6 text-[var(--text-secondary)]">
                Smart matching is turned off in your Privacy Vault. Enable it
                anytime to see tailored local groups.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab("privacy")}
                className="button-sm surface-elevated mt-4 rounded-lg px-3 py-2 text-[var(--text-primary)]"
              >
                Review privacy settings
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] border-t border-[var(--border-subtle)]">
              {topRecommendations.map((rec) => {
                const isJoined = activeCommunityIds.has(rec.community_id);
                return (
                  <div
                    key={rec.community_id}
                    className="flex flex-col justify-between gap-4 px-6 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2.5">
                        <span className="caption-3 font-mono tabular-nums text-teal-400">
                          {rec.relevance_score}
                        </span>
                        <h3 className="body-4 truncate text-[var(--text-primary)]">
                          {rec.name}
                        </h3>
                      </div>
                      <p className="caption-5 mt-1 text-[var(--text-secondary)]">
                        {rec.match_reasons.join(" · ")}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === rec.community_id}
                      onClick={() =>
                        handleJoinToggle(rec.community_id, isJoined)
                      }
                      className={`button-xsm inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 transition-colors duration-200 ${
                        isJoined
                          ? "surface-elevated text-emerald-400"
                          : "bg-teal-500 text-black hover:bg-teal-400"
                      }`}
                    >
                      {isJoined && <Check className="h-3.5 w-3.5" />}
                      <span>
                        {busyId === rec.community_id
                          ? "..."
                          : isJoined
                          ? "Joined"
                          : "Join"}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right (5 cols): Personal Action Queue & Latest Check-in */}
        <div className="space-y-6 lg:col-span-5">
          {/* Action Queue */}
          <section className="surface-card rounded-xl p-6">
            <h2 className="title-3 text-[var(--text-primary)]">
              Needs your confirmation
            </h2>

            {pendingAttendance.length === 0 &&
            pendingFulfillments.length === 0 ? (
              <p className="body-6 mt-3 text-[var(--text-secondary)]">
                Nothing awaiting confirmation right now.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {pendingAttendance.map((p) => (
                  <div key={p.id} className="surface-elevated rounded-lg p-3.5">
                    <p className="body-5 text-[var(--text-primary)]">
                      {p.activity_title}
                    </p>
                    <p className="caption-5 mt-0.5 text-[var(--text-secondary)]">
                      {p.activity_date} · Attendance recorded by organizer
                    </p>
                    <button
                      type="button"
                      disabled={busyId === p.id}
                      onClick={() => handleConfirmAttendance(p.id)}
                      className="button-xsm mt-3 rounded-lg bg-emerald-500 px-3 py-1.5 text-black"
                    >
                      {busyId === p.id
                        ? "Confirming..."
                        : "Confirm I attended"}
                    </button>
                  </div>
                ))}

                {pendingFulfillments.map((req) => (
                  <div
                    key={req.id}
                    className="surface-elevated rounded-lg p-3.5"
                  >
                    <p className="body-5 text-[var(--text-primary)]">
                      {req.category || "Support request"}
                    </p>
                    <p className="caption-5 mt-1 text-[var(--text-secondary)]">
                      {req.fulfillment_note}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab("checkin")}
                      className="caption-3 mt-2 text-teal-400 hover:underline"
                    >
                      Review in Check in
                    </button>
                  </div>
                ))}
              </div>
            )}

            {confirmedParticipations.length > 0 && (
              <div className="mt-4 border-t border-[var(--border-subtle)] pt-4">
                <p className="caption-4 text-[var(--text-secondary)]">
                  Confirmed in-person sessions ({confirmedParticipations.length})
                </p>
                <div className="mt-2 space-y-2">
                  {confirmedParticipations.slice(0, 3).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="caption-4 inline-flex items-center gap-1.5 truncate text-[var(--text-primary)]">
                        <CheckCircle className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span className="truncate">{p.activity_title}</span>
                      </span>
                      <span className="caption-5 shrink-0 text-[var(--text-secondary)]">
                        {p.activity_date}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Latest Check-in */}
          <section className="surface-card rounded-xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="title-3 text-[var(--text-primary)]">
                Latest check in
              </h2>
              {latestCheckin?.is_private && (
                <span className="caption-5 inline-flex items-center gap-1 text-[var(--text-secondary)]">
                  <LockKey className="h-3.5 w-3.5" />
                  Private
                </span>
              )}
            </div>

            {latestCheckin ? (
              <div className="mt-3">
                <p className="body-5 text-[var(--text-primary)]">
                  {latestCheckin.mood}
                </p>
                {latestCheckin.connection_need && (
                  <p className="body-6 mt-1.5 text-[var(--text-secondary)]">
                    {latestCheckin.connection_need}
                  </p>
                )}
              </div>
            ) : (
              <p className="body-6 mt-3 text-[var(--text-secondary)]">
                No check ins yet. Save a quiet note whenever you want.
              </p>
            )}
          </section>

          {/* Upcoming Charity & Volunteering */}
          <section className="surface-card rounded-xl p-6">
            <div className="flex items-center justify-between">
              <h2 className="title-3 text-[var(--text-primary)]">
                Matched upcoming events
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab("charity")}
                className="caption-3 text-teal-400 hover:underline"
              >
                All events
              </button>
            </div>
            {topEventRecommendations.length > 0 ? (
              <div className="mt-3 space-y-2.5">
                {topEventRecommendations.map((ev) => (
                  <div
                    key={ev.event_id}
                    className="surface-elevated rounded-lg p-3"
                  >
                    <p className="body-5 text-[var(--text-primary)]">
                      {ev.title}
                    </p>
                    <p className="caption-5 mt-0.5 text-[var(--text-secondary)]">
                      {ev.event_date} · {ev.location}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="body-6 mt-2 text-[var(--text-secondary)]">
                {charityEvents.filter((e) => e.status === "upcoming").length}{" "}
                upcoming community &amp; NGO drives open for volunteers.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
