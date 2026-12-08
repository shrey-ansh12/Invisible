"use client";

import { useEffect, useRef, useState } from "react";

const LINES = [
  "Connection grows from safety,",
  "not public exposure.",
  "Every voice stays yours.",
];

export function TaglineReveal() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [revealedCount, setRevealedCount] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const allWords = LINES.flatMap((line, lineIdx) =>
    line.split(" ").map((word, wordIdx) => ({
      word,
      lineIdx,
      isLastInLine: wordIdx === line.split(" ").length - 1,
    }))
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId = 0;

    const updateProgress = () => {
      if (mq.matches) {
        setReducedMotion(true);
        setRevealedCount(allWords.length);
        return;
      }
      setReducedMotion(false);
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.85;
      const end = vh * 0.3;
      const raw = (start - rect.top) / Math.max(start - end, 1);
      const clamped = Math.min(1, Math.max(0, raw));
      setRevealedCount(Math.round(clamped * allWords.length));
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        updateProgress();
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          scheduleUpdate();
        }
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    mq.addEventListener("change", scheduleUpdate);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    scheduleUpdate();

    return () => {
      observer.disconnect();
      mq.removeEventListener("change", scheduleUpdate);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [allWords.length]);

  let runningIndex = 0;

  return (
    <section
      ref={containerRef}
      aria-label="Core promise"
      className="py-24 sm:py-24"
    >
      <div className="mx-auto max-w-[680px]">
        <h2 className="heading-2 text-[var(--text-primary)]">
          {LINES.map((line, lIdx) => {
            const words = line.split(" ");
            return (
              <span key={lIdx} className="block">
                {words.map((word, wIdx) => {
                  const idx = runningIndex++;
                  const isActive = reducedMotion || idx < revealedCount;
                  return (
                    <span
                      key={`${lIdx}-${wIdx}`}
                      style={{
                        opacity: isActive ? 1 : 0.28,
                        transition: reducedMotion
                          ? "none"
                          : "opacity 500ms cubic-bezier(0.22, 1, 0.36, 1)",
                      }}
                      className="inline-block"
                    >
                      {word}
                      {wIdx < words.length - 1 ? "\u00A0" : ""}
                    </span>
                  );
                })}
              </span>
            );
          })}
        </h2>
      </div>
    </section>
  );
}
