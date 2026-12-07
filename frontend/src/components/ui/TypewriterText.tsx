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

export function TypewriterText({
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
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      setReducedMotion(true);
      setFinished(true);
    }
  }, []);

  // Reset cleanly if phrases array changes (e.g. perspective or locale switch)
  const phrasesKey = phrases.join("||");
  useEffect(() => {
    setPhraseIdx(0);
    setCharCount(0);
    setIsDeleting(false);
    setFinished(false);
  }, [phrasesKey]);

  useEffect(() => {
    if (reducedMotion || phrases.length === 0) return;

    const currentPhrase = phrases[phraseIdx % phrases.length] || "";

    if (!isDeleting && charCount < currentPhrase.length) {
      const timer = setTimeout(() => {
        setCharCount((c) => c + 1);
      }, typingSpeedMs);
      return () => clearTimeout(timer);
    }

    if (!isDeleting && charCount === currentPhrase.length) {
      if (!loop && phraseIdx === phrases.length - 1) {
        setFinished(true);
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
      setIsDeleting(false);
      setPhraseIdx((idx) => (idx + 1) % phrases.length);
    }
  }, [
    charCount,
    deletingSpeedMs,
    isDeleting,
    loop,
    pauseMs,
    phraseIdx,
    phrases,
    reducedMotion,
    typingSpeedMs,
  ]);

  const activePhrase = phrases[phraseIdx % phrases.length] || "";
  const displayed = reducedMotion
    ? phrases[0] || ""
    : activePhrase.slice(0, charCount);

  return (
    <span className={className}>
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
