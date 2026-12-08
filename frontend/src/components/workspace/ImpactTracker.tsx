"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Calendar,
  ChartBar,
  CheckCircle,
  Clock,
  Handshake,
  ShieldCheck,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { invisibleApi } from "@/lib/api";

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function ImpactTracker() {
  const {
    impactSummary,
    participations,
    supportRequests,
    communities,
    refreshAll,
    notify,
  } = useApp();
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [selectedRequestId, setSelectedRequestId] = useState<string>("");
  const [fulfillNote, setFulfillNote] = useState("");
  const [fulfillCommunityId, setFulfillCommunityId] = useState<string>("");
  const [fulfillError, setFulfillError] = useState<string | null>(null);
  const [fulfilling, setFulfilling] = useState(false);

  if (!impactSummary) return null;

  const openRequests = supportRequests.filter((r) => r.status === "open");

  const stages = [
    {
      stage: "01",
      label: "Active signups",
      primary: impactSummary.signups.active_registered_users,
      detail: `${impactSummary.signups.total_registered_accounts} total accounts`,
      barColor: "bg-indigo-500",
    },
    {
      stage: "02",
      label: "Active memberships",
      primary: impactSummary.memberships.active_memberships,
      detail: `${impactSummary.memberships.total_membership_records} membership records`,
      barColor: "bg-indigo-400",
    },
    {
      stage: "03",
      label: "Explainable matches",
      primary: impactSummary.matches.unique_user_community_matches,
      detail: `${impactSummary.matches.unique_users_matched} unique users matched`,
      barColor: "bg-teal-500",
    },
    {
      stage: "04",
      label: "Confirmed participation",
      primary: impactSummary.participation.confirmed_participations,
      detail: `${impactSummary.participation.pending_confirmation_records} awaiting confirmation`,
      barColor: "bg-teal-400",
    },
    {
      stage: "05",
      label: "Verified fulfilled support",
      primary: impactSummary.fulfilled_requests.confirmed_fulfilled_requests,
      detail: `${impactSummary.fulfilled_requests.open_support_requests} open requests`,
      barColor: "bg-emerald-500",
    },
  ];

  const maxVal = Math.max(...stages.map((s) => s.primary), 1);

  const handleConfirmAttendance = async (id: number) => {
    setConfirmingId(id);
    try {
      await invisibleApi.confirmParticipation(id);
      await refreshAll();
      notify("Participation confirmed. Impact metrics updated.", "emerald");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Could not confirm attendance.",
        "coral"
      );
    } finally {
      setConfirmingId(null);
    }
  };

  const handleFulfillSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFulfillError(null);
    const idNum = Number(selectedRequestId || openRequests[0]?.id);
    if (!idNum || Number.isNaN(idNum)) {
      setFulfillError("Select or enter a valid support request ID.");
      return;
    }
    if (fulfillNote.trim().length < 5) {
      setFulfillError("Fulfillment note must be at least 5 characters.");
      return;
    }
    setFulfilling(true);
    try {
      await invisibleApi.fulfillSupportRequest(
        idNum,
        fulfillNote.trim(),
        fulfillCommunityId ? Number(fulfillCommunityId) : null
      );
      setFulfillNote("");
      setSelectedRequestId("");
      setFulfillCommunityId("");
      await refreshAll();
      notify(
        `Support request #${idNum} marked fulfilled. Awaiting owner confirmation.`,
        "emerald"
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not fulfill support request.";
      setFulfillError(msg);
      notify(msg, "coral");
    } finally {
      setFulfilling(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 5-Stage Funnel Visualization (animating scaleX transform only per B7) */}
      <section className="surface-card rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="caption-3 inline-flex items-center gap-1.5 text-emerald-400">
              <ChartBar className="h-4 w-4" weight="duotone" />
              <span>Real Connection Impact Tracker</span>
            </div>
            <h2 className="heading-5 mt-1 text-[var(--text-primary)]">
              Five stage connection funnel
            </h2>
            <p className="body-6 mt-2 max-w-[680px] text-[var(--text-secondary)]">
              {impactSummary.methodology_note}
            </p>
          </div>
          <span className="caption-3 inline-flex items-center gap-1.5 rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            Dual verified outcomes
          </span>
        </div>

        <div className="mt-8 space-y-4">
          {stages.map((s, idx) => {
            const ratio = Math.max(0.12, s.primary / maxVal);
            return (
              <div key={s.stage} className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="caption-3 font-mono text-teal-400">
                      {s.stage}
                    </span>
                    <span className="title-4 text-[var(--text-primary)]">
                      {s.label}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-3">
                    <span className="caption-5 hidden text-[var(--text-secondary)] sm:inline">
                      {s.detail}
                    </span>
                    <span className="title-3 font-mono text-[var(--text-primary)]">
                      {s.primary}
                    </span>
                  </div>
                </div>

                <div className="surface-elevated h-4 w-full overflow-hidden rounded-full p-1">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: ratio }}
                    transition={{
                      duration: 0.7,
                      delay: idx * 0.08,
                      ease: BASE_EASE,
                    }}
                    style={{ transformOrigin: "left center" }}
                    className={`h-full w-full rounded-full ${s.barColor}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Support: Request and Fulfill (Organizer / Helper Action) */}
      <section className="surface-card rounded-2xl p-6">
        <div className="caption-3 flex items-center gap-2 text-emerald-400">
          <Handshake className="h-4 w-4" weight="duotone" />
          <span>Support fulfillment</span>
        </div>
        <h3 className="title-1 mt-1 text-[var(--text-primary)]">
          Connect open requests to a helpful community
        </h3>
        <p className="caption-5 mt-1 text-[var(--text-secondary)]">
          Fulfillment stays unverified until the requester confirms it genuinely
          helped.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-6">
            <h4 className="caption-3 text-[var(--text-secondary)]">
              Open requests ({openRequests.length})
            </h4>
            {openRequests.length === 0 ? (
              <p className="body-6 surface-elevated rounded-xl p-4 text-[var(--text-secondary)]">
                All visible open requests have been matched or fulfilled.
              </p>
            ) : (
              openRequests.map((req) => (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => setSelectedRequestId(String(req.id))}
                  className={`surface-elevated block w-full rounded-xl p-4 text-left transition-colors duration-200 ${
                    selectedRequestId === String(req.id)
                      ? "border-emerald-500"
                      : "hover:bg-[var(--bg-muted)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="caption-3 text-teal-400">
                      #{req.id} · {req.category || "General support"}
                    </span>
                    <span className="caption-5 text-[var(--text-secondary)]">
                      {req.city || "Any city"}
                    </span>
                  </div>
                  <p className="body-6 mt-1.5 text-[var(--text-primary)]">
                    {req.description}
                  </p>
                </button>
              ))
            )}
          </div>

          <form
            onSubmit={handleFulfillSubmit}
            noValidate
            className="surface-elevated space-y-4 rounded-xl p-5 lg:col-span-6"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="caption-4 mb-1 block text-[var(--text-secondary)]">
                  Request ID
                </label>
                <input
                  type="number"
                  min={1}
                  value={selectedRequestId || (openRequests[0]?.id ?? "")}
                  onChange={(e) => setSelectedRequestId(e.target.value)}
                  placeholder="201"
                  className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="caption-4 mb-1 block text-[var(--text-secondary)]">
                  Linked community (optional)
                </label>
                <select
                  value={fulfillCommunityId}
                  onChange={(e) => setFulfillCommunityId(e.target.value)}
                  className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-primary)]"
                >
                  <option value="">None selected</option>
                  {communities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="caption-4 mb-1 block text-[var(--text-secondary)]">
                How was this request fulfilled? (min 5 chars)
              </label>
              <textarea
                rows={3}
                value={fulfillNote}
                onChange={(e) => setFulfillNote(e.target.value)}
                placeholder="Example: Paired with Bavaria Language Tandem table for Saturday afternoon."
                className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-primary)]"
              />
            </div>

            {fulfillError && (
              <p
                role="alert"
                className="caption-4 rounded-lg border border-rose-500/40 bg-[var(--bg-surface)] px-3 py-2 text-rose-400"
              >
                {fulfillError}
              </p>
            )}

            <button
              type="submit"
              disabled={fulfilling}
              className="button-md w-full rounded-lg bg-emerald-500 px-3 py-2 text-black transition-transform duration-200 hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-50"
            >
              {fulfilling ? "Submitting..." : "Mark fulfilled with evidence"}
            </button>
          </form>
        </div>
      </section>

      {/* Participant Attendance Confirmation Queue */}
      <section className="surface-card rounded-2xl p-6">
        <div className="caption-3 flex items-center gap-2 text-teal-400">
          <Handshake className="h-4 w-4" weight="duotone" />
          <span>Participation records</span>
        </div>
        <h3 className="title-1 mt-1 text-[var(--text-primary)]">
          Confirm attendance
        </h3>

        {participations.length === 0 ? (
          <p className="body-6 mt-3 text-[var(--text-secondary)]">
            No community attendance records awaiting confirmation.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {participations.map((p) => (
              <article key={p.id} className="surface-elevated rounded-xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h4 className="title-4 text-[var(--text-primary)]">
                      {p.activity_title}
                    </h4>
                    <p className="caption-4 mt-1 inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                      <Calendar className="h-3.5 w-3.5 text-teal-400" />
                      <span>{p.activity_date}</span>
                    </p>
                  </div>
                  {p.user_confirmed ? (
                    <span className="caption-3 inline-flex items-center gap-1 rounded-lg bg-[var(--bg-muted)] px-2.5 py-1 text-emerald-400">
                      <CheckCircle className="h-3.5 w-3.5" />
                      Confirmed
                    </span>
                  ) : (
                    <span className="caption-3 inline-flex items-center gap-1 rounded-lg bg-[var(--bg-muted)] px-2.5 py-1 text-amber-400">
                      <Clock className="h-3.5 w-3.5" />
                      Awaiting you
                    </span>
                  )}
                </div>

                {p.notes && (
                  <p className="body-6 mt-2 text-[var(--text-secondary)]">
                    {p.notes}
                  </p>
                )}

                {!p.user_confirmed && (
                  <button
                    type="button"
                    disabled={confirmingId === p.id}
                    onClick={() => handleConfirmAttendance(p.id)}
                    className="button-sm mt-4 w-full rounded-lg bg-emerald-500 px-3 py-2 text-black transition-transform duration-300 hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-50"
                  >
                    {confirmingId === p.id
                      ? "Confirming..."
                      : "Confirm I attended"}
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
