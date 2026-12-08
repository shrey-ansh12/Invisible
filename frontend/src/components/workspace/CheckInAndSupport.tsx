"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle,
  Eye,
  EyeSlash,
  Handshake,
  LockKey,
  PaperPlaneTilt,
  Shield,
  ThumbsDown,
  ThumbsUp,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { invisibleApi } from "@/lib/api";

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const CALM_MOODS = [
  "Hopeful and adjusting",
  "Looking for quiet focus",
  "Energized to meet peers",
  "Overwhelmed and seeking calm support",
  "Curious and open",
];

const SUPPORT_CATEGORIES = [
  "University Onboarding",
  "Language Tandem",
  "Digital Assistance",
  "Study Buddy",
  "Accessible Community",
  "Peer Support",
];

export function CheckInAndSupport() {
  const { checkins, supportRequests, preferences, refreshAll, notify } =
    useApp();

  const [mood, setMood] = useState(CALM_MOODS[0]);
  const [interests, setInterests] = useState("Study Buddy, German Language");
  const [need, setNeed] = useState("");
  const [isPrivate, setIsPrivate] = useState<boolean>(
    preferences?.default_checkin_private ?? true
  );
  const [submittingCheckin, setSubmittingCheckin] = useState(false);

  const [reqCategory, setReqCategory] = useState(SUPPORT_CATEGORIES[0]);
  const [reqCity, setReqCity] = useState("Munich");
  const [reqDesc, setReqDesc] = useState("");
  const [reqError, setReqError] = useState<string | null>(null);
  const [isAnon, setIsAnon] = useState(true);
  const [submittingReq, setSubmittingReq] = useState(false);

  const handleCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingCheckin(true);
    try {
      await invisibleApi.createCheckin({
        mood,
        interests: interests || null,
        connection_need: need || null,
        is_private: isPrivate,
      });
      setNeed("");
      await refreshAll();
      notify(
        isPrivate
          ? "Private check in saved for your view only."
          : "Check in saved for consented matching.",
        "teal"
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to save check in.",
        "coral"
      );
    } finally {
      setSubmittingCheckin(false);
    }
  };

  const handleSupportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqError(null);
    if (reqDesc.trim().length < 10) {
      setReqError("Describe your support request using at least 10 characters.");
      return;
    }
    setSubmittingReq(true);
    try {
      await invisibleApi.createSupportRequest({
        category: reqCategory,
        city: reqCity || null,
        description: reqDesc.trim(),
        is_anonymous: isAnon,
      });
      setReqDesc("");
      await refreshAll();
      notify("Support request submitted.", "emerald");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to submit support request.";
      setReqError(msg);
      notify(msg, "coral");
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleConfirmFulfillment = async (id: number, confirmed: boolean) => {
    try {
      await invisibleApi.confirmSupportFulfillment(id, confirmed);
      await refreshAll();
      notify(
        confirmed
          ? "Support fulfillment verified."
          : "Support request returned to open status.",
        confirmed ? "emerald" : "amber"
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Could not update confirmation.",
        "coral"
      );
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Voluntary Check-in Panel */}
      <div className="space-y-6">
        <form onSubmit={handleCheckin} className="surface-card rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="caption-3 inline-flex items-center gap-1.5 text-teal-400">
                <LockKey className="h-4 w-4" weight="duotone" />
                <span>Voluntary check in</span>
              </span>
              <h2 className="heading-6 mt-1 text-[var(--text-primary)]">
                How would you like to connect today?
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setIsPrivate((v) => !v)}
              className={`button-xsm surface-elevated flex items-center gap-2 rounded-lg px-3 py-1.5 transition-colors duration-300 ${
                isPrivate ? "text-indigo-400" : "text-teal-400"
              }`}
            >
              <motion.span
                key={isPrivate ? "locked" : "shared"}
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.3, ease: BASE_EASE }}
              >
                {isPrivate ? (
                  <EyeSlash className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </motion.span>
              <span>{isPrivate ? "Private (only you)" : "Shared for match"}</span>
            </button>
          </div>

          <div className="mt-6 space-y-4">
            <div>
              <span className="caption-4 mb-2 block text-[var(--text-secondary)]">
                Current state (never scored or labeled)
              </span>
              <div className="flex flex-wrap gap-2">
                {CALM_MOODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMood(m)}
                    className={`button-xsm rounded-lg px-3 py-1.5 transition-colors duration-300 ${
                      mood === m
                        ? "bg-teal-500 text-black"
                        : "surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="caption-4 mb-1 block text-[var(--text-secondary)]">
                Interests or topics
              </label>
              <input
                type="text"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="caption-4 mb-1 block text-[var(--text-secondary)]">
                What connection feels comfortable right now?
              </label>
              <textarea
                rows={2}
                value={need}
                onChange={(e) => setNeed(e.target.value)}
                placeholder="Example: A quiet 45 minute library study session or language coffee."
                className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
              />
            </div>

            <button
              type="submit"
              disabled={submittingCheckin}
              className="button-md flex w-full items-center justify-center gap-2 rounded-lg bg-teal-500 px-3 py-2 text-black transition-transform duration-300 hover:bg-teal-400 active:scale-[0.98] disabled:opacity-50"
            >
              <PaperPlaneTilt className="h-4 w-4" weight="bold" />
              <span>
                {submittingCheckin ? "Saving..." : "Save voluntary check in"}
              </span>
            </button>
          </div>
        </form>

        <section className="surface-card rounded-2xl p-6">
          <h3 className="title-3 text-[var(--text-primary)]">
            Your check in journal ({checkins.length})
          </h3>
          {checkins.length === 0 ? (
            <p className="body-6 mt-3 text-[var(--text-secondary)]">
              No check ins saved yet. Use the form above to record your first
              private check in.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {checkins.map((c) => (
                <div key={c.id} className="surface-elevated rounded-xl p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="caption-3 text-teal-400">
                      {c.mood || "Voluntary check in"}
                    </span>
                    <span
                      className={`caption-4 inline-flex items-center gap-1 rounded-lg bg-[var(--bg-muted)] px-2 py-0.5 ${
                        c.is_private ? "text-indigo-400" : "text-emerald-400"
                      }`}
                    >
                      {c.is_private ? (
                        <>
                          <LockKey className="h-3 w-3" /> Private
                        </>
                      ) : (
                        "Shared for match"
                      )}
                    </span>
                  </div>
                  {c.connection_need && (
                    <p className="body-6 mt-2 text-[var(--text-primary)]">
                      {c.connection_need}
                    </p>
                  )}
                  {c.interests && (
                    <p className="caption-5 mt-1 text-[var(--text-secondary)]">
                      Topics: {c.interests}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Anonymous Support Request Panel */}
      <div className="space-y-6">
        <form
          onSubmit={handleSupportSubmit}
          noValidate
          className="surface-card rounded-2xl p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="caption-3 inline-flex items-center gap-1.5 text-emerald-400">
                <Handshake className="h-4 w-4" weight="duotone" />
                <span>Anonymous support request</span>
              </span>
              <h2 className="heading-6 mt-1 text-[var(--text-primary)]">
                Ask for help without exposure
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setIsAnon((v) => !v)}
              className={`button-xsm surface-elevated flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors duration-300 ${
                isAnon ? "text-emerald-400" : "text-[var(--text-secondary)]"
              }`}
            >
              <Shield className="h-4 w-4" />
              <span>{isAnon ? "Anonymous identity on" : "Standard request"}</span>
            </button>
          </div>

          <div className="mt-6 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="caption-4 mb-1 block text-[var(--text-secondary)]">
                  Need category (pick or type any need)
                </label>
                <input
                  type="text"
                  value={reqCategory}
                  onChange={(e) => setReqCategory(e.target.value)}
                  placeholder="Any support need..."
                  className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {SUPPORT_CATEGORIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setReqCategory(c)}
                      className={`button-xsm rounded-md px-2 py-1 transition-colors duration-200 ${
                        reqCategory === c
                          ? "bg-emerald-500 text-black"
                          : "surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="caption-4 mb-1 block text-[var(--text-secondary)]">
                  City (optional)
                </label>
                <input
                  type="text"
                  value={reqCity}
                  onChange={(e) => setReqCity(e.target.value)}
                  placeholder="Munich"
                  className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="caption-4 mb-1 block text-[var(--text-secondary)]">
                Describe what support or peer connection helps (min 10 chars)
              </label>
              <textarea
                rows={3}
                required
                minLength={10}
                value={reqDesc}
                onChange={(e) => setReqDesc(e.target.value)}
                placeholder="Example: Just arrived for university and looking for help understanding city registration and local study groups."
                className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
              />
            </div>

            {reqError && (
              <p
                role="alert"
                className="caption-4 rounded-lg border border-rose-500/40 bg-[var(--bg-elevated)] px-3 py-2 text-rose-400"
              >
                {reqError}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingReq}
              className="button-md flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-3 py-2 text-black transition-transform duration-300 hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-50"
            >
              <Shield className="h-4 w-4" weight="bold" />
              <span>
                {submittingReq
                  ? "Submitting..."
                  : "Submit anonymous support request"}
              </span>
            </button>
          </div>
        </form>

        <section className="surface-card rounded-2xl p-6">
          <h3 className="title-3 text-[var(--text-primary)]">
            Your support requests ({supportRequests.length})
          </h3>
          {supportRequests.length === 0 ? (
            <p className="body-6 mt-3 text-[var(--text-secondary)]">
              No support requests submitted yet.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {supportRequests.map((req) => {
                const awaitingOwner =
                  (req.status === "fulfilled" || Boolean(req.fulfillment_note)) &&
                  !req.user_confirmed_fulfillment;
                return (
                  <div key={req.id} className="surface-elevated rounded-xl p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="caption-3 text-emerald-400">
                        {req.category || "General support"}
                        {req.city ? ` · ${req.city}` : ""}
                      </span>
                      <div className="flex items-center gap-2">
                        {req.is_anonymous && (
                          <span className="caption-4 rounded-lg bg-[var(--bg-muted)] px-2 py-0.5 text-indigo-400">
                            Anonymous
                          </span>
                        )}
                        <span className="caption-4 rounded-lg bg-[var(--bg-muted)] px-2 py-0.5 uppercase text-teal-400">
                          {req.status.replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>
                    <p className="body-6 mt-2 text-[var(--text-primary)]">
                      {req.description}
                    </p>

                    {req.fulfillment_note && (
                      <div className="mt-3 rounded-lg border border-emerald-500/30 bg-[var(--bg-surface)] p-3">
                        <p className="caption-4 text-emerald-400">
                          <strong>Organizer note:</strong> {req.fulfillment_note}
                        </p>
                      </div>
                    )}

                    {awaitingOwner && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-surface)] p-3">
                        <span className="caption-4 text-[var(--text-secondary)]">
                          Did this help you?
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleConfirmFulfillment(req.id, true)}
                            className="button-xsm inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-black"
                          >
                            <ThumbsUp className="h-3.5 w-3.5" /> Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirmFulfillment(req.id, false)}
                            className="button-xsm surface-elevated inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-rose-400"
                          >
                            <ThumbsDown className="h-3.5 w-3.5" /> Still open
                          </button>
                        </div>
                      </div>
                    )}

                    {req.user_confirmed_fulfillment && (
                      <p className="caption-4 mt-3 inline-flex items-center gap-1 text-emerald-400">
                        <CheckCircle className="h-4 w-4" />
                        Confirmed fulfilled by you
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
