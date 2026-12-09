"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Calendar,
  CheckCircle,
  Handshake,
  LockKey,
  MapPin,
  ShieldCheck,
  UserPlus,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const HOW_IT_WORKS = [
  {
    step: "1",
    title: "Share your needs privately",
    description:
      "Write a private check-in or submit an anonymous support request. Private entries are never shown to others.",
  },
  {
    step: "2",
    title: "Discover communities that match",
    description:
      "If you opt in, clear rule-based matching explains exactly why a local circle fits your interests and schedule.",
  },
  {
    step: "3",
    title: "Connect and participate",
    description:
      "Join trusted study tables, tea walks, senior digital help sessions, or neighborhood volunteering at your own pace.",
  },
  {
    step: "4",
    title: "Build meaningful support",
    description:
      "Confirm real attendance and support fulfillment—so community impact reflects genuine human connection, not clicks.",
  },
];

const FEATURED_COMMUNITIES = [
  {
    category: "Study & Welcome",
    city: "Munich",
    title: "Munich International Study & Chai Circle",
    description:
      "A calm, low-pressure table where new students and neighbors study side by side, swap city tips, and share warm tea.",
    schedule: "Wednesdays & Saturdays · Evenings",
    privacyNote: "Members appear only by community handle; private check-ins stay hidden.",
    image: "/images/mission-circle.jpg",
    alt: "Students studying and collaborating together around a library table",
  },
  {
    category: "Digital Inclusion",
    city: "Munich & Bengaluru",
    title: "Silver Bridge Digital Companions",
    description:
      "Patient one-on-one help for older adults navigating family video calls, telehealth portals, and everyday smartphone tasks.",
    schedule: "Tuesdays & Fridays · Mornings",
    privacyNote: "Coordinated respectfully without exposing personal phone numbers or addresses.",
    image: "/images/senior-digital.jpg",
    alt: "Older adult smiling while using a laptop and phone outdoors",
  },
  {
    category: "Gentle Outdoors",
    city: "Local Parks",
    title: "Isar Weekend Walkers & Tea Club",
    description:
      "Unrushed park walks for remote workers and newcomers who want real conversation without noisy networking pressure.",
    schedule: "Sundays · Late Afternoon",
    privacyNote: "Join or step back anytime—your past participation remains under your control.",
    image: "/images/outdoor-walk.jpg",
    alt: "People walking together along a sunlit tree-lined park pathway",
  },
  {
    category: "Sports & Activity",
    city: "Munich",
    title: "English Garden Weekend Badminton",
    description:
      "Friendly casual doubles in the park for newcomers, students, and neighbors who connect best through shared movement.",
    schedule: "Saturdays · Mornings",
    privacyNote: "No public attendance leaderboard—show up at your own pace.",
    image: "/images/sports-badminton.jpg",
    alt: "Neighbors playing outdoor badminton together on a grassy park court",
  },
];

const SAMPLE_STORIES = [
  {
    label: "Sample community story (prototype)",
    quote:
      "Moving to a new country felt overwhelming when every social app wanted me to perform. Writing a private check-in first helped me find a quiet study circle at my own pace.",
    author: "Sample Member · International Student",
    context: "Study & Welcome Circle",
  },
  {
    label: "Sample community story (prototype)",
    quote:
      "At the library digital afternoon, no one rushed me or treated me like a charity case. We drank tea and set up video calls with my grandchildren step by step.",
    author: "Sample Neighbor · Retired Teacher",
    context: "Intergenerational Volunteering",
  },
  {
    label: "Sample community story (prototype)",
    quote:
      "Coordinating our winter warmth drive alongside two local communities and a neighborhood NGO doubled our volunteer turnout without sharing any private personal records.",
    author: "Sample Organizer · Community Host",
    context: "Charity & Volunteering Collaboration",
  },
];

const SAMPLE_IMPACT_METRICS = [
  {
    value: "4",
    label: "Active local circles",
    note: "Sample prototype value",
  },
  {
    value: "100%",
    label: "Private check-ins isolated",
    note: "Core privacy rule",
  },
  {
    value: "3",
    label: "Collaborative NGO & community drives",
    note: "Sample prototype value",
  },
  {
    value: "k >= 5",
    label: "Minimum cohort for group insights",
    note: "K-anonymity threshold",
  },
];

