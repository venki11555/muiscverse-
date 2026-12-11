"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, Globe2, Trash2, UserPlus, X } from "lucide-react";
import { LANGUAGES } from "@/lib/api";
import { usePlayer } from "@/context/PlayerContext";
import { Logo } from "./Logo";

export function ProfileGate() {
  const {
    preferencesReady,
    activeProfile,
    profiles,
    isProfileSwitcherOpen,
    setProfileSwitcherOpen,
    loginWithNameAndLanguage,
    switchProfile,
    deleteProfile,
  } = usePlayer();

  const [name, setName] = useState("");
  const [selectedLang, setSelectedLang] = useState("en");

  useEffect(() => {
    if (isProfileSwitcherOpen && activeProfile) {
      setSelectedLang(activeProfile.language || "en");
      setName("");
    }
  }, [isProfileSwitcherOpen, activeProfile]);

  const isVisible = preferencesReady && (!activeProfile || isProfileSwitcherOpen);
  const canClose = Boolean(activeProfile);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    loginWithNameAndLanguage(name, selectedLang);
    setName("");
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[150] flex items-center justify-center overflow-y-auto bg-[var(--bg-primary)]/95 p-4 backdrop-blur-2xl"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="relative my-auto w-full max-w-2xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-5 text-[var(--text-primary)] shadow-2xl sm:p-8"
          >
            {canClose && (
              <button
                type="button"
                onClick={() => setProfileSwitcherOpen(false)}
                aria-label="Close profile switcher"
                className="absolute right-4 top-4 rounded-full p-2 text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-overlay)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            )}

            <div className="flex flex-col items-center text-center">
              <Logo />
              <h1 className="mt-4 text-2xl font-black tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {activeProfile ? "Switch Listener Profile" : "Welcome to MusicVerse"}
              </h1>
              <p className="mt-1.5 max-w-md text-xs text-[var(--text-secondary)] sm:text-sm">
                Enter your name and choose your music language. Every profile keeps its own separate playlists, likes, and history.
              </p>
            </div>

            {profiles.length > 0 && (
              <div className="mt-6">
                <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Saved Profiles on This Device
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {profiles.map((p) => {
                    const langObj = LANGUAGES.find((l) => l.iso_code === p.language);
                    const isCurrent = activeProfile?.id === p.id;
                    return (
                      <div
                        key={p.id}
                        className={`group flex items-center justify-between gap-2 rounded-2xl border p-2.5 transition-colors ${
                          isCurrent
                            ? "border-[#1ED760]/60 bg-[var(--accent-soft)]"
                            : "border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-card-hover)]"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => switchProfile(p.id)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#34D399] via-[#38BDF8] to-[#8B5CF6] text-sm font-black text-black">
                            {p.name.slice(0, 1).toUpperCase()}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold text-[var(--text-primary)]">{p.name}</p>
                            <p className="truncate text-[11px] text-[var(--text-secondary)]">
                              {langObj ? `${langObj.native_name} · ${langObj.name}` : p.language.toUpperCase()}
                              {isCurrent ? " · Active" : ""}
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteProfile(p.id)}
                          aria-label={`Remove profile ${p.name}`}
                          title="Remove profile"
                          className="rounded-full p-1.5 text-[var(--text-secondary)] opacity-70 hover:bg-rose-500/15 hover:text-rose-500 hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label
                  htmlFor="mv-profile-name"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  <UserPlus className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                  {profiles.length > 0 ? "Or Start With Name & Language" : "1. Enter Your Name"}
                </label>
                <input
                  id="mv-profile-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name..."
                  autoFocus={!profiles.length}
                  className="h-12 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[#1ED760] focus:outline-none focus:ring-2 focus:ring-[#1ED760]/25"
                />
              </div>

              <div>
                <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  <Globe2 className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                  2. Select Your Music Language
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {LANGUAGES.map((lang) => {
                    const selected = selectedLang === lang.iso_code;
                    return (
                      <button
                        key={lang.iso_code}
                        type="button"
                        onClick={() => setSelectedLang(lang.iso_code)}
                        className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition-all ${
                          selected
                            ? "border-[#1ED760] bg-[var(--accent-soft)] text-[var(--text-primary)] shadow-sm"
                            : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[var(--text-primary)]">{lang.native_name}</p>
                          <p className="truncate text-[10px] text-[var(--text-secondary)]">{lang.name}</p>
                        </div>
                        {selected && <Check className="h-4 w-4 shrink-0 text-[var(--accent-text)]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={!name.trim()}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1ED760] text-sm font-extrabold text-black shadow-lg transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Continue
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
