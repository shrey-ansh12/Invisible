"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Buildings,
  Calendar,
  CalendarPlus,
  CheckCircle,
  Clock,
  Handshake,
  MagnifyingGlass,
  MapPin,
  Plus,
  ShieldCheck,
  UserCheck,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { invisibleApi } from "@/lib/api";
import { downloadEventIcs } from "@/lib/calendar";
import { getCharityEventPhoto } from "@/lib/community-photos";
import {
  CharityEventOrganizationMode,
  CharityEventParticipantView,
  CharityEventResponse,
  CharityEventStatus,
} from "@/lib/types";

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const EVENT_TYPE_PRESETS = [
  "Volunteering",
  "Food & Essentials Drive",
  "Digital Literacy Volunteering",
  "Community Cleanup",
  "Elder Care & Companionship",
  "Skill & Career Workshop",
];

function statusBadgeStyle(status: CharityEventStatus): string {
  if (status === "completed") {
    return "bg-emerald-500/15 text-emerald-400";
  }
  if (status === "cancelled") {
    return "bg-rose-500/15 text-rose-400";
  }
  return "bg-teal-500/15 text-teal-400";
}

export function CharityEvents() {
  const { charityEvents, communities, user, profile, refreshAll, notify } =
    useApp();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | CharityEventStatus>(
    "all"
  );
  const [typeFilter, setTypeFilter] = useState("ALL");

  const [showForm, setShowForm] = useState(false);
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [eventType, setEventType] = useState("Volunteering");
  const [cause, setCause] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("10:00 AM");
  const [location, setLocation] = useState(profile?.city || "");
  const [description, setDescription] = useState("");
  const [organizationMode, setOrganizationMode] =
    useState<CharityEventOrganizationMode>("independent");
  const [partnerNgoName, setPartnerNgoName] = useState("");
  const [selectedCommunityIds, setSelectedCommunityIds] = useState<number[]>(
    []
  );
  const [eventStatus, setEventStatus] = useState<CharityEventStatus>("upcoming");
  const [submitting, setSubmitting] = useState(false);

  const [busyEventId, setBusyEventId] = useState<number | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [joinRole, setJoinRole] = useState("Volunteer");
  const [participants, setParticipants] = useState<
    CharityEventParticipantView[]
  >([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);

  const selectedEvent: CharityEventResponse | null =
    charityEvents.find((ev) => ev.id === selectedEventId) ?? null;

  const canManageSelected =
    !!selectedEvent &&
    (Boolean(user?.is_admin) || selectedEvent.created_by === user?.id);

  useEffect(() => {
    if (!selectedEventId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedEventId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedEventId]);

  useEffect(() => {
    if (!selectedEvent || !canManageSelected) {
      setParticipants([]);
      return;
    }
    let active = true;
    setLoadingParticipants(true);
    invisibleApi
      .getCharityEventParticipants(selectedEvent.id)
      .then((rows) => {
        if (active) setParticipants(rows);
      })
      .catch(() => {
        if (active) setParticipants([]);
      })
      .finally(() => {
        if (active) setLoadingParticipants(false);
      });
    return () => {
      active = false;
    };
  }, [selectedEvent, canManageSelected]);

  const eventTypes = Array.from(
    new Set(charityEvents.map((e) => e.event_type).filter(Boolean))
  );

  const filteredEvents = charityEvents.filter((ev) => {
    const statusOk = statusFilter === "all" || ev.status === statusFilter;
    const typeOk = typeFilter === "ALL" || ev.event_type === typeFilter;
    const q = query.trim().toLowerCase();
    const qOk =
      !q ||
      ev.title.toLowerCase().includes(q) ||
      ev.cause.toLowerCase().includes(q) ||
      ev.location.toLowerCase().includes(q) ||
      (ev.partner_ngo_name || "").toLowerCase().includes(q) ||
      (ev.description || "").toLowerCase().includes(q);
    return statusOk && typeOk && qOk;
  });

  const resetForm = () => {
    setEditingEventId(null);
    setTitle("");
    setEventType("Volunteering");
    setCause("");
    setEventDate("");
    setEventTime("10:00 AM");
    setLocation(profile?.city || "");
    setDescription("");
    setOrganizationMode("independent");
    setPartnerNgoName("");
    setSelectedCommunityIds([]);
    setEventStatus("upcoming");
  };

  const openCreateForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (ev: CharityEventResponse) => {
    setEditingEventId(ev.id);
    setTitle(ev.title);
    setEventType(ev.event_type);
    setCause(ev.cause);
    setEventDate(ev.event_date);
    setEventTime(ev.event_time);
    setLocation(ev.location);
    setDescription(ev.description || "");
    setOrganizationMode(ev.organization_mode);
    setPartnerNgoName(ev.partner_ngo_name || "");
    setSelectedCommunityIds(ev.collaborating_communities.map((c) => c.id));
    setEventStatus(ev.status);
    setSelectedEventId(null);
    setShowForm(true);
  };

  const toggleCommunity = (communityId: number) => {
    setSelectedCommunityIds((prev) =>
      prev.includes(communityId)
        ? prev.filter((id) => id !== communityId)
        : [...prev, communityId]
    );
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      organizationMode === "collaborative" &&
      !partnerNgoName.trim() &&
      selectedCommunityIds.length === 0
    ) {
      notify(
        "Select at least one collaborating community or add a partner NGO.",
        "amber"
      );
      return;
    }

    setSubmitting(true);
    try {
      if (editingEventId !== null) {
        await invisibleApi.updateCharityEvent(editingEventId, {
          title: title.trim(),
          event_type: eventType.trim(),
          cause: cause.trim(),
          event_date: eventDate,
          event_time: eventTime.trim(),
          location: location.trim(),
          description: description.trim() || null,
          organization_mode: organizationMode,
          partner_ngo_name:
            organizationMode === "collaborative"
              ? partnerNgoName.trim() || null
              : null,
          community_ids:
            organizationMode === "collaborative" ? selectedCommunityIds : [],
          status: eventStatus,
        });
        notify("Charity event updated.", "emerald");
      } else {
        await invisibleApi.createCharityEvent({
          title: title.trim(),
          event_type: eventType.trim(),
          cause: cause.trim(),
          event_date: eventDate,
          event_time: eventTime.trim(),
          location: location.trim(),
          description: description.trim() || null,
          organization_mode: organizationMode,
          partner_ngo_name:
            organizationMode === "collaborative"
              ? partnerNgoName.trim() || null
              : null,
          community_ids:
            organizationMode === "collaborative" ? selectedCommunityIds : [],
        });
        notify("Charity event published.", "emerald");
      }
      resetForm();
      setShowForm(false);
      await refreshAll();
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Could not save charity event.",
        "coral"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleJoin = async (
    ev: CharityEventResponse,
    roleInput?: string
  ) => {
    setBusyEventId(ev.id);
    try {
      if (ev.is_joined) {
        await invisibleApi.leaveCharityEvent(ev.id);
        notify("Left charity event.", "amber");
      } else {
        await invisibleApi.joinCharityEvent(ev.id, roleInput?.trim() || undefined);
        notify("Joined as a volunteer!", "emerald");
      }
      await refreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Action failed.", "coral");
    } finally {
      setBusyEventId(null);
    }
  };

  const handleMarkCompleted = async (ev: CharityEventResponse) => {
    setBusyEventId(ev.id);
    try {
      await invisibleApi.updateCharityEvent(ev.id, { status: "completed" });
      await refreshAll();
      notify("Event marked as completed.", "emerald");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Could not update event.",
        "coral"
      );
    } finally {
      setBusyEventId(null);
    }
  };

  const handleCancelEvent = async (ev: CharityEventResponse) => {
    setBusyEventId(ev.id);
    try {
      await invisibleApi.cancelCharityEvent(ev.id);
      await refreshAll();
      notify("Charity event cancelled.", "amber");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Could not cancel event.",
        "coral"
      );
    } finally {
      setBusyEventId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="surface-card flex flex-col gap-4 rounded-2xl p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-emerald-400">
            <Handshake className="h-4 w-4" weight="duotone" />
            <span className="caption-3 uppercase tracking-wider">
              Charity &amp; Volunteering Events
            </span>
          </div>
          <h1 className="heading-6 mt-1 text-[var(--text-primary)]">
            Organize and volunteer together—without financial tracking
          </h1>
          <p className="body-6 mt-1 text-[var(--text-secondary)]">
            Coordinate community drives and volunteering with local groups and
            NGO partners while keeping private check-ins and personal details
            protected.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (showForm ? setShowForm(false) : openCreateForm())}
          className="button-sm inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-teal-500 px-3.5 py-2.5 text-black transition-transform duration-300 hover:bg-teal-400 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" weight="bold" />
          <span>{showForm ? "Close form" : "Create charity event"}</span>
        </button>
      </div>

      {/* Create / Edit Event Form */}
      {showForm && (
        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: BASE_EASE }}
          onSubmit={handleSubmitForm}
          className="surface-card rounded-2xl border-teal-500/40 p-6"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 className="title-2 text-[var(--text-primary)]">
              {editingEventId !== null
                ? "Edit charity event"
                : "Create a charity or volunteering event"}
            </h2>
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              aria-label="Close form"
              className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="charity-title"
                className="caption-3 mb-1.5 block text-[var(--text-secondary)]"
              >
                Event title
              </label>
              <input
                id="charity-title"
                type="text"
                required
                minLength={3}
                maxLength={150}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Winter Warmth & Pantry Drive"
                className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="charity-type"
                className="caption-3 mb-1.5 block text-[var(--text-secondary)]"
              >
                Event type
              </label>
              <select
                id="charity-type"
                value={
                  EVENT_TYPE_PRESETS.includes(eventType) ? eventType : "__custom"
                }
                onChange={(e) => {
                  if (e.target.value !== "__custom") {
                    setEventType(e.target.value);
                  }
                }}
                className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
              >
                {EVENT_TYPE_PRESETS.map((preset) => (
                  <option key={preset} value={preset}>
                    {preset}
                  </option>
                ))}
                {!EVENT_TYPE_PRESETS.includes(eventType) && (
                  <option value="__custom">{eventType}</option>
                )}
              </select>
            </div>

            <div>
              <label
                htmlFor="charity-cause"
                className="caption-3 mb-1.5 block text-[var(--text-secondary)]"
              >
                Cause supported
              </label>
              <input
                id="charity-cause"
                type="text"
                required
                minLength={2}
                maxLength={150}
                value={cause}
                onChange={(e) => setCause(e.target.value)}
                placeholder="Food security, Senior digital literacy..."
                className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="charity-location"
                className="caption-3 mb-1.5 block text-[var(--text-secondary)]"
              >
                Location
              </label>
              <input
                id="charity-location"
                type="text"
                required
                minLength={2}
                maxLength={200}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Giesing Community Hall, Munich"
                className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="charity-date"
                className="caption-3 mb-1.5 block text-[var(--text-secondary)]"
              >
                Event date
              </label>
              <input
                id="charity-date"
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="charity-time"
                className="caption-3 mb-1.5 block text-[var(--text-secondary)]"
              >
                Event time
              </label>
              <input
                id="charity-time"
                type="text"
                required
                maxLength={50}
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                placeholder="10:30 AM"
                className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="mt-4">
            <label
              htmlFor="charity-description"
              className="caption-3 mb-1.5 block text-[var(--text-secondary)]"
            >
              Description
            </label>
            <textarea
              id="charity-description"
              rows={3}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what volunteers will do, who it helps, and what to bring."
              className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
            />
          </div>

          {/* Organization Mode & Collaborations */}
          <div className="surface-elevated mt-4 rounded-xl p-4">
            <span className="caption-3 block text-[var(--text-secondary)]">
              Organization style
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setOrganizationMode("independent")}
                className={`button-xsm rounded-lg px-3 py-1.5 transition-colors ${
                  organizationMode === "independent"
                    ? "bg-teal-500 text-black"
                    : "border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                Organized independently
              </button>
              <button
                type="button"
                onClick={() => setOrganizationMode("collaborative")}
                className={`button-xsm rounded-lg px-3 py-1.5 transition-colors ${
                  organizationMode === "collaborative"
                    ? "bg-emerald-500 text-black"
                    : "border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                In collaboration with NGO / communities
              </button>
            </div>

            {organizationMode === "collaborative" && (
              <div className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="charity-ngo"
                    className="caption-3 mb-1.5 block text-[var(--text-secondary)]"
                  >
                    Partner NGO or external organization (optional if communities selected)
                  </label>
                  <input
                    id="charity-ngo"
                    type="text"
                    maxLength={150}
                    value={partnerNgoName}
                    onChange={(e) => setPartnerNgoName(e.target.value)}
                    placeholder="e.g. Münchner Tafel, Local Youth Care NGO"
                    className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-primary)]"
                  />
                </div>

                <div>
                  <span className="caption-3 mb-2 block text-[var(--text-secondary)]">
                    Invite / collaborate with INVISIBLE communities (
                    {selectedCommunityIds.length} selected)
                  </span>
                  {communities.length === 0 ? (
                    <p className="caption-4 text-[var(--text-secondary)]">
                      No active communities available yet.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {communities.map((comm) => {
                        const selected = selectedCommunityIds.includes(comm.id);
                        return (
                          <button
                            key={comm.id}
                            type="button"
                            onClick={() => toggleCommunity(comm.id)}
                            className={`caption-4 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 transition-colors ${
                              selected
                                ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-400"
                                : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                            }`}
                          >
                            <UsersThree className="h-3.5 w-3.5" />
                            <span>{comm.name}</span>
                            {comm.city && (
                              <span className="opacity-70">· {comm.city}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {editingEventId !== null && (
            <div className="mt-4 max-w-xs">
              <label
                htmlFor="charity-status"
                className="caption-3 mb-1.5 block text-[var(--text-secondary)]"
              >
                Event status
              </label>
              <select
                id="charity-status"
                value={eventStatus}
                onChange={(e) =>
                  setEventStatus(e.target.value as CharityEventStatus)
                }
                className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
              >
                <option value="upcoming">Upcoming</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowForm(false);
              }}
              className="surface-elevated button-sm rounded-lg px-3.5 py-2 text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="button-md rounded-lg bg-teal-500 px-4 py-2 text-black"
            >
              {submitting
                ? "Saving..."
                : editingEventId !== null
                ? "Save changes"
                : "Publish charity event"}
            </button>
          </div>
        </motion.form>
      )}

      {/* Search & Filters */}
      <div className="surface-card flex flex-col gap-3 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events by title, cause, NGO partner, or location..."
            className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pl-10 pr-3 text-[var(--text-primary)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | CharityEventStatus)
            }
            className="button-xsm rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
          >
            <option value="all">All statuses</option>
            <option value="upcoming">Upcoming</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            aria-label="Filter by event type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="button-xsm rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
          >
            <option value="ALL">All types</option>
            {eventTypes.map((typeName) => (
              <option key={typeName} value={typeName}>
                {typeName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Events Grid */}
      {filteredEvents.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center">
          <p className="body-5 text-[var(--text-secondary)]">
            No charity or volunteering events match your current filters.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredEvents.map((ev, idx) => {
            const isOrganizer =
              Boolean(user?.is_admin) || ev.created_by === user?.id;
            const canJoinOrLeave = ev.status === "upcoming" || ev.is_joined;
            const photo = getCharityEventPhoto(ev, idx);

            return (
              <motion.article
                key={ev.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.35,
                  delay: Math.min(idx * 0.04, 0.25),
                  ease: BASE_EASE,
                }}
                className="surface-card flex flex-col justify-between overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <div>
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    className="aspect-[16/9] w-full object-cover"
                  />
                  <div className="p-6 pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`caption-4 rounded-lg px-2.5 py-0.5 uppercase ${statusBadgeStyle(
                          ev.status
                        )}`}
                      >
                        {ev.status}
                      </span>
                      <span className="caption-4 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[var(--text-secondary)]">
                        {ev.event_type}
                      </span>
                    </div>

                    <h2 className="title-2 mt-3 text-[var(--text-primary)]">
                      {ev.title}
                    </h2>
                    <p className="caption-3 mt-1 text-teal-400">
                      Cause: {ev.cause}
                    </p>

                    {ev.description && (
                      <p className="body-6 mt-2 line-clamp-3 text-[var(--text-secondary)]">
                        {ev.description}
                      </p>
                    )}

                    <div className="mt-4 space-y-1.5 text-[var(--text-secondary)]">
                    <div className="caption-4 flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-teal-400" />
                      <span>{ev.event_date}</span>
                      <Clock className="ml-2 h-3.5 w-3.5 text-teal-400" />
                      <span>{ev.event_time}</span>
                    </div>
                    <div className="caption-4 flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                      <span>{ev.location}</span>
                    </div>
                    <div className="caption-4 flex items-center gap-2">
                      <UserCheck className="h-3.5 w-3.5 text-indigo-400" />
                      <span>
                        {ev.participant_count}{" "}
                        {ev.participant_count === 1
                          ? "volunteer joined"
                          : "volunteers joined"}
                      </span>
                      <span className="opacity-60">
                        · by @{ev.organizer_username}
                      </span>
                    </div>
                  </div>

                  {/* Collaboration summary */}
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {ev.organization_mode === "independent" ? (
                      <span className="caption-4 rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-secondary)]">
                        Independent community initiative
                      </span>
                    ) : (
                      <>
                        {ev.partner_ngo_name && (
                          <span className="caption-4 inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-emerald-400">
                            <Buildings className="h-3 w-3" />
                            <span>Partner: {ev.partner_ngo_name}</span>
                          </span>
                        )}
                        {ev.collaborating_communities.map((c) => (
                          <span
                            key={c.id}
                            className="caption-4 inline-flex items-center gap-1 rounded-md bg-indigo-500/15 px-2 py-0.5 text-indigo-300"
                          >
                            <UsersThree className="h-3 w-3" />
                            <span>{c.name}</span>
                          </span>
                        ))}
                      </>
                    )}
                  </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] px-6 pb-6 pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedEventId(ev.id)}
                      className="surface-elevated button-xsm rounded-lg px-3 py-1.5 text-[var(--text-primary)] transition-colors hover:text-teal-400"
                    >
                      {isOrganizer ? "Details & manage" : "View details"}
                    </button>

                    {ev.status === "upcoming" && (
                      <button
                        type="button"
                        onClick={() => {
                          downloadEventIcs(ev);
                          notify("Downloaded calendar file (.ics).", "teal");
                        }}
                        aria-label={`Add ${ev.title} to calendar`}
                        className="surface-elevated button-xsm inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[var(--text-secondary)] transition-colors hover:text-teal-400"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        <span>.ics</span>
                      </button>
                    )}
                  </div>

                  {canJoinOrLeave && (
                    <button
                      type="button"
                      disabled={
                        busyEventId === ev.id ||
                        (!ev.is_joined && ev.status !== "upcoming")
                      }
                      onClick={() => handleToggleJoin(ev)}
                      className={`button-xsm inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${
                        ev.is_joined
                          ? "surface-elevated text-amber-400"
                          : "bg-teal-500 text-black hover:bg-teal-400"
                      }`}
                    >
                      {ev.is_joined ? (
                        <>
                          <CheckCircle className="h-3.5 w-3.5" />
                          <span>
                            {busyEventId === ev.id ? "Updating..." : "Joined · Leave"}
                          </span>
                        </>
                      ) : (
                        <span>
                          {busyEventId === ev.id
                            ? "Joining..."
                            : "Join / Volunteer"}
                        </span>
                      )}
                    </button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}

      {/* Event Details & Management Modal */}
      <AnimatePresence>
        {selectedEvent && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="charity-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedEventId(null)}
              className="fixed inset-0 bg-black/75"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.3, ease: BASE_EASE }}
              className="surface-card relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`caption-4 rounded-lg px-2.5 py-0.5 uppercase ${statusBadgeStyle(
                        selectedEvent.status
                      )}`}
                    >
                      {selectedEvent.status}
                    </span>
                    <span className="caption-4 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[var(--text-secondary)]">
                      {selectedEvent.event_type}
                    </span>
                  </div>
                  <h2
                    id="charity-modal-title"
                    className="title-1 mt-2 text-[var(--text-primary)]"
                  >
                    {selectedEvent.title}
                  </h2>
                  <p className="caption-3 mt-1 text-teal-400">
                    Cause: {selectedEvent.cause} · Organized by @
                    {selectedEvent.organizer_username}
                  </p>
                </div>

                <button
                  type="button"
                  aria-label="Close event details"
                  onClick={() => setSelectedEventId(null)}
                  className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {selectedEvent.description && (
                <p className="body-6 mt-4 text-[var(--text-primary)]">
                  {selectedEvent.description}
                </p>
              )}

              <div className="surface-elevated mt-4 grid gap-3 rounded-xl p-4 sm:grid-cols-2">
                <div className="caption-4 flex items-center gap-2 text-[var(--text-secondary)]">
                  <Calendar className="h-4 w-4 text-teal-400" />
                  <span>
                    {selectedEvent.event_date} · {selectedEvent.event_time}
                  </span>
                </div>
                <div className="caption-4 flex items-center gap-2 text-[var(--text-secondary)]">
                  <MapPin className="h-4 w-4 text-emerald-400" />
                  <span>{selectedEvent.location}</span>
                </div>
                <div className="caption-4 flex items-center gap-2 text-[var(--text-secondary)]">
                  <UserCheck className="h-4 w-4 text-indigo-400" />
                  <span>
                    {selectedEvent.participant_count} volunteers participating
                  </span>
                </div>
                <div className="caption-4 flex items-center gap-2 text-[var(--text-secondary)]">
                  <ShieldCheck className="h-4 w-4 text-teal-400" />
                  <span>Privacy-safe public roster</span>
                </div>
              </div>

              {/* Participating Communities & Partner NGO */}
              <div className="mt-5 space-y-3">
                <h3 className="title-4 uppercase tracking-wider text-[var(--text-secondary)]">
                  Collaborations &amp; Partners
                </h3>
                {selectedEvent.organization_mode === "independent" ? (
                  <p className="body-6 text-[var(--text-secondary)]">
                    Organized independently by @{selectedEvent.organizer_username}.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {selectedEvent.partner_ngo_name && (
                      <div className="surface-elevated flex items-center gap-2.5 rounded-xl p-3">
                        <Buildings className="h-4 w-4 text-emerald-400" />
                        <div>
                          <span className="caption-4 block text-[var(--text-secondary)]">
                            Partner NGO / Organization
                          </span>
                          <span className="body-6 text-[var(--text-primary)]">
                            {selectedEvent.partner_ngo_name}
                          </span>
                        </div>
                      </div>
                    )}

                    {selectedEvent.collaborating_communities.length > 0 && (
                      <div>
                        <span className="caption-4 mb-2 block text-[var(--text-secondary)]">
                          Participating Communities (
                          {selectedEvent.collaborating_communities.length})
                        </span>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {selectedEvent.collaborating_communities.map(
                            (comm) => (
                              <div
                                key={comm.id}
                                className="surface-elevated flex items-center gap-2 rounded-xl p-3"
                              >
                                <UsersThree className="h-4 w-4 shrink-0 text-indigo-400" />
                                <div className="min-w-0">
                                  <p className="caption-3 truncate text-[var(--text-primary)]">
                                    {comm.name}
                                  </p>
                                  <p className="caption-4 text-[var(--text-secondary)]">
                                    {[comm.category, comm.city]
                                      .filter(Boolean)
                                      .join(" · ") || "Community partner"}
                                  </p>
                                </div>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Volunteer Action */}
              {(selectedEvent.status === "upcoming" ||
                selectedEvent.is_joined) && (
                <div className="surface-elevated mt-5 flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between">
                  {!selectedEvent.is_joined ? (
                    <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
                      <label
                        htmlFor="volunteer-role-input"
                        className="caption-4 shrink-0 text-[var(--text-secondary)]"
                      >
                        Volunteer role:
                      </label>
                      <input
                        id="volunteer-role-input"
                        type="text"
                        maxLength={60}
                        value={joinRole}
                        onChange={(e) => setJoinRole(e.target.value)}
                        placeholder="Volunteer, Setup helper..."
                        className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[var(--text-primary)]"
                      />
                    </div>
                  ) : (
                    <span className="caption-3 text-emerald-400">
                      You are registered to volunteer at this event.
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      downloadEventIcs(selectedEvent);
                      notify("Downloaded calendar file (.ics).", "teal");
                    }}
                    className="button-sm surface-card inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-[var(--text-primary)] transition-colors hover:text-teal-400"
                  >
                    <CalendarPlus className="h-4 w-4" />
                    <span>Add to calendar (.ics)</span>
                  </button>

                  <button
                    type="button"
                    disabled={busyEventId === selectedEvent.id}
                    onClick={() => handleToggleJoin(selectedEvent, joinRole)}
                    className={`button-sm shrink-0 rounded-lg px-4 py-2 ${
                      selectedEvent.is_joined
                        ? "surface-card text-amber-400"
                        : "bg-teal-500 text-black hover:bg-teal-400"
                    }`}
                  >
                    {selectedEvent.is_joined
                      ? busyEventId === selectedEvent.id
                        ? "Leaving..."
                        : "Leave event"
                      : busyEventId === selectedEvent.id
                      ? "Joining..."
                      : "Join as volunteer"}
                  </button>
                </div>
              )}

              {/* Organizer Management Section */}
              {canManageSelected && (
                <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="title-4 uppercase tracking-wider text-teal-400">
                      Organizer Management
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openEditForm(selectedEvent)}
                        className="surface-elevated button-xsm rounded-lg px-3 py-1.5 text-[var(--text-primary)] hover:text-teal-400"
                      >
                        Edit event
                      </button>
                      {selectedEvent.status === "upcoming" && (
                        <>
                          <button
                            type="button"
                            disabled={busyEventId === selectedEvent.id}
                            onClick={() => handleMarkCompleted(selectedEvent)}
                            className="button-xsm rounded-lg bg-emerald-500 px-3 py-1.5 text-black"
                          >
                            Mark completed
                          </button>
                          <button
                            type="button"
                            disabled={busyEventId === selectedEvent.id}
                            onClick={() => handleCancelEvent(selectedEvent)}
                            className="surface-elevated button-xsm rounded-lg px-3 py-1.5 text-rose-400"
                          >
                            Cancel event
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-4">
                    <h4 className="caption-3 mb-2 text-[var(--text-secondary)]">
                      Registered Volunteers ({participants.length})
                    </h4>
                    {loadingParticipants ? (
                      <p className="caption-4 text-[var(--text-secondary)]">
                        Loading participants...
                      </p>
                    ) : participants.length === 0 ? (
                      <p className="caption-4 text-[var(--text-secondary)]">
                        No volunteers have joined yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {participants.map((p) => (
                          <div
                            key={p.participant_id}
                            className="surface-elevated flex items-center justify-between gap-3 rounded-lg px-3 py-2"
                          >
                            <div>
                              <span className="caption-3 text-[var(--text-primary)]">
                                {p.display_name || `@${p.username}`}
                              </span>
                              {p.display_name && (
                                <span className="caption-4 ml-2 text-[var(--text-secondary)]">
                                  @{p.username}
                                </span>
                              )}
                            </div>
                            <span className="caption-4 rounded-md bg-[var(--bg-surface)] px-2 py-0.5 text-teal-400">
                              {p.role || "Volunteer"}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
