"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Broadcast,
  Compass,
  LockKey,
  ShieldCheck,
  Sparkle,
  UserPlus,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { InvisibleBrandMark } from "@/components/ui/InvisibleBrandMark";
import { TypewriterText } from "@/components/ui/TypewriterText";
import { TaglineReveal } from "./TaglineReveal";

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const HERO_USP_PILLARS = [
  {
    label: "Need-first",
    detail: "Start from your need, not the group",
  },
  {
    label: "0–100 Explainable",
    detail: "Clear reasons on every match, no black box",
  },
  {
    label: "Anonymous default",
    detail: "Matching stays off until you switch it on",
  },
  {
    label: "k ≥ 5 Gap Radar",
    detail: "Unmet needs help launch missing circles",
  },
];

const CORE_USPS = [
  {
    badge: "01 · Need-first",
    title: "Starts from your need, not the group",
    detail:
      "You describe the support you are looking for privately—INVISIBLE finds the right circle for you instead of making you guess group names.",
    contrast: "Replaces public feed hunting with guided support matching.",
    icon: Compass,
  },
  {
    badge: "02 · Zero black box",
    title: "Explains every match with a 0–100 score",
    detail:
      "Every recommendation lists the exact shared city, interest, and weekly time overlap so you decide with full context.",
    contrast: "Deterministic, rule-based reasons—never hidden engagement scoring.",
    icon: Sparkle,
  },
  {
    badge: "03 · Off by default",
    title: "Private asking & strict consent control",
    detail:
      "Check-ins start private, support requests default to anonymous, and matching stays paused until you switch it on.",
    contrast: "Zero loneliness scores. Withdraw consent, export, or delete anytime.",
    icon: LockKey,
  },
  {
    badge: "04 · Gap radar (k ≥ 5)",
    title: "Finds missing communities safely",
    detail:
      "If no circle exists yet for your need, clusters smaller than 5 stay suppressed while 5+ anonymous requests alert organizers to start one.",
    contrast: "Turns unseen isolation into new local circles without exposing anyone.",
    icon: Broadcast,
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Check in privately",
    description:
      "Note your support need, interests, and preferred days without building a public profile.",
  },
  {
    step: "02",
    title: "Choose what you share",
    description:
      "Matching stays off until you switch it on, and support requests default to anonymous.",
  },
  {
    step: "03",
    title: "Join a circle",
    description:
      "See the exact reasons for each community match, then join when it feels right.",
  },
  {
    step: "04",
    title: "Meet and confirm",
    description:
      "Connect with real people in your city and confirm attendance only when it helped.",
  },
];

const FAQS = [
  {
    q: "Does INVISIBLE score or label people for loneliness?",
    a: "No. There are zero loneliness scores, hidden profiles, or behavioral trackers anywhere in the platform.",
  },
  {
    q: "Who can read my check ins or support requests?",
    a: "Check ins start private to you, and support requests default to anonymous identity.",
  },
  {
    q: "How do community maps protect individual privacy?",
    a: "Any group smaller than 5 people in a city or category is suppressed automatically so no single person can be identified.",
  },
  {
    q: "Why do I see a specific community match?",
    a: "Each suggestion lists the exact shared interest, city, or time slot overlap that produced the match.",
  },
  {
    q: "Can I download or delete everything I shared?",
    a: "Yes. Export a complete copy of your records or permanently remove your account and identifiers anytime.",
  },
  {
    q: "Who is INVISIBLE designed for?",
    a: "International students, senior citizens learning digital tools, remote workers, and anyone with an unmet support need.",
  },
];