const FAQS = [
  {
    q: "Does INVISIBLE score or label people for loneliness?",
    a: "No. There are zero loneliness scores, hidden profiles, or behavioral trackers anywhere on the platform.",
  },
  {
    q: "Who can read my check-ins or support requests?",
    a: "Check-ins default to strictly private (for your eyes only), and support requests default to anonymous identity.",
  },
  {
    q: "How do community maps protect individual privacy?",
    a: "Any group smaller than 5 people in a city or category is suppressed automatically so no individual can be identified.",
  },
  {
    q: "Why do I see a specific community match?",
    a: "Matching only runs if you switch consent on, and every suggestion explains the exact city, interest, or time overlap.",
  },
  {
    q: "Can I collaborate on charity events without handling money?",
    a: "Yes. Charity & Volunteering Events coordinate volunteers, communities, and NGO partners without any payments or wallets.",
  },
  {
    q: "Can I export or delete everything I shared?",
    a: "Yes. Download a complete JSON copy of your personal data or permanently delete and anonymize your account anytime.",
  },
];

export function HeroLanding() {
  const { enterDemoSandbox, loginLive, registerLive, notify } = useApp();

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

  useEffect(() => {
    if (!authModalOpen && !legalModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAuthModalOpen(false);
        setLegalModal(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [authModalOpen, legalModal]);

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
    <main id="main-content" className="flex flex-1 flex-col">
      {/* 1. HERO SECTION */}
      <section className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: BASE_EASE }}
            className="lg:col-span-6"
          >
            <p className="caption-3 uppercase tracking-widest text-indigo-400">
              Privacy-First Community Support
            </p>
            <h1 className="heading-1 hero-heading-text mt-3">
              Connection can change someone&apos;s world.
            </h1>
            <p className="body-3 mt-4 max-w-xl text-base text-[var(--text-secondary)]">
              INVISIBLE helps international students, older adults, remote
              workers, and neighbors find supportive local circles and
              meaningful ways to help—without sacrificing privacy or dignity.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => enterDemoSandbox("hub")}
                className="button-sm inline-flex items-center gap-2 rounded-lg bg-teal-500 px-4 py-2.5 text-black transition-all duration-200 hover:bg-teal-400 active:scale-[0.985]"
              >
                <span>Find Your Community</span>
                <ArrowRight className="h-4 w-4" weight="bold" />
              </button>

              <button
                type="button"
                onClick={() => enterDemoSandbox("charity")}
                className="button-sm inline-flex items-center gap-2 rounded-lg border border-indigo-500/40 bg-[var(--bg-surface)] px-4 py-2.5 text-indigo-400 transition-all duration-200 hover:bg-[var(--bg-elevated)] active:scale-[0.985]"
              >
                <Handshake className="h-4 w-4" weight="duotone" />
                <span>Explore Ways to Help</span>
              </button>
            </div>

            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 border-t border-[var(--border-subtle)] pt-4">
              <span className="caption-4 inline-flex items-center gap-2 text-[var(--text-secondary)]">
                <LockKey className="h-4 w-4 text-teal-400" weight="duotone" />
                Private check-ins by default
              </span>
              <span className="caption-4 inline-flex items-center gap-2 text-[var(--text-secondary)]">
                <ShieldCheck className="h-4 w-4 text-emerald-400" weight="duotone" />
                Consent-based matching
              </span>
              <span className="caption-4 inline-flex items-center gap-2 text-[var(--text-secondary)]">
                <UsersThree className="h-4 w-4 text-indigo-400" weight="duotone" />
                K-anonymous group insights (k &ge; 5)
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.08, ease: BASE_EASE }}
            className="lg:col-span-6"
          >
            <div className="surface-card overflow-hidden rounded-xl">
              <img
                src="/images/hero-community.jpg"
                alt="Diverse friends and neighbors talking warmly over coffee at a wooden table"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
              <p className="caption-2 text-[var(--text-secondary)]">
                <strong className="text-teal-400">Warm welcome circles:</strong>{" "}
                Study tables, senior digital help, and local volunteering.
              </p>
              <button
                type="button"
                onClick={() => enterDemoSandbox("overview")}
                className="caption-3 text-teal-400 transition-colors hover:underline active:scale-[0.985]"
              >
                Open workspace &rarr;
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. OUR MISSION */}
      <motion.section
        id="mission"
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.38, ease: BASE_EASE }}
        className="border-y border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-14 sm:py-16"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-12">
          <div className="surface-card overflow-hidden rounded-xl lg:col-span-5">
            <img
              src="/images/mission-gathering.jpg"
              alt="Two neighbors conversing warmly over iced coffee by a sunlit window"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>

          <div className="lg:col-span-7">
            <p className="caption-3 uppercase tracking-widest text-indigo-400">
              Our Mission
            </p>
            <h2 className="heading-3 mt-2 text-[var(--text-primary)]">
              A quiet place to belong, built around human dignity.
            </h2>
            <p className="body-3 mt-4 text-[var(--text-secondary)]">
              Social isolation rarely looks dramatic from the outside. It looks
              like arriving in a new city with no one to ask a simple question,
              or living down the street from neighbors you have never met.
            </p>
            <p className="body-3 mt-3 text-[var(--text-secondary)]">
              INVISIBLE exists to bridge that gap gently—offering safe,
              non-performative spaces where people can ask for support
              anonymously, discover local circles they genuinely connect with,
              and organize practical help together.
            </p>
            <blockquote className="surface-card mt-5 rounded-r-xl border-l-4 border-l-indigo-400 px-5 py-3.5 font-serif text-lg italic text-[var(--text-primary)]">
              &ldquo;Support should never require exposing your private life to
              an algorithm.&rdquo;
            </blockquote>
          </div>
        </div>
      </motion.section>

      {/* 3. HOW INVISIBLE WORKS */}
      <motion.section
        id="how-it-works"
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.38, ease: BASE_EASE }}
        className="mx-auto w-full max-w-7xl px-5 py-14 sm:px-8 sm:py-16"
      >
        <p className="caption-3 uppercase tracking-widest text-indigo-400">
          How INVISIBLE Works
        </p>
        <h2 className="heading-3 mt-2 max-w-2xl text-[var(--text-primary)]">
          Four calm steps from isolation to real community
        </h2>
        <p className="body-3 mt-2.5 max-w-2xl text-[var(--text-secondary)]">
          You stay in control at every step—choosing what stays strictly private
          and what you want to share to find the right circle.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item, idx) => (
            <motion.article
              key={item.step}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.32, delay: idx * 0.05, ease: BASE_EASE }}
              className="surface-card rounded-xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-400/50"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-elevated)] font-mono text-sm font-bold text-teal-400">
                {item.step}
              </span>
              <h3 className="title-1 mt-3.5 text-[var(--text-primary)]">
                {item.title}
              </h3>
              <p className="body-6 mt-2 text-[var(--text-secondary)]">
                {item.description}
              </p>
            </motion.article>
          ))}
        </div>
      </motion.section>

      {/* 4. COMMUNITIES MAKING A DIFFERENCE */}
      <motion.section
        id="communities"
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.38, ease: BASE_EASE }}
        className="border-y border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="caption-3 uppercase tracking-widest text-indigo-400">
                Local &amp; Accessible Circles
              </p>
              <h2 className="heading-3 mt-2 text-[var(--text-primary)]">
                Communities making a difference
              </h2>
              <p className="body-3 mt-2 max-w-xl text-[var(--text-secondary)]">
                Welcoming neighborhood groups led by students, seniors, and
                local hosts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => enterDemoSandbox("hub")}
              className="surface-card button-sm rounded-lg px-4 py-2 text-[var(--text-primary)] transition-all duration-200 hover:border-teal-400 hover:text-teal-400 active:scale-[0.985]"
            >
              Browse all communities
            </button>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURED_COMMUNITIES.map((item, idx) => (
              <motion.article
                key={item.title}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.32, delay: idx * 0.06, ease: BASE_EASE }}
                className="surface-card flex flex-col overflow-hidden rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              >
                <img
                  src={item.image}
                  alt={item.alt}
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex flex-wrap gap-2">
                    <span className="caption-4 rounded-md bg-[var(--bg-elevated)] px-2.5 py-0.5 text-teal-400">
                      {item.category}
                    </span>
                    <span className="caption-4 inline-flex items-center gap-1 rounded-md bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[var(--text-secondary)]">
                      <MapPin className="h-3 w-3" />
                      {item.city}
                    </span>
                  </div>
                  <h3 className="title-1 mt-3 text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="body-6 mt-2 flex-1 text-[var(--text-secondary)]">
                    {item.description}
                  </p>
                  <div className="mt-4 space-y-1 border-t border-[var(--border-subtle)] pt-3">
                    <p className="caption-4 text-[var(--text-secondary)]">
                      {item.schedule}
                    </p>
                    <p className="caption-5 text-[var(--text-secondary)]">
                      {item.privacyNote}
                    </p>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 5. STORIES OF CONNECTION */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.38, ease: BASE_EASE }}
        className="mx-auto w-full max-w-7xl px-5 py-14 sm:px-8 sm:py-16"
      >
        <p className="caption-3 uppercase tracking-widest text-indigo-400">
          Stories of Connection
        </p>
        <h2 className="heading-3 mt-2 text-[var(--text-primary)]">
          What belonging looks like in practice
        </h2>
        <p className="body-3 mt-2 max-w-2xl text-[var(--text-secondary)]">
          Clearly labeled sample stories illustrating how students, seniors, and
          community organizers connect respectfully on INVISIBLE.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {SAMPLE_STORIES.map((story, idx) => (
            <motion.article
              key={story.author}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.32, delay: idx * 0.05, ease: BASE_EASE }}
              className="surface-card flex flex-col justify-between rounded-xl p-6 transition-all duration-200 hover:-translate-y-0.5"
            >
              <div>
                <span className="caption-4 inline-block rounded-md bg-[var(--bg-elevated)] px-2.5 py-0.5 text-amber-500">
                  {story.label}
                </span>
                <p className="mt-4 font-serif text-lg leading-relaxed text-[var(--text-primary)]">
                  &ldquo;{story.quote}&rdquo;
                </p>
              </div>
              <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
                <p className="caption-3 text-[var(--text-primary)]">
                  {story.author}
                </p>
                <p className="caption-5 text-[var(--text-secondary)]">
                  {story.context}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </motion.section>

      {/* 6. CHARITY & VOLUNTEERING */}
      <motion.section
        id="charity"
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.38, ease: BASE_EASE }}
        className="border-y border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-14 sm:py-16"
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="caption-3 uppercase tracking-widest text-indigo-400">
              Charity &amp; Volunteering
            </p>
            <h2 className="heading-3 mt-2 text-[var(--text-primary)]">
              Neighbors, communities, and NGOs working side by side
            </h2>
            <p className="body-3 mt-3 text-[var(--text-secondary)]">
              Organize hands-on volunteering—like winter warmth drives, food
              boxes, or senior digital help—either independently or in
              collaboration with local INVISIBLE communities and partner NGOs.
            </p>
            <ul className="mt-5 space-y-2.5">
              {[
                "Invite multiple INVISIBLE communities and partner NGOs to collaborate",
                "Browse upcoming events, join as a volunteer, and track status cleanly",
                "Zero payment processing or fundraising wallets—pure human coordination",
              ].map((line) => (
                <li
                  key={line}
                  className="body-6 flex items-start gap-2.5 text-[var(--text-secondary)]"
                >
                  <CheckCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                    weight="fill"
                  />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => enterDemoSandbox("charity")}
                className="button-sm inline-flex items-center gap-2 rounded-lg bg-teal-500 px-4 py-2.5 text-black transition-all duration-200 hover:bg-teal-400 active:scale-[0.985]"
              >
                <Calendar className="h-4 w-4" />
                <span>Explore Charity Events</span>
              </button>
              <button
                type="button"
                onClick={() => enterDemoSandbox("charity")}
                className="surface-card button-sm rounded-lg px-4 py-2.5 text-[var(--text-primary)] transition-all duration-200 hover:border-teal-400 active:scale-[0.985]"
              >
                Organize an Event
              </button>
            </div>
          </div>

          <div className="surface-card overflow-hidden rounded-xl lg:col-span-6">
            <img
              src="/images/charity-drive.jpg"
              alt="Volunteers organizing food packages for a community charity distribution"
              className="aspect-[4/3] w-full object-cover"
            />
            <p className="border-t border-[var(--border-subtle)] px-4 py-2 caption-5 text-[var(--text-secondary)]">
              Illustrative volunteering scene via Unsplash (does not depict live user events).
            </p>
          </div>
        </div>
      </motion.section>

      {/* 7. IMPACT SECTION */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.38, ease: BASE_EASE }}
        className="mx-auto w-full max-w-7xl px-5 py-14 sm:px-8 sm:py-16"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="caption-3 uppercase tracking-widest text-indigo-400">
              Transparent Community Impact
            </p>
            <h2 className="heading-3 mt-2 text-[var(--text-primary)]">
              Measuring real participation, not vanity clicks
            </h2>
            <p className="body-3 mt-2 max-w-2xl text-[var(--text-secondary)]">
              The figures below are clearly labeled sample prototype values. In
              your live workspace, INVISIBLE separates passive signups from
              participant-confirmed attendance and owner-verified support.
            </p>
          </div>
          <span className="caption-4 rounded-md bg-[var(--bg-elevated)] px-3 py-1 text-amber-500">
            Sample Prototype Figures
          </span>
        </div>

        <div className="mt-8 grid items-stretch gap-6 lg:grid-cols-12">
          <div className="surface-card flex flex-col overflow-hidden rounded-xl lg:col-span-5">
            <img
              src="/images/impact-community.jpg"
              alt="Volunteers carrying and sorting boxes of fresh food together for neighborhood distribution"
              className="aspect-[4/3] w-full object-cover"
            />
            <div className="flex-1 p-4">
              <span className="caption-4 inline-block rounded-md bg-[var(--bg-elevated)] px-2.5 py-0.5 text-amber-500">
                Illustrative Photography
              </span>
              <p className="caption-5 mt-2 text-[var(--text-secondary)]">
                Authentic stock photography (Unsplash) illustrating mutual-aid
                collaboration. Real member photos are never published without
                explicit consent.
              </p>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            {SAMPLE_IMPACT_METRICS.map((m) => (
              <div
                key={m.label}
                className="surface-card flex flex-col justify-between rounded-xl p-5"
              >
                <div>
                  <p className="heading-3 font-serif text-teal-400">{m.value}</p>
                  <p className="body-4 mt-2 text-[var(--text-primary)]">
                    {m.label}
                  </p>
                </div>
                <p className="caption-5 mt-3 text-[var(--text-secondary)]">
                  {m.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 8. PRIVACY BY DESIGN + FAQ */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.38, ease: BASE_EASE }}
        className="border-y border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <p className="caption-3 uppercase tracking-widest text-teal-400">
            Privacy by Design
          </p>
          <h2 className="heading-3 mt-2 text-[var(--text-primary)]">
            Respectful technology you can inspect and control
          </h2>

          <div className="mt-7 grid gap-5 md:grid-cols-3">
            <div className="surface-card rounded-xl p-5">
              <h3 className="title-1 text-teal-400">Private check-ins</h3>
              <p className="body-6 mt-2 text-[var(--text-secondary)]">
                Check-ins start strictly private—only visible to you—and never
                appear on community cards, event rosters, or impact views.
              </p>
            </div>
            <div className="surface-card rounded-xl p-5">
              <h3 className="title-1 text-teal-400">Anonymous support</h3>
              <p className="body-6 mt-2 text-[var(--text-secondary)]">
                Submit support requests anonymously by default, and confirm or
                reopen fulfillment yourself before it counts as resolved.
              </p>
            </div>
            <div className="surface-card rounded-xl p-5">
              <h3 className="title-1 text-teal-400">Consent &amp; K-anonymity</h3>
              <p className="body-6 mt-2 text-[var(--text-secondary)]">
                Matching is opt-in and explainable, group maps suppress cohorts
                smaller than 5 neighbors, and you can export or delete anytime.
              </p>
            </div>
          </div>

          <h3 className="heading-4 mt-12 text-[var(--text-primary)]">
            Frequently asked questions
          </h3>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {FAQS.map((faq) => (
              <article key={faq.q} className="surface-card rounded-xl p-5">
                <h4 className="title-2 text-[var(--text-primary)]">{faq.q}</h4>
                <p className="body-6 mt-2 text-[var(--text-secondary)]">
                  {faq.a}
                </p>
              </article>
            ))}
          </div>
        </div>
      </motion.section>

      {/* 9. FINAL CALL TO ACTION */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.38, ease: BASE_EASE }}
        className="mx-auto w-full max-w-7xl px-5 py-14 sm:px-8 sm:py-16"
      >
        <div className="flex flex-wrap items-center justify-between gap-8 rounded-2xl bg-teal-500 px-8 py-10 text-white sm:px-10">
          <div className="max-w-xl">
            <h2 className="heading-3 text-white">
              Whether you need a circle or can offer an hour—there is a place
              for you here.
            </h2>
            <p className="body-3 mt-2.5 text-white/85">
              Explore the interactive workspace with sample community data, or
              sign in to your account with privacy-first defaults.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => enterDemoSandbox("hub")}
              className="button-sm rounded-lg bg-white px-5 py-2.5 text-teal-400 transition-all duration-200 hover:bg-[#f2ede4] active:scale-[0.985]"
            >
              Find Your Community
            </button>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="button-sm rounded-lg border border-white/50 px-5 py-2.5 text-white transition-all duration-200 hover:bg-white/10 active:scale-[0.985]"
            >
              Sign in / Create account
            </button>
          </div>
        </div>
      </motion.section>

      {/* 10. EDITORIAL FOOTER */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-12">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-5 sm:flex-row sm:items-center sm:px-8">
          <div>
            <p className="title-1 text-teal-400">INVISIBLE</p>
            <p className="caption-2 mt-1 max-w-md text-[var(--text-secondary)]">
              Privacy-first community connection and neighborhood support. One
              world. No one invisible.
            </p>
            <p className="caption-5 mt-2 max-w-xl text-[var(--text-secondary)]">
              Illustrative photography via Unsplash License (Brooke Cagle, Joel
              Muniz, Jaykumar Bherwani, Khanh Do). Photos represent shared
              community themes, not actual INVISIBLE members or private
              check-ins.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="caption-1 text-[var(--text-secondary)] hover:text-teal-400"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => setLegalModal("privacy")}
              className="caption-1 text-[var(--text-secondary)] hover:text-teal-400"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setLegalModal("terms")}
              className="caption-1 text-[var(--text-secondary)] hover:text-teal-400"
            >
              Terms of Use
            </button>
          </div>
        </div>
      </footer>

      {/* Sign In / Create Account Modal */}
      <AnimatePresence>
        {authModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-dialog-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.25, ease: BASE_EASE }}
              className="surface-card w-full max-w-md rounded-2xl p-6"
            >
              <div className="flex items-center justify-between">
                <h2
                  id="auth-dialog-title"
                  className="title-1 text-[var(--text-primary)]"
                >
                  {authTab === "login"
                    ? "Sign in to your sanctuary"
                    : "Create your private account"}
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
                  className={`button-sm flex-1 rounded-lg py-2 transition-colors duration-200 ${
                    authTab === "login"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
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
                  className={`button-sm flex-1 rounded-lg py-2 transition-colors duration-200 ${
                    authTab === "register"
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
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

                <p className="surface-elevated caption-5 rounded-lg px-3 py-2 text-[var(--text-secondary)]">
                  Privacy-first defaults: check-ins start private, support
                  requests default to anonymous, and matching stays off until you
                  opt in.
                </p>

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
                  className="button-md flex w-full items-center justify-center gap-2 rounded-lg bg-teal-500 px-3 py-2.5 text-black transition-colors duration-200 hover:bg-teal-400 disabled:opacity-50"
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
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="surface-card w-full max-w-lg rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="title-1 text-[var(--text-primary)]">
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
                ? "INVISIBLE stores check-ins as private by default, keeps optional matching and insight consents off until granted, suppresses cohorts smaller than 5 people, and provides full JSON data export and immediate account deletion."
                : "Participation in INVISIBLE communities and charity volunteering events is voluntary. Organizers may view only anonymized or k-anonymous demand signals and never private personal check-ins."}
            </p>
          </div>
        </div>
      )}
    </main>
  );
}
