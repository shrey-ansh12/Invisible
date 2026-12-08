"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Compass,
  GlobeHemisphereWest,
  Moon,
  SignIn,
  SignOut,
  Sun,
  TextAa,
  UserCheck,
} from "@phosphor-icons/react";
import { useApp } from "@/components/providers/AppProvider";
import { LANGUAGE_LIST } from "@/lib/i18n";
import { AppLocale } from "@/lib/types";

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function Navbar() {
  const {
    isAuthenticated,
    locale,
    dict,
    setLocale,
    isLight,
    toggleLight,
    comfortRead,
    toggleComfortRead,
    perspective,
    setPerspective,
    enterDemoSandbox,
    signOut,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);

  const openSignInModal = () => {
    window.dispatchEvent(new CustomEvent("invisible:open-auth"));
  };

  const mobileLinks = isAuthenticated
    ? [
        {
          label: dict.modeIndividual,
          action: () => {
            setPerspective("individual");
            setMobileOpen(false);
          },
        },
        {
          label: dict.modeOrganizer,
          action: () => {
            setPerspective("organizer");
            setMobileOpen(false);
          },
        },
        {
          label: comfortRead ? "Standard text size" : "Comfort text size",
          action: () => {
            toggleComfortRead();
            setMobileOpen(false);
          },
        },
        {
          label: isLight ? "Dark sanctuary" : "Light theme",
          action: () => {
            toggleLight();
            setMobileOpen(false);
          },
        },
        {
          label: "Exit workspace",
          action: () => {
            signOut();
            setMobileOpen(false);
          },
        },
      ]
    : [
        {
          label: dict.primaryCta,
          action: () => {
            enterDemoSandbox();
            setMobileOpen(false);
          },
        },
        {
          label: "Sign in",
          action: () => {
            setMobileOpen(false);
            openSignInModal();
          },
        },
        {
          label: comfortRead ? "Standard text size" : "Comfort text size",
          action: () => {
            toggleComfortRead();
            setMobileOpen(false);
          },
        },
        {
          label: isLight ? "Dark sanctuary" : "Light theme",
          action: () => {
            toggleLight();
            setMobileOpen(false);
          },
        },
      ];

  return (
    <>
      <header className="sticky top-4 z-40 flex w-full justify-center px-4">
        <nav
          aria-label="Primary navigation"
          className="floating-nav-surface flex w-fit max-w-full items-center gap-3 rounded-2xl px-4 py-2"
        >
          {/* Brand */}
          <div className="flex items-center gap-2 pr-1">
            <GlobeHemisphereWest
              className="h-5 w-5 text-teal-400"
              weight="duotone"
            />
            <span className="title-4 tracking-widest text-[var(--text-primary)]">
              INVISIBLE
            </span>
          </div>

          {/* Dual Perspective Toggle (when authenticated) */}
          {isAuthenticated && (
            <div
              role="group"
              aria-label="Perspective mode"
              className="surface-elevated relative hidden items-center rounded-xl p-1 md:flex"
            >
              {(
                [
                  {
                    id: "individual",
                    label: dict.modeIndividual,
                    icon: UserCheck,
                  },
                  {
                    id: "organizer",
                    label: dict.modeOrganizer,
                    icon: Compass,
                  },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = perspective === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPerspective(item.id)}
                    className={`button-xsm relative z-10 flex items-center gap-1.5 rounded-lg px-3 py-1 transition-colors duration-300 ${
                      active
                        ? "text-black"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="perspective-pill"
                        transition={{ duration: 0.5, ease: BASE_EASE }}
                        className={`absolute inset-0 -z-10 rounded-lg ${
                          item.id === "organizer"
                            ? "bg-emerald-400"
                            : "bg-teal-400"
                        }`}
                      />
                    )}
                    <Icon className="h-3.5 w-3.5" weight="bold" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Language Switcher (40 Languages) */}
          <div className="surface-elevated hidden items-center rounded-xl px-2 py-1 sm:flex">
            <select
              aria-label="Language"
              value={locale}
              onChange={(e) => setLocale(e.target.value as AppLocale)}
              className="button-xsm cursor-pointer bg-transparent text-[var(--text-primary)] outline-none"
            >
              {LANGUAGE_LIST.map((item) => (
                <option
                  key={item.code}
                  value={item.code}
                  className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                >
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          {/* Desktop Utility Controls */}
          <div className="hidden items-center gap-2 sm:flex">
            <button
              type="button"
              onClick={toggleComfortRead}
              title="Toggle larger comfort reading size"
              aria-pressed={comfortRead}
              className={`surface-elevated button-xsm flex items-center gap-1 rounded-lg px-2 py-1.5 transition-colors duration-300 ${
                comfortRead
                  ? "text-teal-400"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <TextAa className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleLight}
              title={isLight ? "Switch to dark theme" : "Switch to light theme"}
              className="surface-elevated flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] transition-colors duration-300 hover:text-[var(--text-primary)]"
            >
              {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            {isAuthenticated ? (
              <button
                type="button"
                onClick={signOut}
                className="surface-elevated button-sm flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[var(--text-secondary)] transition-colors duration-300 hover:text-rose-400"
              >
                <SignOut className="h-4 w-4" />
                <span>Exit</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openSignInModal}
                className="surface-elevated button-sm flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[var(--text-primary)] transition-colors duration-300 hover:bg-[var(--bg-muted)]"
              >
                <SignIn className="h-4 w-4 text-teal-400" />
                <span>Sign in</span>
              </button>
            )}
          </div>

          {/* Animated Menu Icon Toggle (Mobile) */}
          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="surface-elevated flex h-8 w-8 flex-col items-center justify-center gap-1.5 rounded-lg sm:hidden"
          >
            <motion.span
              animate={{
                rotate: mobileOpen ? 45 : 0,
                y: mobileOpen ? 4 : 0,
              }}
              transition={{ duration: 0.4, ease: BASE_EASE }}
              className="block h-0.5 w-4 rounded-full bg-[var(--text-primary)]"
            />
            <motion.span
              animate={{
                rotate: mobileOpen ? -45 : 0,
                y: mobileOpen ? -4 : 0,
              }}
              transition={{ duration: 0.4, ease: BASE_EASE }}
              className="block h-0.5 w-4 rounded-full bg-[var(--text-primary)]"
            />
          </button>
        </nav>
      </header>

      {/* Mobile Full-Height Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: BASE_EASE }}
            className="mobile-menu-surface fixed inset-0 z-30 flex flex-col justify-center px-8 pt-16 sm:hidden"
          >
            <div className="space-y-6">
              {mobileLinks.map((item, idx) => (
                <motion.button
                  key={item.label}
                  type="button"
                  onClick={item.action}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  transition={{
                    duration: 0.5,
                    delay: Math.min(idx * 0.06, 0.36),
                    ease: BASE_EASE,
                  }}
                  className="heading-4 block w-full text-left text-[var(--text-primary)]"
                >
                  {item.label}
                </motion.button>
              ))}

              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.36, ease: BASE_EASE }}
                className="pt-4"
              >
                <select
                  aria-label="Language"
                  value={locale}
                  onChange={(e) => {
                    setLocale(e.target.value as AppLocale);
                    setMobileOpen(false);
                  }}
                  className="surface-elevated button-sm w-full rounded-xl px-3 py-2 text-[var(--text-primary)]"
                >
                  {LANGUAGE_LIST.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