export function HeroLanding() {
  const { dict, enterDemoSandbox, loginLive, registerLive, notify } = useApp();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [legalModal, setLegalModal] = useState<"privacy" | "terms" | null>(null);

  useEffect(() => {
    const handleOpenAuth = () => setAuthModalOpen(true);
    window.addEventListener("invisible:open-auth", handleOpenAuth);
    return () =>
      window.removeEventListener("invisible:open-auth", handleOpenAuth);
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError("Enter a valid email address.");
      return;
    }
    if (authTab === "register" && username.trim().length < 3) {
      setFormError("Username must contain at least 3 characters.");
      return;
    }
    if (password.length < 8) {
      setFormError("Password must contain at least 8 characters.");
      return;
    }

    setSubmitting(true);
    try {
      if (authTab === "login") {
        await loginLive(email.trim(), password);
      } else {
        await registerLive(email.trim(), username.trim(), password);
      }
      setAuthModalOpen(false);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Authentication failed. Check your credentials and try again.";
      setFormError(msg);
      notify(msg, "coral");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main
      id="main-content"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 pb-20 sm:px-8"
    >
      {/* 1. HERO */}
      <section className="flex min-h-[78vh] flex-col justify-center py-24">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: BASE_EASE }}
          className="max-w-[680px]"
        >
          <p className="caption-3 mb-6 text-teal-400">{dict.tagline}</p>

          <h1 className="heading-1 hero-heading-text max-w-[680px]">
            {dict.heroLineOne}
            <br />
            <TypewriterText
              phrases={[dict.heroLineTwo]}
              loop={false}
              typingSpeedMs={48}
              hideCursorOnDone={true}
              cursorClassName="bg-teal-400"
            />
          </h1>

          <p className="body-3 mt-6 max-w-[680px] text-[var(--text-secondary)]">
            {dict.heroSubtitle}
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={enterDemoSandbox}
              className="button-md inline-flex items-center gap-2 rounded-lg bg-teal-500 px-3 py-2 text-black transition-transform duration-300 motion-base hover:bg-teal-400 active:scale-[0.98]"
            >
              <span>{dict.primaryCta}</span>
              <ArrowRight className="h-4 w-4" weight="bold" />
            </button>

            <span className="caption-4 inline-flex items-center gap-2 text-[var(--text-secondary)]">
              <ShieldCheck className="h-4 w-4 text-emerald-400" weight="duotone" />
              <span>Private by default. Groups under 5 stay hidden.</span>
            </span>
          </div>
        </motion.div>

        {/* Above-the-fold 4-Pillar USP Summary */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.15, ease: BASE_EASE }}
          className="mt-14 grid gap-6 border-t border-[var(--border-subtle)] pt-8 sm:grid-cols-2 lg:grid-cols-4"
        >
          {HERO_USP_PILLARS.map((item) => (
            <div key={item.label} className="space-y-1.5">
              <p className="caption-3 font-mono text-teal-400">{item.label}</p>
              <p className="body-6 text-[var(--text-secondary)]">
                {item.detail}
              </p>
            </div>
          ))}
        </motion.div>
      </section>

      {/* 2. NEED-FIRST APPROACH */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: BASE_EASE }}
        className="py-24"
      >
        <div className="grid gap-8 lg:grid-cols-2">
          <article className="surface-card rounded-2xl p-8">
            <p className="caption-4 text-[var(--text-secondary)]">
              The problem
            </p>
            <h2 className="heading-5 mt-3 text-[var(--text-primary)]">
              Social apps demand public exposure first
            </h2>
            <p className="body-3 mt-4 text-[var(--text-secondary)]">
              Anyone who needs help, anywhere, should be able to reach a
              community that can genuinely help—without guessing which group to
              join or broadcasting personal vulnerability on public feeds.
            </p>
          </article>

          <article className="surface-card rounded-2xl p-8">
            <p className="caption-4 text-teal-400">Our core USP</p>
            <h2 className="heading-5 mt-3 text-[var(--text-primary)]">
              We start from the need, not the group
            </h2>
            <p className="body-3 mt-4 text-[var(--text-secondary)]">
              INVISIBLE takes a private need, explains every matching circle
              with a deterministic 0–100 score, and uses K-anonymous gap radar
              so organizers can launch missing groups when no circle exists yet.
            </p>
          </article>
        </div>
      </motion.section>

      {/* 3. WHAT MAKES INVISIBLE DIFFERENT (4 CORE USPs) */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: BASE_EASE }}
        className="py-24"
      >
        <p className="caption-4 text-teal-400">Why INVISIBLE is different</p>
        <h2 className="heading-3 mt-3 max-w-[720px] text-[var(--text-primary)]">
          Built around private needs, explainable matches, and unmet gaps
        </h2>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {CORE_USPS.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className="surface-card flex flex-col justify-between rounded-2xl p-8"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="caption-4 font-mono text-teal-400">
                      {item.badge}
                    </span>
                    <div className="surface-elevated flex h-10 w-10 items-center justify-center rounded-lg text-teal-400">
                      <Icon className="h-5 w-5" weight="duotone" />
                    </div>
                  </div>
                  <h3 className="title-1 mt-5 text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="body-6 mt-3 text-[var(--text-secondary)]">
                    {item.detail}
                  </p>
                </div>
                <p className="caption-5 mt-6 border-t border-[var(--border-subtle)] pt-4 text-[var(--text-secondary)]">
                  {item.contrast}
                </p>
              </article>
            );
          })}
        </div>
      </motion.section>

      {/* 4. MANDATORY WORD-BY-WORD TAGLINE REVEAL */}
      <TaglineReveal />

      {/* 5. HOW IT WORKS (4 STEPS FROM PPT) */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: BASE_EASE }}
        className="py-24"
      >
        <h2 className="heading-3 max-w-[680px] text-[var(--text-primary)]">
          Four steps from private need to real connection
        </h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
            <article key={item.step} className="surface-card rounded-2xl p-6">
              <span className="caption-3 font-mono text-teal-400">
                {item.step}
              </span>
              <h3 className="title-2 mt-4 text-[var(--text-primary)]">
                {item.title}
              </h3>
              <p className="body-6 mt-3 text-[var(--text-secondary)]">
                {item.description}
              </p>
            </article>
          ))}
        </div>
      </motion.section>

      {/* 6. FAQ */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.7, ease: BASE_EASE }}
        className="py-24"
      >
        <h2 className="heading-3 max-w-[680px] text-[var(--text-primary)]">
          Frequently asked questions
        </h2>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {FAQS.map((faq) => (
            <article key={faq.q} className="surface-card rounded-2xl p-8">
              <h3 className="title-2 text-[var(--text-primary)]">{faq.q}</h3>
              <p className="body-6 mt-3 text-[var(--text-secondary)]">
                {faq.a}
              </p>
            </article>
          ))}
        </div>
      </motion.section>

      {/* 7. RISK REVERSAL & FINAL CTA */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: BASE_EASE }}
        className="py-24"
      >
        <div className="surface-card rounded-2xl p-8 text-center sm:p-12">
          <p className="caption-4 text-[var(--text-secondary)]">Zero lock in</p>
          <h2 className="heading-3 mx-auto mt-3 max-w-[680px] text-[var(--text-primary)]">
            Free to explore. Private by default. Revoke consent anytime.
          </h2>
          <p className="body-3 mx-auto mt-4 max-w-[560px] text-[var(--text-secondary)]">
            Try every module right away in the interactive preview, or sign in
            with your account.
          </p>
          <button
            type="button"
            onClick={enterDemoSandbox}
            className="button-md mt-8 inline-flex items-center gap-2 rounded-lg bg-teal-500 px-3 py-2 text-black transition-transform duration-300 hover:bg-teal-400 active:scale-[0.98]"
          >
            <span>{dict.primaryCta}</span>
            <ArrowRight className="h-4 w-4" weight="bold" />
          </button>
        </div>
      </motion.section>

      {/* 8. MINIMAL FOOTER */}
      <footer className="surface-card mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl px-6 py-4">
        <div className="flex items-center gap-3">
          <InvisibleBrandMark className="h-5 w-5" />
          <span className="caption-3 text-[var(--text-primary)]">INVISIBLE</span>
          <span className="caption-5 text-[var(--text-secondary)]">
            Any need, the right community.
          </span>
        </div>

        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="caption-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => setLegalModal("privacy")}
            className="caption-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Privacy Policy
          </button>
          <button
            type="button"
            onClick={() => setLegalModal("terms")}
            className="caption-4 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Terms of Use
          </button>
        </div>
      </footer>

      {/* Sign In / Create Account Modal */}
      <AnimatePresence>
        {authModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.3, ease: BASE_EASE }}
              className="surface-card w-full max-w-md rounded-2xl p-6"
            >
              <div className="flex items-center justify-between">
                <h2 className="title-1 text-[var(--text-primary)]">
                  Sign in to your account
                </h2>
                <button
                  type="button"
                  aria-label="Close sign in dialog"
                  onClick={() => setAuthModalOpen(false)}
                  className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="surface-elevated mt-4 flex rounded-xl p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("login");
                    setFormError(null);
                  }}
                  className={`button-sm flex-1 rounded-lg py-2 transition-colors duration-300 ${
                    authTab === "login"
                      ? "bg-[var(--bg-muted)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab("register");
                    setFormError(null);
                  }}
                  className={`button-sm flex-1 rounded-lg py-2 transition-colors duration-300 ${
                    authTab === "register"
                      ? "bg-[var(--bg-muted)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)]"
                  }`}
                >
                  Create account
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} noValidate className="mt-4 space-y-4">
                <div>
                  <label
                    htmlFor="modal-auth-email"
                    className="caption-4 mb-1 block text-[var(--text-secondary)]"
                  >
                    Email
                  </label>
                  <input
                    id="modal-auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@university.edu"
                    className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                  />
                </div>

                {authTab === "register" && (
                  <div>
                    <label
                      htmlFor="modal-auth-username"
                      className="caption-4 mb-1 block text-[var(--text-secondary)]"
                    >
                      Username
                    </label>
                    <input
                      id="modal-auth-username"
                      type="text"
                      required
                      minLength={3}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="aarav_muc"
                      className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="modal-auth-password"
                    className="caption-4 mb-1 block text-[var(--text-secondary)]"
                  >
                    Password
                  </label>
                  <input
                    id="modal-auth-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="body-6 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[var(--text-primary)]"
                  />
                </div>

                {formError && (
                  <p
                    role="alert"
                    className="caption-4 rounded-lg border border-rose-500/40 bg-[var(--bg-elevated)] px-3 py-2 text-rose-400"
                  >
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="button-md flex w-full items-center justify-center gap-2 rounded-lg bg-teal-500 px-3 py-2 text-black transition-transform duration-300 hover:bg-teal-400 active:scale-[0.98] disabled:opacity-50"
                >
                  {authTab === "login" ? (
                    <UsersThree className="h-4 w-4" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                  <span>
                    {submitting
                      ? "Connecting..."
                      : authTab === "login"
                      ? "Sign in"
                      : "Create account"}
                  </span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Privacy & Terms Modal */}
      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="surface-card w-full max-w-lg rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="title-2 text-[var(--text-primary)]">
                {legalModal === "privacy" ? "Privacy Policy" : "Terms of Use"}
              </h3>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setLegalModal(null)}
                className="rounded-lg p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="body-6 mt-4 text-[var(--text-secondary)]">
              {legalModal === "privacy"
                ? "INVISIBLE stores check ins as private by default, keeps optional matching and insight consents off until granted, suppresses cohorts smaller than 5 people, and provides full data export and immediate account deletion."
                : "Participation in INVISIBLE communities is voluntary. Organizers may view only anonymized or k anonymous demand signals and never private personal check ins."}
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
