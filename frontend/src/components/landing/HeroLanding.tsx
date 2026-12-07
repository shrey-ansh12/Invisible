"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Broadcast,
  CheckCircle,
  Compass,
  LockKey,
  ShieldCheck,
  Sparkle,
  UserPlus,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { TypewriterText } from "@/components/ui/TypewriterText";
import { TaglineReveal } from "./TaglineReveal";

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const BENEFITS = [
  {
    title: "Stay private until you feel ready",
    detail:
      "Every check in and support request starts hidden from public view, with zero behavioral profiling or scoring.",
    icon: LockKey,
  },
  {
    title: "Understand every group suggestion",
    detail:
      "See the exact shared interests, city, and weekly time slots behind every recommendation before you join.",
    icon: Sparkle,
  },
  {
    title: "Help your city spot missing support",
    detail:
      "Anonymous group counts reveal where newcomers or seniors lack local circles without exposing any individual.",
    icon: Broadcast,
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Check in quietly",
    description:
      "Note your interests, preferred days, or support needs privately without building a public social profile.",
  },
  {
    step: "02",
    title: "Choose what you share",
    description:
      "Matching and community insights stay off until you switch them on, and you can withdraw consent anytime.",
  },
  {
    step: "03",
    title: "Meet and confirm real connection",
    description:
      "Join a local study circle, language tandem, or digital helpdesk and confirm attendance when it helped.",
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
    a: "International students moving abroad, senior citizens learning digital tools, remote workers, and local organizers.",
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
      {/* 1. HERO (AIRY SINGLE-FOCUS ABOVE THE FOLD OVER 3D GLOBE) */}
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

          <p className="caption-2 mt-6 min-h-6 text-teal-400">
            <TypewriterText
              phrases={[
                "Built for international students arriving in a new city",
                "Built for senior citizens learning digital tools",
                "Built for remote workers seeking real circles",
                "Built for cities spotting unmet support gaps",
              ]}
              typingSpeedMs={36}
              deletingSpeedMs={20}
              pauseMs={2100}
            />
          </p>

          <p className="body-3 mt-4 max-w-[680px] text-[var(--text-secondary)]">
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
      </section>

      {/* 2. PROBLEM TO SOLUTION */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: BASE_EASE }}
        className="py-24"
      >
        <div className="grid gap-8 lg:grid-cols-2">
          <article className="surface-card rounded-2xl p-8">
            <p className="caption-3 uppercase tracking-wider text-amber-400">
              The problem
            </p>
            <h2 className="heading-5 mt-3 text-[var(--text-primary)]">
              Social apps demand public exposure
            </h2>
            <p className="body-3 mt-4 text-[var(--text-secondary)]">
              When a student moves to a new country, or an older neighbor needs
              digital help, public feeds feel intimidating. People stay quiet
              rather than broadcast personal vulnerability.
            </p>
          </article>

          <article className="surface-card rounded-2xl p-8">
            <p className="caption-3 uppercase tracking-wider text-emerald-400">
              The solution
            </p>
            <h2 className="heading-5 mt-3 text-[var(--text-primary)]">
              Quiet personal support with anonymous city maps
            </h2>
            <p className="body-3 mt-4 text-[var(--text-secondary)]">
              INVISIBLE keeps individual check ins private while helping
              universities, cities, and community organizers see where local
              circles are missing.
            </p>
          </article>
        </div>
      </motion.section>

      {/* 3. BENEFITS (3 FOCUSED OUTCOMES) */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: BASE_EASE }}
        className="py-24"
      >
        <h2 className="heading-3 max-w-[680px] text-[var(--text-primary)]">
          Designed for trust across ages, cultures, and languages
        </h2>
        <div className="mt-12 grid gap-8 lg:grid-cols-3">
          {BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <article key={item.title} className="surface-card rounded-2xl p-8">
                <div className="surface-elevated flex h-10 w-10 items-center justify-center rounded-lg text-teal-400">
                  <Icon className="h-5 w-5" weight="duotone" />
                </div>
                <h3 className="title-2 mt-6 text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <p className="body-6 mt-3 text-[var(--text-secondary)]">
                  {item.detail}
                </p>
              </article>
            );
          })}
        </div>
      </motion.section>

      {/* 4. MANDATORY WORD-BY-WORD TAGLINE REVEAL */}
      <TaglineReveal />

      {/* 5. HOW IT WORKS (3 STEPS) */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: BASE_EASE }}
        className="py-24"
      >
        <h2 className="heading-3 max-w-[680px] text-[var(--text-primary)]">
          How quiet signals turn into real belonging
        </h2>
        <div className="mt-12 grid gap-8 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => (
            <article key={item.step} className="surface-card rounded-2xl p-8">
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

      {/* 6. STORY PROOF & PRIVACY GUARANTEES */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: BASE_EASE }}
        className="py-24"
      >
        <div className="grid gap-8 lg:grid-cols-2">
          <article className="surface-card rounded-2xl p-8">
            <p className="caption-3 uppercase tracking-wider text-teal-400">
              Real world scenario
            </p>
            <h2 className="heading-5 mt-3 text-[var(--text-primary)]">
              From arriving alone in Munich to finding a weekly study table
            </h2>
            <p className="body-3 mt-4 text-[var(--text-secondary)]">
              A student moving from India to Germany knows nobody on campus.
              They save a private check in, turn on interest matching, join a
              small study group that fits Tuesday evenings, and help their
              university see where newcomer welcome pods are needed.
            </p>
          </article>

          <article className="surface-card rounded-2xl p-8">
            <p className="caption-3 uppercase tracking-wider text-indigo-400">
              Built in safeguards
            </p>
            <h2 className="heading-5 mt-3 text-[var(--text-primary)]">
              Privacy protections you can inspect and revoke
            </h2>
            <ul className="mt-6 space-y-4">
              {[
                "Optional matching and community insights default to off",
                "Minimum group size of 5 suppresses small cohorts on maps",
                "Every consent change is recorded in your personal audit log",
                "Download your data or delete your account anytime",
              ].map((fact) => (
                <li
                  key={fact}
                  className="body-6 flex items-start gap-3 text-[var(--text-secondary)]"
                >
                  <CheckCircle
                    className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400"
                    weight="fill"
                  />
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </motion.section>

      {/* 7. FAQ */}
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

      {/* 8. RISK REVERSAL & FINAL CTA */}
      <motion.section
        initial={{ opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: BASE_EASE }}
        className="py-24"
      >
        <div className="surface-card rounded-2xl p-8 text-center sm:p-12">
          <p className="caption-3 uppercase tracking-wider text-emerald-400">
            Zero lock in
          </p>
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

      {/* 9. MINIMAL FOOTER */}
      <footer className="surface-card mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl px-6 py-4">
        <div className="flex items-center gap-3">
          <Compass className="h-4 w-4 text-teal-400" weight="duotone" />
          <span className="caption-3 text-[var(--text-primary)]">INVISIBLE</span>
          <span className="caption-5 text-[var(--text-secondary)]">
            One world. No one invisible.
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

      {/* Clean Sign In / Create Account Modal */}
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
