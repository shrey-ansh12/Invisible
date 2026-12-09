"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowSquareOut,
  BookOpen,
  MagnifyingGlass,
  MapPin,
  Phone,
  Plus,
  UserCheck,
  UsersThree,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { invisibleApi } from "@/lib/api";
import { getCommunityPhoto } from "@/lib/community-photos";

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function SupportHubAndCommunities() {
  const { communities, memberships, resources, refreshAll, notify } = useApp();

  const [query, setQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("ALL");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [city, setCity] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  const joinedIds = new Set(memberships.map((m) => m.community_id));
  const cities = Array.from(
    new Set([
      ...communities.map((c) => c.city).filter(Boolean),
      ...resources.map((r) => r.city).filter(Boolean),
    ])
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

  const filteredResources = resources.filter((r) => {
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
        <div className="mb-4 flex items-center gap-2">
          <UsersThree className="h-4 w-4 text-teal-400" weight="duotone" />
          <h2 className="title-4 uppercase tracking-wider text-[var(--text-secondary)]">
            Active communities and buddy circles ({filteredCommunities.length})
          </h2>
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
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredCommunities.map((c, idx) => {
              const joined = joinedIds.has(c.id);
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
                  className="surface-card flex flex-col justify-between overflow-hidden rounded-2xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div>
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      className="aspect-[16/10] w-full object-cover"
                    />
                    <div className="p-6 pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {c.category && (
                          <span className="caption-4 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-0.5 text-indigo-400">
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
                      <h3 className="title-3 mt-3 text-[var(--text-primary)]">
                        {c.name}
                      </h3>
                      <p className="body-6 mt-2 text-[var(--text-secondary)]">
                        {c.description ||
                          "Community circle open for voluntary participation."}
                      </p>
                    </div>
                  </div>

                  <div className="p-6 pt-4">
                    <div className="surface-elevated flex items-center justify-between rounded-xl px-3 py-2">
                      <span className="caption-5 text-[var(--text-secondary)]">
                        {c.availability?.days?.length
                          ? c.availability.days.join(", ").toUpperCase()
                          : "Flexible schedule"}
                      </span>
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
                </motion.article>
              );
            })}
          </div>
        )}
      </section>

      {/* Support Hub Resources */}
      <section>
        <div className="mb-4 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-emerald-400" weight="duotone" />
          <h2 className="title-4 uppercase tracking-wider text-[var(--text-secondary)]">
            Support Hub local and accessible resources (
            {filteredResources.length})
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {filteredResources.map((r) => (
            <article
              key={r.id}
              className="surface-card flex flex-col justify-between rounded-2xl p-6"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="caption-4 rounded-lg bg-[var(--bg-elevated)] px-2.5 py-0.5 text-emerald-400">
                    {r.category || "Resource"}
                  </span>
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
    </div>
  );
}
