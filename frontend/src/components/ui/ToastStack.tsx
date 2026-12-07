"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useApp } from "@/components/providers/AppProvider";

const BASE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const TONE_CLASSES = {
  teal: "border-teal-500/40 text-teal-400",
  emerald: "border-emerald-500/40 text-emerald-400",
  amber: "border-amber-500/40 text-amber-400",
  coral: "border-rose-500/40 text-rose-400",
};

export function ToastStack() {
  const { toasts } = useApp();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-6 right-6 z-50 flex max-w-sm flex-col gap-2"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.35, ease: BASE_EASE }}
            className={`surface-card caption-3 pointer-events-auto rounded-xl border px-4 py-3 ${
              TONE_CLASSES[toast.tone]
            }`}
          >
            {toast.title}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
