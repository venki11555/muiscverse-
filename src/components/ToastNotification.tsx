"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, AlertCircle } from "lucide-react";
import { usePlayer } from "@/context/PlayerContext";

export function ToastNotification() {
  const { toasts } = usePlayer();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-40 right-4 z-[140] flex flex-col gap-2 sm:bottom-24 sm:right-6"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--glass-bg)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] shadow-2xl backdrop-blur-xl"
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent-text)]" />
            ) : toast.type === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            ) : (
              <Info className="h-4 w-4 shrink-0 text-sky-500" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
