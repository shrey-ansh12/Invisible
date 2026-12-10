"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowSquareOut,
  BookOpen,
  Buildings,
  CalendarCheck,
  Clock,
  Handshake,
  MagnifyingGlass,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  UserCheck,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { invisibleApi } from "@/lib/api";
import {
  FALLBACK_COMMUNITY_PHOTO,
  getCommunityPhoto,
} from "@/lib/community-photos";
import { EXTERNAL_NCR_PRIORITY1_LISTINGS } from "@/lib/external-pilot-data";
import {
  CommunityMemberView,
  CommunityResponse,
  ResourceResponse,
} from "@/lib/types";

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const ORGANIZATION_KIND_LABELS: Record<string, string> = {
  ngo: "NGO",
  volunteering: "Volunteering",
  sports_club: "Sports & Fitness",
  library: "Library & Reading",
  senior_support: "Senior Support",
  civic_hub: "Civic Hub",
  community_directory: "Community Directory",
};

function formatOrgKind(kind?: string | null): string {
  if (!kind) return "Organization";
  return (
    ORGANIZATION_KIND_LABELS[kind] ||
    kind.replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase())
  );
}

function CommunityCardImage({ src, alt }: { src: string; alt: string }) {
  const [imgSrc, setImgSrc] = useState(src);
  const [imgAlt, setImgAlt] = useState(alt);

  return (
    <div className="h-44 w-full shrink-0 overflow-hidden bg-[var(--bg-elevated)] sm:h-auto sm:w-44 md:w-48">
      <img
        src={imgSrc}
        alt={imgAlt}
        loading="lazy"
        onError={() => {
          if (imgSrc !== FALLBACK_COMMUNITY_PHOTO.src) {
            setImgSrc(FALLBACK_COMMUNITY_PHOTO.src);
            setImgAlt(FALLBACK_COMMUNITY_PHOTO.alt);
          }
        }}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

export function SupportHubAndCommunities() {
  const { user, sessionMode, communities, memberships, resources, refreshAll, notify } =
    useApp();

  const [query, setQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("ALL");
  const [selectedOrgKind, setSelectedOrgKind] = useState("ALL");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [city, setCity] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  // Authorized Member Directory & Organizer Attendance Recording state
  const [directoryCommunity, setDirectoryCommunity] =
    useState<CommunityResponse | null>(null);
  const [memberStatusFilter, setMemberStatusFilter] = useState<
    "active" | "left" | "all"
  >("active");
  const [directoryMembers, setDirectoryMembers] = useState<
    CommunityMemberView[]
  >([]);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [directoryError, setDirectoryError] = useState<string | null>(null);
  const [recordingMemberId, setRecordingMemberId] = useState<number | null>(
    null
  );
  const [activityTitle, setActivityTitle] = useState("");
  const [activityDate, setActivityDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [activityNotes, setActivityNotes] = useState("");
  const [recordingAttendance, setRecordingAttendance] = useState(false);

  const liveExternalResources = resources.filter(
    (r) => r.source_type === "external_public"
  );
  const externalListings: ResourceResponse[] =
    sessionMode === "live" && liveExternalResources.length > 0
      ? liveExternalResources
      : EXTERNAL_NCR_PRIORITY1_LISTINGS;
  const curatedResources = resources.filter(
    (r) => r.source_type !== "external_public"
  );

  const joinedIds = new Set(memberships.map((m) => m.community_id));
  const cities = Array.from(
    new Set([
      ...communities.map((c) => c.city).filter(Boolean),
      ...curatedResources.map((r) => r.city).filter(Boolean),
      ...externalListings.map((r) => r.city).filter(Boolean),
    ])
  ) as string[];

  const orgKinds = Array.from(
    new Set(externalListings.map((r) => r.organization_kind).filter(Boolean))
  ) as string[];

  const filteredCommunities = communities.filter((c) => {
    const cityOk = selectedCity === "ALL" || c.city === selectedCity;
    const q = query.trim().toLowerCase();
    const qOk =
      !q ||
      c.name.toLowerCase().includes(q) ||
      (c.category || "").toLowerCase().includes(q) ||
      (c.description || "").toLowerCase().includes(q);
    return cityOk && qOk;
  });

  const filteredExternalListings = externalListings.filter((r) => {
    const cityOk = selectedCity === "ALL" || r.city === selectedCity;
    const kindOk =
      selectedOrgKind === "ALL" || r.organization_kind === selectedOrgKind;
    const q = query.trim().toLowerCase();
    const qOk =
      !q ||
      r.name.toLowerCase().includes(q) ||
      (r.category || "").toLowerCase().includes(q) ||
      (r.description || "").toLowerCase().includes(q) ||
      (r.address || "").toLowerCase().includes(q) ||
      (r.volunteer_info || "").toLowerCase().includes(q);
    return cityOk && kindOk && qOk;
  });

  const filteredCuratedResources = curatedResources.filter((r) => {
    const cityOk = selectedCity === "ALL" || r.city === selectedCity;
    const q = query.trim().toLowerCase();
    const qOk =
      !q ||
      r.name.toLowerCase().includes(q) ||
      (r.category || "").toLowerCase().includes(q) ||
      (r.description || "").toLowerCase().includes(q);
    return cityOk && qOk;
  });

  const handleToggleMembership = async (communityId: number, joined: boolean) => {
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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await invisibleApi.createCommunity({
        name: name.trim(),
        category: category.trim() || null,
        city: city.trim() || null,
        description: description.trim() || null,
      });
      setName("");
      setCategory("");
      setCity("");
      setDescription("");
      setShowCreate(false);
      await refreshAll();
      notify("New community created and active.", "emerald");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Could not create community.",
        "coral"
      );
    } finally {
      setCreating(false);
    }
  };

  const loadDirectoryMembers = async (
    community: CommunityResponse,
    status: "active" | "left" | "all"
  ) => {
    setDirectoryCommunity(community);
    setMemberStatusFilter(status);
    setDirectoryLoading(true);
    setDirectoryError(null);
    setRecordingMemberId(null);
    try {
      const rows = await invisibleApi.getCommunityMembers(community.id, status);
      setDirectoryMembers(rows);
    } catch (err) {
      setDirectoryMembers([]);
      setDirectoryError(
        err instanceof Error
          ? err.message
          : "Not authorized to inspect community members."
      );
    } finally {
      setDirectoryLoading(false);
    }
  };

  const handleRecordAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directoryCommunity || recordingMemberId === null) return;
    if (activityTitle.trim().length < 3) {
      notify("Activity title must be at least 3 characters.", "coral");
      return;
    }
    setRecordingAttendance(true);
    try {
      await invisibleApi.recordParticipation({
        user_id: recordingMemberId,
        community_id: directoryCommunity.id,
        activity_title: activityTitle.trim(),
        activity_date: activityDate,
        notes: activityNotes.trim() || null,
      });
      setActivityTitle("");
      setActivityNotes("");
      setRecordingMemberId(null);
      await refreshAll();
      notify(
        "Attendance recorded. Member can now voluntarily confirm it in their workspace.",
        "emerald"
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Could not record attendance.",
        "coral"
      );
    } finally {
      setRecordingAttendance(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Filter & Search Bar */}
      <div className="surface-card flex flex-col gap-4 rounded-2xl p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search study groups, language tandems, digital helpdesks..."
            className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 pl-10 pr-3 text-[var(--text-primary)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by city"
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="button-xsm rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
          >
            <option value="ALL">All cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by organization kind"
            value={selectedOrgKind}
            onChange={(e) => setSelectedOrgKind(e.target.value)}
            className="button-xsm rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
          >
            <option value="ALL">All organization types</option>
            {orgKinds.map((kind) => (
              <option key={kind} value={kind}>
                {formatOrgKind(kind)}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="button-sm inline-flex items-center gap-1.5 rounded-lg bg-teal-500 px-3 py-2 text-black transition-transform duration-300 hover:bg-teal-400 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" weight="bold" />
            <span>New community</span>
          </button>
        </div>
      </div>

      {/* Inline Create Community Form */}
      {showCreate && (
        <motion.form
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: BASE_EASE }}
          onSubmit={handleCreate}
          className="surface-card rounded-2xl border-teal-500/40 p-6"
        >
          <h3 className="title-2 text-[var(--text-primary)]">
            Start a local or online community
          </h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <input
              type="text"
              required
              minLength={3}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Community name"
              className="body-6 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category (Study Buddy)"
              className="body-6 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City (Munich)"
              className="body-6 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
            />
          </div>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe who this community welcomes and what happens there."
            className="body-6 mt-3 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
          />
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="surface-elevated button-sm rounded-lg px-3 py-2 text-[var(--text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="button-md rounded-lg bg-teal-500 px-3 py-2 text-black"
            >
              {creating ? "Creating..." : "Publish community"}
            </button>
          </div>
        </motion.form>
      )}

      {/* Communities Grid */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UsersThree className="h-4 w-4 text-teal-400" weight="duotone" />
            <h2 className="title-4 uppercase tracking-wider text-[var(--text-secondary)]">
              INVISIBLE-Created Communities &amp; Buddy Circles (
              {filteredCommunities.length})
            </h2>
          </div>
          <span className="caption-5 rounded-md bg-teal-500/15 px-2.5 py-0.5 text-teal-400">
            Member-led INVISIBLE groups
          </span>
        </div>

        {filteredCommunities.length === 0 ? (
          <div className="surface-card rounded-2xl p-8 text-center">
            <p className="title-3 text-[var(--text-primary)]">
              No matching communities found
            </p>
            <p className="body-6 mt-1 text-[var(--text-secondary)]">
              Clear your search filter or start a new community above.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filteredCommunities.map((c, idx) => {
              const joined = joinedIds.has(c.id);
              const canManageMembers =
                Boolean(user?.is_admin) ||
                (c.created_by !== null && c.created_by === user?.id);
              const photo = getCommunityPhoto(c, idx);
              return (
                <motion.article
                  key={c.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.45,
                    delay: idx * 0.04,
                    ease: BASE_EASE,
                  }}
                  className="surface-card flex flex-col overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:flex-row"
                >
                  <CommunityCardImage src={photo.src} alt={photo.alt} />

                  <div className="flex min-w-0 flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {c.category && (
                          <span className="caption-4 rounded-lg bg-indigo-500/15 px-2.5 py-0.5 font-medium text-indigo-400">
                            {c.category}
                          </span>
                        )}
                        {c.city && (
                          <span className="caption-4 inline-flex items-center gap-1 text-[var(--text-secondary)]">
                            <MapPin className="h-3.5 w-3.5 text-teal-400" />
                            {c.city}
                          </span>
                        )}
                      </div>
                      <h3 className="title-3 mt-2.5 text-[var(--text-primary)]">
                        {c.name}
                      </h3>
                      <p className="body-6 mt-1.5 text-[var(--text-secondary)]">
                        {c.description ||
                          "Community circle open for voluntary participation."}
                      </p>
                    </div>

                    <div className="surface-elevated mt-4 flex items-center justify-between gap-2 rounded-xl px-3 py-2">
                      <span className="caption-5 text-[var(--text-secondary)]">
                        {c.availability?.days?.length
                          ? c.availability.days.join(", ").toUpperCase()
                          : "Flexible schedule"}
                      </span>
                      <div className="flex items-center gap-2">
                        {canManageMembers && (
                          <button
                            type="button"
                            onClick={() => loadDirectoryMembers(c, "active")}
                            className="button-xsm rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-[var(--text-secondary)] transition-colors hover:border-teal-400 hover:text-teal-400"
                          >
                            Members
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyId === c.id}
                          onClick={() => handleToggleMembership(c.id, joined)}
                          className={`button-xsm rounded-lg px-3 py-1.5 transition-colors duration-300 ${
                            joined
                              ? "bg-[var(--bg-muted)] text-emerald-400"
                              : "bg-teal-500 text-black hover:bg-teal-400"
                          }`}
                        >
                          {busyId === c.id ? (
                            "..."
                          ) : joined ? (
                            <span className="inline-flex items-center gap-1">
                              <UserCheck className="h-3.5 w-3.5" /> Joined
                            </span>
                          ) : (
                            "Join"
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      {/* External Public Organizations (Verified Directory — Separate from INVISIBLE Communities) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Buildings className="h-4 w-4 text-indigo-400" weight="duotone" />
              <h2 className="title-4 uppercase tracking-wider text-[var(--text-secondary)]">
                External Public Organizations (
                {filteredExternalListings.length})
              </h2>
            </div>
            <p className="caption-5 mt-1 max-w-3xl text-[var(--text-secondary)]">
              Independent local organizations, NGOs, libraries, and sports clubs
              verified from public sources. These are not INVISIBLE-created
              communities or official partners unless explicitly labeled.
            </p>
          </div>

          <span
            className={`caption-5 rounded-lg px-2.5 py-1 ${
              sessionMode === "live"
                ? "bg-emerald-500/15 text-emerald-400"
                : "bg-[var(--bg-elevated)] text-amber-400"
            }`}
          >
            {sessionMode === "live"
              ? "Live API directory"
              : "Offline Pilot Preview (14 NCR listings)"}
          </span>
        </div>

        {filteredExternalListings.length === 0 ? (
          <div className="surface-card rounded-2xl p-6 text-center">
            <p className="title-3 text-[var(--text-primary)]">
              No external organizations match your current filters
            </p>
            <p className="body-6 mt-1 text-[var(--text-secondary)]">
              Reset the city, organization type, or search filter to view more
              verified listings.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {filteredExternalListings.map((r, idx) => {
              const isDirectorySource =
                r.organization_kind === "community_directory" ||
                Boolean(r.website?.includes("meetup.com"));
              const ctaUrl = r.website || r.source_url;
              const ctaLabel = isDirectorySource
                ? "Visit Source"
                : "Visit Official Website";
              const photo = getCommunityPhoto(
                {
                  id: r.id,
                  name: r.name,
                  category: r.category,
                  external_slug: r.external_slug,
                },
                idx
              );

              return (
                <motion.article
                  key={r.external_slug || r.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: Math.min(idx * 0.03, 0.2),
                    ease: BASE_EASE,
                  }}
                  className="surface-card flex flex-col overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:flex-row"
                >
                  <CommunityCardImage src={photo.src} alt={photo.alt} />

                  <div className="flex min-w-0 flex-1 flex-col justify-between p-5">
                    <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="caption-5 rounded-md bg-indigo-500/15 px-2 py-0.5 font-medium text-indigo-400">
                          External Public Listing
                        </span>
                        {r.verification_status === "verified" ? (
                          <span className="caption-5 inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-emerald-400">
                            <ShieldCheck className="h-3 w-3" weight="fill" />
                            Verified
                          </span>
                        ) : r.verification_status === "partial" ? (
                          <span className="caption-5 inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-amber-400">
                            <Clock className="h-3 w-3" />
                            Partial
                          </span>
                        ) : (
                          <span className="caption-5 rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-secondary)]">
                            Needs verification
                          </span>
                        )}
                        {r.is_official_partner === true && (
                          <span className="caption-5 rounded-md bg-teal-500/15 px-2 py-0.5 text-teal-400">
                            Official Partner
                          </span>
                        )}
                      </div>

                      {r.city && (
                        <span className="caption-4 inline-flex items-center gap-1 text-[var(--text-secondary)]">
                          <MapPin className="h-3.5 w-3.5 text-teal-400" />
                          {r.city}
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {r.category && (
                        <span className="caption-5 rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-primary)]">
                          {r.category}
                        </span>
                      )}
                      {r.organization_kind && (
                        <span className="caption-5 rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-secondary)]">
                          {formatOrgKind(r.organization_kind)}
                        </span>
                      )}
                    </div>

                    <h3 className="title-3 mt-3 text-[var(--text-primary)]">
                      {r.name}
                    </h3>
                    {r.description && (
                      <p className="body-6 mt-2 text-[var(--text-secondary)]">
                        {r.description}
                      </p>
                    )}
                  </div>

                  <div className="surface-elevated mt-4 space-y-2 rounded-xl p-3.5">
                    {r.address && (
                      <p className="caption-4 flex items-start gap-2 text-[var(--text-secondary)]">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
                        <span>{r.address}</span>
                      </p>
                    )}
                    {r.contact_info && (
                      <p className="caption-4 flex items-start gap-2 text-[var(--text-secondary)]">
                        <Phone className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                        <span>{r.contact_info}</span>
                      </p>
                    )}
                    {r.volunteer_info && (
                      <p className="caption-4 flex items-start gap-2 text-[var(--text-primary)]">
                        <Handshake
                          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                          weight="duotone"
                        />
                        <span>{r.volunteer_info}</span>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                      <div className="caption-5 text-[var(--text-secondary)]">
                        {r.verified_at
                          ? `Verified ${r.verified_at.slice(0, 10)}`
                          : "Verification date unavailable"}
                        {r.source_url && (
                          <>
                            {" · "}
                            <a
                              href={r.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-teal-400 hover:underline"
                            >
                              Source
                            </a>
                          </>
                        )}
                      </div>

                      {ctaUrl && (
                        <a
                          href={ctaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="button-xsm inline-flex items-center gap-1.5 rounded-lg bg-teal-500 px-3 py-1.5 text-black transition-colors hover:bg-teal-400"
                        >
                          <span>{ctaLabel}</span>
                          <ArrowSquareOut className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      {/* INVISIBLE Curated Support Hub Resources */}
      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-emerald-400" weight="duotone" />
            <h2 className="title-4 uppercase tracking-wider text-[var(--text-secondary)]">
              Support Hub local and accessible resources (
              {filteredCuratedResources.length})
            </h2>
          </div>
          {sessionMode === "demo" && (
            <span className="caption-5 rounded-md bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[var(--text-secondary)]">
              Demo Sandbox Samples
            </span>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {filteredCuratedResources.map((r) => (
            <article
              key={r.id}
              className="surface-card flex flex-col justify-between rounded-2xl p-6"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="caption-5 rounded-md bg-emerald-500/15 px-2 py-0.5 text-emerald-400">
                      INVISIBLE Support Hub
                    </span>
                    <span className="caption-4 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[var(--text-primary)]">
                      {r.category || "Resource"}
                    </span>
                  </div>
                  {r.city && (
                    <span className="caption-4 inline-flex items-center gap-1 text-[var(--text-secondary)]">
                      <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                      {r.city}
                    </span>
                  )}
                </div>

                <h3 className="title-3 mt-3 text-[var(--text-primary)]">
                  {r.name}
                </h3>
                <p className="body-6 mt-2 text-[var(--text-secondary)]">
                  {r.description}
                </p>
              </div>

              <div className="surface-elevated mt-4 space-y-2 rounded-xl p-3">
                {r.address && (
                  <p className="caption-4 flex items-center gap-2 text-[var(--text-secondary)]">
                    <MapPin className="h-4 w-4 shrink-0 text-teal-400" />
                    <span>{r.address}</span>
                  </p>
                )}
                {r.contact_info && (
                  <p className="caption-4 flex items-center gap-2 text-[var(--text-secondary)]">
                    <Phone className="h-4 w-4 shrink-0 text-indigo-400" />
                    <span>{r.contact_info}</span>
                  </p>
                )}
                {r.website && (
                  <a
                    href={r.website}
                    target="_blank"
                    rel="noreferrer"
                    className="button-xsm inline-flex items-center gap-1.5 pt-1 text-teal-400 hover:underline"
                  >
                    <span>Visit resource portal</span>
                    <ArrowSquareOut className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Authorized Community Member Directory & Attendance Recording Modal */}
      <AnimatePresence>
        {directoryCommunity && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="member-directory-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDirectoryCommunity(null)}
              className="fixed inset-0 bg-black/70"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.28, ease: BASE_EASE }}
              className="surface-card relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-6"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="caption-4 inline-flex items-center gap-1.5 text-teal-400">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Privacy-safe member roster (creator / admin only)</span>
                  </div>
                  <h2
                    id="member-directory-title"
                    className="title-1 mt-1 text-[var(--text-primary)]"
                  >
                    {directoryCommunity.name}
                  </h2>
                  <p className="caption-5 mt-1 text-[var(--text-secondary)]">
                    Displays only member handles, display names, and membership
                    status. Emails, private check-ins, and support requests are
                    never exposed.
                  </p>
                </div>

                <button
                  type="button"
                  aria-label="Close member directory"
                  onClick={() => setDirectoryCommunity(null)}
                  className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Filter Tabs */}
              <div className="mt-4 flex flex-wrap gap-2">
                {(["active", "left", "all"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => loadDirectoryMembers(directoryCommunity, st)}
                    className={`button-xsm rounded-lg px-3 py-1.5 capitalize transition-colors ${
                      memberStatusFilter === st
                        ? "bg-teal-500 text-black"
                        : "surface-elevated text-[var(--text-secondary)]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {/* Roster Body */}
              <div className="mt-5 space-y-3">
                {directoryLoading ? (
                  <p className="body-6 py-4 text-[var(--text-secondary)]">
                    Loading community members...
                  </p>
                ) : directoryError ? (
                  <p
                    role="alert"
                    className="caption-4 rounded-xl border border-rose-500/40 bg-[var(--bg-elevated)] p-4 text-rose-400"
                  >
                    {directoryError}
                  </p>
                ) : directoryMembers.length === 0 ? (
                  <p className="body-6 surface-elevated rounded-xl p-4 text-[var(--text-secondary)]">
                    No members match the &ldquo;{memberStatusFilter}&rdquo; filter.
                  </p>
                ) : (
                  directoryMembers.map((member) => (
                    <div
                      key={member.membership_id}
                      className="surface-elevated rounded-xl p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="body-5 text-[var(--text-primary)]">
                              {member.display_name || `@${member.username}`}
                            </span>
                            <span className="caption-5 text-[var(--text-secondary)]">
                              @{member.username}
                            </span>
                            <span
                              className={`caption-5 rounded-md px-2 py-0.5 uppercase ${
                                member.status === "active"
                                  ? "bg-emerald-500/15 text-emerald-400"
                                  : "bg-[var(--bg-muted)] text-[var(--text-secondary)]"
                              }`}
                            >
                              {member.status}
                            </span>
                          </div>
                          <p className="caption-5 mt-1 text-[var(--text-secondary)]">
                            Joined {member.joined_at.slice(0, 10)}
                            {member.left_at
                              ? ` · Left ${member.left_at.slice(0, 10)}`
                              : ""}
                          </p>
                        </div>

                        {member.status === "active" && (
                          <button
                            type="button"
                            onClick={() => {
                              setRecordingMemberId(
                                recordingMemberId === member.user_id
                                  ? null
                                  : member.user_id
                              );
                              setActivityTitle(
                                `${directoryCommunity.name} Meetup`
                              );
                            }}
                            className="button-xsm inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-black hover:bg-emerald-400"
                          >
                            <CalendarCheck className="h-3.5 w-3.5" />
                            <span>
                              {recordingMemberId === member.user_id
                                ? "Cancel"
                                : "Record attendance"}
                            </span>
                          </button>
                        )}
                      </div>

                      {recordingMemberId === member.user_id && (
                        <form
                          onSubmit={handleRecordAttendance}
                          className="mt-4 space-y-3 border-t border-[var(--border-subtle)] pt-3"
                        >
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <label className="caption-5 mb-1 block text-[var(--text-secondary)]">
                                Activity title
                              </label>
                              <input
                                type="text"
                                required
                                minLength={3}
                                maxLength={150}
                                value={activityTitle}
                                onChange={(e) =>
                                  setActivityTitle(e.target.value)
                                }
                                placeholder="Thursday library study circle"
                                className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[var(--text-primary)]"
                              />
                            </div>
                            <div>
                              <label className="caption-5 mb-1 block text-[var(--text-secondary)]">
                                Activity date
                              </label>
                              <input
                                type="date"
                                required
                                value={activityDate}
                                onChange={(e) =>
                                  setActivityDate(e.target.value)
                                }
                                className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[var(--text-primary)]"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="caption-5 mb-1 block text-[var(--text-secondary)]">
                              Optional note (visible to participant)
                            </label>
                            <input
                              type="text"
                              maxLength={500}
                              value={activityNotes}
                              onChange={(e) => setActivityNotes(e.target.value)}
                              placeholder="Met in person at reading table B"
                              className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-[var(--text-primary)]"
                            />
                          </div>
                          <button
                            type="submit"
                            disabled={recordingAttendance}
                            className="button-xsm rounded-lg bg-teal-500 px-3 py-1.5 text-black hover:bg-teal-400 disabled:opacity-50"
                          >
                            {recordingAttendance
                              ? "Saving..."
                              : "Submit attendance for user confirmation"}
                          </button>
                        </form>
                      )}
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
