"use client";

import { useEffect, useState } from "react";

interface TypewriterTextProps {
  phrases: string[];
  typingSpeedMs?: number;
  deletingSpeedMs?: number;
  pauseMs?: number;
  loop?: boolean;
  className?: string;
  cursorClassName?: string;
  hideCursorOnDone?: boolean;
}

function TypewriterRunner({
  phrases,
  typingSpeedMs = 42,
  deletingSpeedMs = 24,
  pauseMs = 1900,
  loop = true,
  className = "",
  cursorClassName = "bg-teal-400",
  hideCursorOnDone = false,
}: TypewriterTextProps) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(mq.matches);
    const raf = requestAnimationFrame(syncMotion);
    mq.addEventListener("change", syncMotion);
    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener("change", syncMotion);
    };
  }, []);

  const currentPhrase = phrases[phraseIdx % phrases.length] || "";
  const finished =
    reducedMotion ||
    (!loop &&
      phraseIdx >= phrases.length - 1 &&
      !isDeleting &&
      charCount >= currentPhrase.length);

  useEffect(() => {
    if (reducedMotion || phrases.length === 0) return;

    if (!isDeleting && charCount < currentPhrase.length) {
      const timer = setTimeout(() => {
        setCharCount((c) => c + 1);
      }, typingSpeedMs);
      return () => clearTimeout(timer);
    }

    if (!isDeleting && charCount === currentPhrase.length) {
      if (!loop && phraseIdx === phrases.length - 1) {
        return;
      }
      const timer = setTimeout(() => {
        setIsDeleting(true);
      }, pauseMs);
      return () => clearTimeout(timer);
    }

    if (isDeleting && charCount > 0) {
      const timer = setTimeout(() => {
        setCharCount((c) => c - 1);
      }, deletingSpeedMs);
      return () => clearTimeout(timer);
    }

    if (isDeleting && charCount === 0) {
      const timer = setTimeout(() => {
        setIsDeleting(false);
        setPhraseIdx((idx) => (idx + 1) % phrases.length);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [
    charCount,
    currentPhrase.length,
    deletingSpeedMs,
    isDeleting,
    loop,
    pauseMs,
    phraseIdx,
    phrases.length,
    reducedMotion,
    typingSpeedMs,
  ]);

  const displayed = reducedMotion
    ? phrases[0] || ""
    : currentPhrase.slice(0, charCount);

  return (
    <span className={className} data-typing={finished ? "false" : "true"}>
      {displayed}
      {!(hideCursorOnDone && finished) && (
        <span
          aria-hidden="true"
          className={`ml-1 inline-block h-[0.9em] w-[2px] align-middle animate-pulse ${cursorClassName}`}
        />
      )}
    </span>
  );
}

export function TypewriterText(props: TypewriterTextProps) {
  return <TypewriterRunner key={props.phrases.join("||")} {...props} />;
}
