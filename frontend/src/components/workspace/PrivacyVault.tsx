"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ClockCounterClockwise,
  DownloadSimple,
  LockKey,
  ShieldCheck,
  Trash,
  WarningOctagon,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { invisibleApi } from "@/lib/api";
import { AccountDeletionPolicyResponse } from "@/lib/types";

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function PrivacyVault() {
  const {
    consents,
    consentHistory,
    preferences,
    refreshAll,
    notify,
    signOut,
  } = useApp();

  const [policy, setPolicy] = useState<AccountDeletionPolicyResponse | null>(
    null
  );
  const [deletePhrase, setDeletePhrase] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    invisibleApi.getDeletionPolicy().then(setPolicy).catch(() => null);
  }, []);

  const handleConsentToggle = async (
    category: "interest_matching" | "aggregated_insights",
    current: boolean
  ) => {
    try {
      await invisibleApi.updateConsents({ [category]: !current });
      await refreshAll();
      notify(
        `${category.replace("_", " ")} consent ${
          !current ? "granted" : "withdrawn"
        }.`,
        !current ? "emerald" : "amber"
      );
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to update consent.",
        "coral"
      );
    }
  };

  const handleToggleDefaultPrivate = async () => {
    if (!preferences) return;
    try {
      await invisibleApi.updatePrivacyPreferences({
        default_checkin_private: !preferences.default_checkin_private,
      });
      await refreshAll();
      notify("Default check in privacy updated.", "teal");
    } catch (err) {
      notify(
        err instanceof Error ? err.message : "Failed to update preference.",
        "coral"
      );
    }
  };

  const handleExportJson = async () => {
    setExporting(true);
    try {
      const data = await invisibleApi.exportPersonalData();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invisible-data-export-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      notify("Personal JSON data exported.", "emerald");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Export failed.", "coral");
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleting(true);
    try {
      const res = await invisibleApi.deleteAccount(deletePhrase);
      setShowDeleteModal(false);
      setDeletePhrase("");
      notify(res.message, "amber");
      if (invisibleApi.getMode() === "live") {
        signOut();
      } else {
        await refreshAll();
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Deletion failed.", "coral");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Consent Matrix */}
        <section className="surface-card rounded-2xl p-6 lg:col-span-7">
          <div className="caption-3 flex items-center gap-2 text-teal-400">
            <ShieldCheck className="h-4 w-4" weight="duotone" />
            <span>Granular consent and privacy controls</span>
          </div>
          <h2 className="heading-6 mt-1 text-[var(--text-primary)]">
            You control every signal
          </h2>
          <p className="caption-5 mt-1 text-[var(--text-secondary)]">
            {consents?.note}
          </p>

          <div className="mt-6 space-y-3">
            {consents?.consents.map((item) => {
              const isToggleable =
                item.category === "interest_matching" ||
                item.category === "aggregated_insights";
              return (
                <div
                  key={item.category}
                  className="surface-elevated flex flex-col justify-between gap-3 rounded-xl p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="caption-3 font-mono text-[var(--text-primary)]">
                        {item.category}
                      </span>
                      {item.is_required && (
                        <span className="caption-4 inline-flex items-center gap-1 rounded-lg bg-[var(--bg-muted)] px-2 py-0.5 text-indigo-400">
                          <LockKey className="h-3 w-3" /> Required
                        </span>
                      )}
                    </div>
                    <p className="caption-5 mt-1 text-[var(--text-secondary)]">
                      {item.purpose}
                    </p>
                  </div>

                  {isToggleable ? (
                    <button
                      type="button"
                      onClick={() =>
                        handleConsentToggle(
                          item.category as
                            | "interest_matching"
                            | "aggregated_insights",
                          item.granted
                        )
                      }
                      aria-label={`Toggle ${item.category}`}
                      aria-pressed={item.granted}
                      className={`relative flex h-7 w-14 shrink-0 items-center rounded-full p-1 transition-colors duration-300 ${
                        item.granted
                          ? "justify-end bg-emerald-500"
                          : "justify-start bg-[var(--bg-muted)]"
                      }`}
                    >
                      <motion.span
                        layout
                        transition={{ duration: 0.35, ease: BASE_EASE }}
                        className="block h-5 w-5 rounded-full bg-white"
                      />
                    </button>
                  ) : (
                    <span className="caption-3 rounded-lg bg-[var(--bg-muted)] px-3 py-1 text-emerald-400">
                      Active
                    </span>
                  )}
                </div>
              );
            })}

            {preferences && (
              <div className="surface-elevated flex items-center justify-between gap-3 rounded-xl p-4">
                <div>
                  <span className="caption-3 font-mono text-[var(--text-primary)]">
                    default_checkin_private
                  </span>
                  <p className="caption-5 mt-1 text-[var(--text-secondary)]">
                    Keep newly created check ins private unless sharing is
                    explicitly toggled on.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleDefaultPrivate}
                  aria-label="Toggle default check in private"
                  aria-pressed={preferences.default_checkin_private}
                  className={`relative flex h-7 w-14 shrink-0 items-center rounded-full p-1 transition-colors duration-300 ${
                    preferences.default_checkin_private
                      ? "justify-end bg-teal-500"
                      : "justify-start bg-[var(--bg-muted)]"
                  }`}
                >
                  <motion.span
                    layout
                    transition={{ duration: 0.35, ease: BASE_EASE }}
                    className="block h-5 w-5 rounded-full bg-white"
                  />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Immutable Consent Audit Timeline */}
        <section className="surface-card rounded-2xl p-6 lg:col-span-5">
          <div className="caption-3 flex items-center gap-2 text-indigo-400">
            <ClockCounterClockwise className="h-4 w-4" weight="duotone" />
            <span>Immutable consent audit log</span>
          </div>
          <h3 className="title-2 mt-1 text-[var(--text-primary)]">
            Every change recorded
          </h3>

          <div className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
            {consentHistory.map((entry) => (
              <div key={entry.id} className="surface-elevated rounded-xl p-3">
                <div className="flex items-center justify-between">
                  <span className="caption-3 font-mono text-[var(--text-primary)]">
                    {entry.category}
                  </span>
                  <span
                    className={`caption-4 rounded-lg bg-[var(--bg-muted)] px-2 py-0.5 uppercase ${
                      entry.new_granted ? "text-emerald-400" : "text-amber-400"
                    }`}
                  >
                    {entry.action}
                  </span>
                </div>
                <p className="caption-5 mt-1 text-[var(--text-secondary)]">
                  {new Date(entry.created_at).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Data Portability & Safe Deletion */}
      <div className="grid gap-6 md:grid-cols-2">
        <article className="surface-card flex flex-col justify-between rounded-2xl p-6">
          <div>
            <div className="caption-3 flex items-center gap-2 text-teal-400">
              <DownloadSimple className="h-4 w-4" weight="duotone" />
              <span>Data portability</span>
            </div>
            <h3 className="title-2 mt-1 text-[var(--text-primary)]">
              Export all personal data
            </h3>
            <p className="body-6 mt-2 text-[var(--text-secondary)]">
              Download a structured JSON archive of your account, profile,
              consents, audit trail, check ins, support requests, and
              memberships.
            </p>
          </div>
          <button
            type="button"
            disabled={exporting}
            onClick={handleExportJson}
            className="button-md mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-teal-500 px-3 py-2 text-black transition-transform duration-300 hover:bg-teal-400 active:scale-[0.98]"
          >
            <DownloadSimple className="h-4 w-4" weight="bold" />
            <span>{exporting ? "Preparing JSON..." : "Download JSON export"}</span>
          </button>
        </article>

        <article className="surface-card flex flex-col justify-between rounded-2xl border-rose-500/40 p-6">
          <div>
            <div className="caption-3 flex items-center gap-2 text-rose-400">
              <WarningOctagon className="h-4 w-4" weight="duotone" />
              <span>Transactional account deletion</span>
            </div>
            <h3 className="title-2 mt-1 text-[var(--text-primary)]">
              Erasure and anonymization
            </h3>
            <p className="body-6 mt-2 text-[var(--text-secondary)]">
              {policy?.access_revocation ||
                "Deleting your account revokes all access tokens immediately and removes personal identifiers while keeping anonymous community counts."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="button-md surface-elevated mt-6 inline-flex items-center justify-center gap-2 rounded-lg border-rose-500/40 px-3 py-2 text-rose-400 transition-colors duration-300 hover:bg-[var(--bg-muted)]"
          >
            <Trash className="h-4 w-4" weight="bold" />
            <span>Inspect policy and delete account</span>
          </button>
        </article>
      </div>

      {/* Account Deletion Policy Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, ease: BASE_EASE }}
            className="surface-card w-full max-w-lg rounded-2xl border-rose-500/40 p-6"
          >
            <h3 className="title-1 text-rose-400">
              Confirm account deletion and anonymization
            </h3>
            {policy && (
              <div className="body-6 mt-3 space-y-2 text-[var(--text-secondary)]">
                <p>
                  <strong className="text-[var(--text-primary)]">
                    Deleted immediately:
                  </strong>{" "}
                  {policy.deleted_immediately.join("; ")}
                </p>
                <p>
                  <strong className="text-[var(--text-primary)]">
                    Anonymized and retained:
                  </strong>{" "}
                  {policy.anonymized_and_retained.join("; ")}
                </p>
              </div>
            )}

            <form onSubmit={handleDeleteAccount} className="mt-4 space-y-3">
              <label className="caption-4 block text-[var(--text-secondary)]">
                Type{" "}
                <code className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-rose-400">
                  DELETE MY ACCOUNT
                </code>{" "}
                to confirm:
              </label>
              <input
                type="text"
                required
                value={deletePhrase}
                onChange={(e) => setDeletePhrase(e.target.value)}
                placeholder="DELETE MY ACCOUNT"
                className="body-6 w-full rounded-lg border border-rose-500/40 bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  className="surface-elevated button-sm rounded-lg px-3 py-2 text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting || deletePhrase !== "DELETE MY ACCOUNT"}
                  className="button-md rounded-lg bg-rose-500 px-3 py-2 text-white disabled:opacity-40"
                >
                  {deleting ? "Revoking..." : "Delete and revoke access"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
